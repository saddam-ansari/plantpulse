import { prisma } from '../config/prisma.js'
import { SHARED_DEMO_NAME, SANDBOX_DURATION_MS } from '../config/workspace.js'
import { generateSandboxToken, hashSandboxToken } from '../utils/session-token.js'
import { cloneDemo } from './clone-demo.js'

export async function createSandbox() {
    const token = generateSandboxToken()
    const tokenHash = hashSandboxToken(token)

    const workspace = await prisma.$transaction(async tx => {
        const demos = await tx.workspace.findMany({
            where: { type: 'SHARED_DEMO', name: SHARED_DEMO_NAME },
            select: { id: true },
            take: 2,
        })
        if (demos.length !== 1) return null

        const sandbox = await tx.workspace.create({
            data: {
                type: 'SANDBOX',
                name: 'Personal Sandbox',
                expiresAt: new Date(Date.now() + SANDBOX_DURATION_MS),
                sandboxSession: { create: { tokenHash } },
            },
            select: { id: true, name: true, type: true, expiresAt: true, createdAt: true },
        })

        await cloneDemo(tx, demos[0].id, sandbox.id)

        await tx.auditLog.create({
            data: {
                workspaceId: sandbox.id,
                actorType: 'VISITOR',
                action: 'SANDBOX_CREATED',
                entityType: 'Workspace',
                entityId: sandbox.id,
            },
        })
        return sandbox
    }, { isolationLevel: 'RepeatableRead', timeout: 15000 })

    return workspace ? { workspace, token } : null
}
