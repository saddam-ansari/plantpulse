import { SANDBOX_COOKIE_NAME } from '../config/workspace.js'
import { getSandboxWorkspace, getSharedDemoWorkspace } from '../services/workspace.service.js'

// Owner sessions have no delegated role. Guest writes must match an explicit operation.
export function allowed(role, req) {
  const path = req.originalUrl.split('?')[0].slice('/api/v1/'.length)
  if (!role) return true
  if (role === 'SUPERVISOR')
    return /^(maintenance|calibrations|alarms|alarm-rules|simulation|io-channels|controllers|instruments|equipment|areas|plants)(\/|$)/.test(
      path,
    )
  if (role === 'MAINTENANCE') return /^(maintenance|calibrations)(\/|$)/.test(path)
  if (role === 'OPERATOR') {
    return (
      /^(simulation|alarms)(\/|$)/.test(path) ||
      (req.method === 'PATCH' &&
        /^io-channels\/[^/]+$/.test(path) &&
        Object.keys(req.body || {}).join() === 'outputValue')
    )
  }
  if (role === 'INSTRUMENTATION') {
    return (
      /^(controllers|instruments|alarm-rules|calibrations|io-channels)(\/|$)/.test(path) &&
      req.body?.outputValue === undefined
    )
  }
  return false
}

export async function requireWorkspaceAccess(req, res, next) {
  res.set('Cache-Control', 'no-store')

  const read = ['GET', 'HEAD'].includes(req.method)
  const write = ['POST', 'PATCH', 'DELETE'].includes(req.method)
  if (!read && !write) {
    res.set('Allow', 'GET, HEAD, POST, PATCH, DELETE')
    return res.status(405).json({ success: false, message: 'Method not allowed' })
  }

  if (!req.cookies) {
    return next(new Error('Register cookieParser before workspace access'))
  }

  const token = req.cookies[SANDBOX_COOKIE_NAME]
  if (token === undefined) {
    if (write) {
      return res.status(403).json({ success: false, message: 'Shared demo is read-only' })
    }

    const demo = await getSharedDemoWorkspace()
    if (!demo?.id || demo.type !== 'SHARED_DEMO') {
      return res.status(503).json({ success: false, message: 'Shared demo unavailable' })
    }
    req.workspace = { id: demo.id, type: demo.type }
    return next()
  }

  // An invalid cookie must never silently switch the visitor to another workspace.
  const sandbox = await getSandboxWorkspace(token)
  if (!sandbox?.id || sandbox.type !== 'SANDBOX') {
    return res.status(401).json({ success: false, message: 'Invalid or expired sandbox session' })
  }

  if (write) {
    if (!allowed(sandbox.role, req)) {
      return res
        .status(403)
        .json({ success: false, message: 'This action is unavailable for your role' })
    }
    const origin = req.get('Origin')
    if (!origin || origin !== process.env.CLIENT_URL) {
      return res.status(403).json({ success: false, message: 'Origin not allowed' })
    }
  }

  req.workspace = { id: sandbox.id, type: sandbox.type }
  if (sandbox.role) req.workspace.role = sandbox.role
  return next()
}
