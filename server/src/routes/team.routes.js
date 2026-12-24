import { Router } from 'express'
import { z } from 'zod'
import { prisma } from '../config/prisma.js'
import { SANDBOX_COOKIE_NAME } from '../config/workspace.js'
import { generateSandboxToken, hashSandboxToken } from '../utils/session-token.js'
import { cookieOptions, fail, quota, requireOrigin } from '../utils/http.js'
import { audit, edit } from '../services/plant.service.js'
import { requireWorkspaceAccess } from '../middleware/workspace-access.js'

const router = Router()
const select = { id: true, role: true, createdAt: true, redeemedAt: true }

router.post('/join', requireOrigin, quota(10, 600000), async (req, res) => {
  if (req.cookies[SANDBOX_COOKIE_NAME] !== undefined) fail(409, 'Exit your current workspace first')
  const { code } = z
    .object({
      code: z
        .string()
        .trim()
        .regex(/^[a-f0-9]{64}$/),
    })
    .strict()
    .parse(req.body)
  const token = 'guest.' + generateSandboxToken()
  // Replace the one-use invitation with a different credential before returning the cookie.
  const expires = await prisma.$transaction(async (tx) => {
    const pass = await tx.workspacePass.update({
      where: {
        tokenHash: hashSandboxToken(code),
        redeemedAt: null,
        workspace: { type: 'SANDBOX', expiresAt: { gt: new Date() } },
      },
      data: { tokenHash: hashSandboxToken(token), redeemedAt: new Date() },
      include: { workspace: { select: { expiresAt: true } } },
    })
    await audit(tx, pass.workspaceId, 'PASS_REDEEMED', 'WorkspacePass', pass.id, { role: pass.role })
    return pass.workspace.expiresAt
  })
  res.cookie(SANDBOX_COOKIE_NAME, token, { ...cookieOptions(req), expires })
  res.json({ success: true })
})

router.use(requireWorkspaceAccess, (req, res, next) => {
  if (req.workspace.type !== 'SANDBOX' || req.workspace.role)
    fail(403, 'Only the sandbox owner can manage passes')
  next()
})
router.get('/', async (req, res) => {
  const data = await prisma.workspacePass.findMany({
    where: { workspaceId: req.workspace.id },
    select,
    orderBy: { createdAt: 'desc' },
  })
  res.json({ success: true, data })
})
router.post('/', async (req, res) => {
  const { role } = z
    .object({ role: z.enum(['OPERATOR', 'INSTRUMENTATION', 'MAINTENANCE', 'SUPERVISOR', 'VISITOR']) })
    .strict()
    .parse(req.body)
  const code = generateSandboxToken()
  const data = await edit(req.workspace, async (tx, { id }) => {
    if ((await tx.workspacePass.count({ where: { workspaceId: id } })) >= 8)
      fail(409, 'Revoke a pass before creating another')
    const pass = await tx.workspacePass.create({
      data: { workspaceId: id, tokenHash: hashSandboxToken(code), role },
      select,
    })
    await audit(tx, id, 'PASS_CREATED', 'WorkspacePass', pass.id, { role })
    return pass
  })
  res.status(201).json({ success: true, data: { ...data, code } })
})
router.delete('/:id', async (req, res) => {
  await edit(req.workspace, async (tx, { id }) => {
    await tx.workspacePass.delete({ where: { id: req.params.id, workspaceId: id } })
    await audit(tx, id, 'PASS_REVOKED', 'WorkspacePass', req.params.id)
  })
  res.json({ success: true })
})
export default router
