import { prisma } from '../config/prisma.js'
import { SHARED_DEMO_NAME } from '../config/workspace.js'
import { hashSandboxToken } from '../utils/session-token.js'

const workspaceSelect = {
    id: true,
    name: true,
    type: true,
    expiresAt: true,
    createdAt: true,
}

export const getSharedDemoWorkspace = async () => {
    return prisma.workspace.findFirst({
        where: {
            name: SHARED_DEMO_NAME,
            type: 'SHARED_DEMO',
        },
        select: workspaceSelect,
    })
}

export const getSandboxWorkspace = async (token) => {
    if (typeof token === 'string' && /^guest\.[a-f0-9]{64}$/.test(token)) {
        const pass = await prisma.workspacePass.findFirst({
            where: {
                tokenHash: hashSandboxToken(token), redeemedAt: { not: null },
                workspace: { type: 'SANDBOX', expiresAt: { gt: new Date() } },
            },
            select: { workspace: { select: workspaceSelect }, role: true },
        })
        return pass ? { ...pass.workspace, role: pass.role } : null
    }
    if (
        typeof token !== 'string' ||
        !/^[a-f0-9]{64}$/.test(token)
    ) {
        return null
    }

    const tokenHash = hashSandboxToken(token)

    const session = await prisma.sandboxSession.findUnique({
        where: {
            tokenHash,
        },
        select: {
            workspace: {
                select: workspaceSelect,
            },
        },
    })

    if (!session) {
        return null
    }

    const workspace = session.workspace

    if (workspace.type !== 'SANDBOX') {
        return null
    }

    if (!workspace.expiresAt || workspace.expiresAt <= new Date()) {
        return null
    }

    return workspace
}