import { SANDBOX_COOKIE_NAME } from '../config/workspace.js'
import { getSandboxWorkspace } from '../services/workspace.service.js'
import { createSandbox } from '../services/sandbox.service.js'

export async function startSandbox(req, res) {
    res.set('Cache-Control', 'no-store')
    const origin = req.get('Origin')
    if (!origin || origin !== process.env.CLIENT_URL) {
        return res.status(403).json({ success: false, message: 'Origin not allowed' })
    }

    const cookie = {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        secure: req.secure || process.env.NODE_ENV === 'production',
    }
    const currentToken = req.cookies[SANDBOX_COOKIE_NAME]

    if (currentToken !== undefined) {
        const existing = await getSandboxWorkspace(currentToken)
        if (existing) {
            return res.status(200).json({ success: true, data: existing })
        }
        res.clearCookie(SANDBOX_COOKIE_NAME, cookie)
        return res.status(401).json({
            success: false,
            message: 'Invalid or expired session cleared. Start a new sandbox.',
        })
    }

    const result = await createSandbox()
    if (!result) {
        return res.status(503).json({ success: false, message: 'Demo template unavailable' })
    }

    // Set the cookie only after the transaction commits. Never include the token in JSON.
    res.cookie(SANDBOX_COOKIE_NAME, result.token, { ...cookie, expires: result.workspace.expiresAt })
    return res.status(201).json({ success: true, data: result.workspace })
}
