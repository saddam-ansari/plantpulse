import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import express from 'express'
import cookieParser from 'cookie-parser'
import request from 'supertest'
import sandboxRoutes from '../routes/sandbox.routes.js'
import { createSandbox } from '../services/sandbox.service.js'
import { getSandboxWorkspace } from '../services/workspace.service.js'

vi.mock('../services/sandbox.service.js', () => ({ createSandbox: vi.fn() }))
vi.mock('../services/workspace.service.js', () => ({ getSandboxWorkspace: vi.fn() }))

// Test the route on a private Express app before enabling sandbox writes in app.js.
const app = express()
app.use(cookieParser())
app.use('/api/v1/workspaces', sandboxRoutes)
app.use((error, req, res, next) => {
    res.status(500).json({ success: false, message: 'Unexpected error' })
})

const origin = 'http://localhost:5173'
const path = '/api/v1/workspaces/sandbox'
const token = 'a'.repeat(64)
const workspace = { id: 'example', type: 'SANDBOX', expiresAt: new Date(Date.now() + 60000) }
const post = () => request(app).post(path).set('Origin', origin)

beforeEach(() => {
    vi.resetAllMocks()
    vi.stubEnv('CLIENT_URL', origin)
})
afterEach(() => { vi.unstubAllEnvs() })

it('creates a workspace, sets a private cookie and keeps the token out of JSON', async () => {
    vi.stubEnv('NODE_ENV', 'production')
    createSandbox.mockResolvedValue({ workspace, token })
    const res = await post().expect(201)
    expect(res.body.data.id).toBe(workspace.id)
    expect(res.text).not.toContain(token)
    expect(res.headers['cache-control']).toBe('no-store')
    const cookie = res.headers['set-cookie'][0]
    expect(cookie).toContain('plantpulse_session=' + token)
    expect(cookie).toContain('HttpOnly')
    expect(cookie).toContain('SameSite=Lax')
    expect(cookie).toContain('Secure')
    expect(cookie).toContain('Expires=' + workspace.expiresAt.toUTCString())
})

it('resumes the session without cloning again', async () => {
    getSandboxWorkspace.mockResolvedValue(workspace)
    const res = await post().set('Cookie', 'plantpulse_session=' + token).expect(200)
    expect(getSandboxWorkspace).toHaveBeenCalledWith(token)
    expect(res.body.data.id).toBe(workspace.id)
    expect(createSandbox).not.toHaveBeenCalled()
})

it('clears an invalid cookie and requires another explicit start', async () => {
    getSandboxWorkspace.mockResolvedValue(null)
    const res = await post().set('Cookie', 'plantpulse_session=bad').expect(401)
    expect(res.headers['set-cookie'][0]).toContain('Expires=Thu, 01 Jan 1970')
    expect(createSandbox).not.toHaveBeenCalled()
})

it('rejects a missing or unapproved browser origin before any database work', async () => {
    await request(app).post(path).expect(403)
    await request(app).post(path).set('Origin', 'https://other.example').expect(403)
    expect(createSandbox).not.toHaveBeenCalled()
    expect(getSandboxWorkspace).not.toHaveBeenCalled()
})

it('returns 503 when there is no unambiguous demo', async () => {
    createSandbox.mockResolvedValue(null)
    const res = await post().expect(503)
    expect(res.headers['set-cookie']).toBeUndefined()
})

it('sends no session cookie when the transaction fails', async () => {
    createSandbox.mockRejectedValue(new Error('database failure'))
    const res = await post().expect(500)
    expect(res.headers['set-cookie']).toBeUndefined()
})
