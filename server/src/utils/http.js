import { rateLimit } from 'express-rate-limit'

export function fail(status, message) {
  throw Object.assign(new Error(message), { status, expose: true })
}

export function requireOrigin(req, res, next) {
  if (!req.get('Origin') || req.get('Origin') !== process.env.CLIENT_URL) {
    fail(403, 'Origin not allowed')
  }
  next()
}

export function cookieOptions(req) {
  return {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: req.secure || process.env.NODE_ENV === 'production',
  }
}

export function quota(limit, windowMs = 60_000) {
  return rateLimit({
    limit,
    windowMs,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { success: false, message: 'Request limit reached. Please wait before retrying.' },
  })
}
