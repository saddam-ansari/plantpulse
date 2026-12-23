import { beforeEach, describe, expect, it, vi } from 'vitest'
import request from 'supertest'

const mocks = vi.hoisted(() => ({
    findFirst: vi.fn(),
    findUnique: vi.fn(),
}))

vi.mock('../config/prisma.js', () => ({
    prisma: {
        workspace: {
            findFirst: mocks.findFirst,
        },
        sandboxSession: {
            findUnique: mocks.findUnique,
        },
    },
}))

import app from '../app.js'
import { hashSandboxToken } from '../utils/session-token.js'

const demoWorkspace = {
    id: 'demo-workspace-id',
    name: 'PlantPulse Shared Demo',
    type: 'SHARED_DEMO',
    expiresAt: null,
}

const token = 'a'.repeat(64)

const sandboxWorkspace = {
    id: 'sandbox-workspace-id',
    name: 'Personal Sandbox',
    type: 'SANDBOX',
}

describe('Workspace API', () => {
    beforeEach(() => {
        vi.resetAllMocks()
    })

    it('should return the shared demo workspace', async () => {
        mocks.findFirst.mockResolvedValue(demoWorkspace)

        const response = await request(app)
            .get('/api/v1/workspaces/demo')

        expect(response.status).toBe(200)
        expect(response.body.success).toBe(true)
        expect(response.body.data.type).toBe('SHARED_DEMO')
    })

    it('should return 404 when the demo workspace is missing', async () => {
        mocks.findFirst.mockResolvedValue(null)

        const response = await request(app)
            .get('/api/v1/workspaces/demo')

        expect(response.status).toBe(404)
    })

    it('should return the demo when no session cookie exists', async () => {
        mocks.findFirst.mockResolvedValue(demoWorkspace)

        const response = await request(app)
            .get('/api/v1/workspaces/current')

        expect(response.status).toBe(200)
        expect(response.body.data.type).toBe('SHARED_DEMO')
        expect(mocks.findUnique).not.toHaveBeenCalled()
    })

    it('should return a valid sandbox workspace', async () => {
        mocks.findUnique.mockResolvedValue({
            workspace: {
                ...sandboxWorkspace,
                expiresAt: new Date(Date.now() + 60000),
            },
        })

        const response = await request(app)
            .get('/api/v1/workspaces/current')
            .set('Cookie', `plantpulse_session=${token}`)

        expect(response.status).toBe(200)
        expect(response.body.data.type).toBe('SANDBOX')

        expect(mocks.findUnique).toHaveBeenCalledWith(
            expect.objectContaining({
                where: {
                    tokenHash: hashSandboxToken(token),
                },
            })
        )
    })

    it('should reject an invalid session token', async () => {
        const response = await request(app)
            .get('/api/v1/workspaces/current')
            .set('Cookie', 'plantpulse_session=invalid-token')

        expect(response.status).toBe(401)
        expect(mocks.findUnique).not.toHaveBeenCalled()
    })

    it('should reject an unknown session', async () => {
        mocks.findUnique.mockResolvedValue(null)

        const response = await request(app)
            .get('/api/v1/workspaces/current')
            .set('Cookie', `plantpulse_session=${token}`)

        expect(response.status).toBe(401)
    })

    it('should reject an expired sandbox session', async () => {
        mocks.findUnique.mockResolvedValue({
            workspace: {
                ...sandboxWorkspace,
                expiresAt: new Date(Date.now() - 60000),
            },
        })

        const response = await request(app)
            .get('/api/v1/workspaces/current')
            .set('Cookie', `plantpulse_session=${token}`)

        expect(response.status).toBe(401)
    })

    it('should reject a session linked to a shared demo', async () => {
        mocks.findUnique.mockResolvedValue({
            workspace: demoWorkspace,
        })

        const response = await request(app)
            .get('/api/v1/workspaces/current')
            .set('Cookie', `plantpulse_session=${token}`)

        expect(response.status).toBe(401)
    })
})