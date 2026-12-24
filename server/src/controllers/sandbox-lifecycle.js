import { prisma } from '../config/prisma.js'
import { hashSandboxToken } from '../utils/session-token.js'
import { SANDBOX_COOKIE_NAME } from '../config/workspace.js'
import { getSandboxWorkspace } from '../services/workspace.service.js'
import { createSandbox, removeSandbox } from '../services/sandbox.service.js'
import { cookieOptions } from '../utils/http.js'

export async function resetSandbox(req, res) {
  const result = await createSandbox(req.workspace.id)
  if (!result) return res.status(503).json({ success: false, message: 'Demo template unavailable' })
  res.cookie(SANDBOX_COOKIE_NAME, result.token, {
    ...cookieOptions(req),
    expires: result.workspace.expiresAt,
  })
  res.json({ success: true, data: result.workspace })
}

export async function exitSandbox(req, res) {
  const workspace = await getSandboxWorkspace(req.cookies[SANDBOX_COOKIE_NAME])
  if (workspace?.role) {
    const tokenHash = hashSandboxToken(req.cookies[SANDBOX_COOKIE_NAME])
    await prisma.workspacePass.deleteMany({ where: { workspaceId: workspace.id, tokenHash } })
  } else if (workspace) await removeSandbox(workspace.id)
  res.clearCookie(SANDBOX_COOKIE_NAME, cookieOptions(req)).json({ success: true })
}
