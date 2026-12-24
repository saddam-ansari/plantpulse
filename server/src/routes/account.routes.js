import { Router } from 'express'
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { z } from 'zod'
import { prisma } from '../config/prisma.js'
import { generateSandboxToken, hashSandboxToken } from '../utils/session-token.js'
import { cookieOptions, fail, quota, requireOrigin } from '../utils/http.js'

// Account sessions store display preferences only. They confer no plant permissions.
const router = Router()
const derive = promisify(scrypt)
const cookie = 'pulse_account'
const select = { handle: true, favoriteTag: true }
const credentials = z
  .object({
    handle: z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[a-z0-9_]{3,32}$/, 'Use 3–32 letters, digits or underscores'),
    password: z.string().min(15).max(128),
  })
  .strict()
const limit = quota(10, 15 * 60_000)
let hashing = 0

async function digest(password, salt) {
  if (hashing >= 2) fail(429, 'Login busy. Retry shortly.')
  hashing++
  try {
    return await derive(password, salt, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 })
  } finally {
    hashing--
  }
}

function session(req) {
  const token = req.cookies[cookie]
  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) return null
  return { sessionHash: hashSandboxToken(token), expiresAt: { gt: new Date() } }
}

router.use((req, res, next) => {
  res.set('Cache-Control', 'no-store')
  next()
})
router.get('/', async (req, res) => {
  const where = session(req)
  const data = where ? await prisma.account.findFirst({ where, select }) : null
  res.json({ success: true, data })
})
router.post(['/register', '/login'], requireOrigin, limit, async (req, res) => {
  const { handle, password } = credentials.parse(req.body)
  const token = generateSandboxToken()
  const expiresAt = new Date(Date.now() + 7 * 86400_000)
  const auth = { sessionHash: hashSandboxToken(token), expiresAt }
  let data
  if (req.path === '/register') {
    if ((await prisma.account.count()) >= 500) fail(429, 'Demo registration capacity reached')
    const salt = randomBytes(16).toString('hex')
    const hash = await digest(password, salt)
    data = await prisma.account.create({
      data: { handle, passwordHash: salt + '.' + hash.toString('hex'), ...auth },
      select,
    })
  } else {
    const user = await prisma.account.findUnique({ where: { handle } })
    const [salt, stored] = user?.passwordHash.split('.') || ['invalid', '00'.repeat(64)]
    const match = timingSafeEqual(await digest(password, salt), Buffer.from(stored, 'hex'))
    if (!user || !match) fail(401, 'Invalid handle or password')
    data = await prisma.account.update({ where: { handle }, data: auth, select })
  }
  res.cookie(cookie, token, { ...cookieOptions(req), expires: expiresAt })
  res.json({ success: true, data })
})
router.patch('/', requireOrigin, async (req, res) => {
  const data = z
    .object({ favoriteTag: z.string().trim().min(1).max(50).nullable() })
    .strict()
    .parse(req.body)
  const where = session(req)
  if (!where || !(await prisma.account.updateMany({ where, data })).count) fail(401, 'Sign in again')
  res.json({ success: true, data })
})
router.post('/logout', requireOrigin, async (req, res) => {
  const where = session(req)
  if (where) await prisma.account.updateMany({ where, data: { sessionHash: null, expiresAt: null } })
  res.clearCookie(cookie, cookieOptions(req)).json({ success: true })
})
router.delete('/', requireOrigin, async (req, res) => {
  const where = session(req)
  if (!where || !(await prisma.account.deleteMany({ where })).count) fail(401, 'Sign in again')
  res.clearCookie(cookie, cookieOptions(req)).json({ success: true })
})
export default router
