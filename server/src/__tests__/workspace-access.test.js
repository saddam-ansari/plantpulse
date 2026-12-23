import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import express from 'express'
import cookieParser from 'cookie-parser'
import request from 'supertest'
import { requireWorkspaceAccess } from '../middleware/workspace-access.js'
import { SANDBOX_COOKIE_NAME } from '../config/workspace.js'
import { hashSandboxToken } from '../utils/session-token.js'

// The actual workspace service runs here. Only its database calls are replaced.
const lookups = vi.hoisted(() => ({
    demo: vi.fn(),
    session: vi.fn(),
}))

vi.mock('../config/prisma.js', () => ({
    prisma: {
        workspace: { findFirst: lookups.demo },
        sandboxSession: { findUnique: lookups.session },
    },
}))

const origin = 'http://localhost:5173'
const path = '/api/v1/equipment'
const token = 'a'.repeat(64)
const cookie = SANDBOX_COOKIE_NAME + '=' + token
const demo = { id: 'demo', type: 'SHARED_DEMO' }
const sandbox = { id: 'sandbox-a', type: 'SANDBOX' }

const app = express()
app.use(cookieParser())
app.use(express.json())
// A private test handler shows which workspace the next controller receives.
app.all(path, requireWorkspaceAccess, (req, res) => res.json(req.workspace))
app.use((error, req, res, next) => {
    res.status(500).json({ success: false, message: 'Unexpected error' })
})

beforeEach(() => {
    vi.resetAllMocks()
    vi.stubEnv('CLIENT_URL', origin)
    lookups.demo.mockResolvedValue(demo)
    lookups.session.mockResolvedValue({
        workspace: { ...sandbox, expiresAt: new Date(Date.now() + 60000) },
    })
})

afterEach(() => { vi.unstubAllEnvs() })

describe('Equipment workspace access', () => {
    it('lets a visitor read the demo without a cookie', async () => {
        const res = await request(app).get(path).expect(200)
        expect(res.body).toEqual(demo)
        expect(res.headers['cache-control']).toBe('no-store')
        expect(lookups.session).not.toHaveBeenCalled()
    })

    it('blocks demo POST, PATCH and DELETE even when the origin matches', async () => {
        for (const method of ['post', 'patch', 'delete']) {
            await request(app)[method](path).set('Origin', origin).expect(403)
        }
    })

    it('uses the session for a read even when a different workspace ID is supplied', async () => {
        const res = await request(app).get(path).query({ workspaceId: 'sandbox-b' })
            .set('X-Workspace-Id', 'sandbox-b').set('Cookie', cookie).expect(200)
        expect(res.body).toEqual(sandbox)
        expect(lookups.session).toHaveBeenCalledWith(expect.objectContaining({
            where: { tokenHash: hashSandboxToken(token) },
        }))
    })

    it('allows sandbox writes using the verified scope and approved origin', async () => {
        for (const method of ['post', 'patch', 'delete']) {
            const res = await request(app)[method](path).set('Cookie', cookie)
                .set('Origin', origin).send({ workspaceId: 'sandbox-b' }).expect(200)
            expect(res.body).toEqual(sandbox)
        }
    })

    it('rejects missing and unapproved origins on sandbox writes', async () => {
        await request(app).post(path).set('Cookie', cookie).expect(403)
        await request(app).patch(path).set('Cookie', cookie)
            .set('Origin', 'https://another.example').expect(403)
    })

    it('rejects an invalid or empty token without falling back to demo', async () => {
        for (const bad of ['broken', '']) {
            await request(app).get(path).set('Cookie', SANDBOX_COOKIE_NAME + '=' + bad).expect(401)
        }
        expect(lookups.demo).not.toHaveBeenCalled()
        expect(lookups.session).not.toHaveBeenCalled()
    })

    it('rejects unknown or expired sessions', async () => {
        lookups.session.mockResolvedValueOnce(null)
        await request(app).get(path).set('Cookie', cookie).expect(401)
        lookups.session.mockResolvedValueOnce({ workspace: { ...sandbox, expiresAt: new Date(0) } })
        await request(app).delete(path).set('Origin', origin).set('Cookie', cookie).expect(401)
        expect(lookups.demo).not.toHaveBeenCalled()
    })

    it('reports an unavailable demo without selecting another workspace', async () => {
        lookups.demo.mockResolvedValueOnce(null)
        await request(app).get(path).expect(503)
    })

    it('rejects an unsupported method', async () => {
        await request(app).put(path).set('Origin', origin).set('Cookie', cookie).expect(405)
    })

    it('passes a lookup failure to Express error handling', async () => {
        lookups.session.mockRejectedValueOnce(new Error('Database connection failed'))
        await request(app).get(path).set('Cookie', cookie).expect(500)
        expect(lookups.demo).not.toHaveBeenCalled()
    })
})
