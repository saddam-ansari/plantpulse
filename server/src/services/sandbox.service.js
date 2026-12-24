import { prisma } from '../config/prisma.js'
import { SHARED_DEMO_NAME, SANDBOX_DURATION_MS } from '../config/workspace.js'
import { generateSandboxToken, hashSandboxToken } from '../utils/session-token.js'
import { cloneDemo } from './clone-demo.js'

import { fail } from '../utils/http.js'

export async function removeSandbox(id) {
  return prisma.workspace.deleteMany({ where: { id, type: 'SANDBOX' } })
}

export async function cleanExpired() {
  return prisma.workspace.deleteMany({ where: { type: 'SANDBOX', expiresAt: { lte: new Date() } } })
}

// A reset replaces only the verified workspace, in the same transaction as the clone.
export async function createSandbox(previousId) {
  const token = generateSandboxToken()
  const tokenHash = hashSandboxToken(token)

  const workspace = await prisma.$transaction(
    async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(574102)`
      const demos = await tx.workspace.findMany({
        where: { type: 'SHARED_DEMO', name: SHARED_DEMO_NAME },
        select: { id: true },
        take: 2,
      })
      if (demos.length !== 1) return null

      if (previousId) {
        const removed = await tx.workspace.deleteMany({
          where: { type: 'SANDBOX', id: previousId, expiresAt: { gt: new Date() } },
        })
        if (!removed.count) fail(401, 'Sandbox expired')
      }
      const active = await tx.workspace.count({ where: { type: 'SANDBOX' } })
      if (active >= 20) fail(429, 'Sandbox capacity reached. Please try again later.')

      const sandbox = await tx.workspace.create({
        data: {
          type: 'SANDBOX',
          name: 'Personal Sandbox',
          expiresAt: new Date(Date.now() + SANDBOX_DURATION_MS),
          sandboxSession: { create: { tokenHash } },
        },
        select: { id: true, name: true, type: true, expiresAt: true, createdAt: true },
      })

      // Keep the shared scan stable while copying related rows and the tank balance.
      const [template] =
        await tx.$queryRaw`SELECT "treatedLevel" FROM "Workspace" WHERE id = ${demos[0].id} FOR SHARE`
      await tx.workspace.update({
        where: { id: sandbox.id },
        data: { treatedLevel: template.treatedLevel },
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
    },
    { isolationLevel: 'ReadCommitted', timeout: 15000 },
  )

  return workspace ? { workspace, token } : null
}
