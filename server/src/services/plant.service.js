import { prisma } from '../config/prisma.js'
import { fail } from '../utils/http.js'

export const areaScope = (workspaceId) => ({ plant: { workspaceId } })
export const assetScope = (workspaceId) => ({ area: areaScope(workspaceId) })

export function sensorScope(id) {
  return { ...assetScope(id), OR: [{ equipmentId: null }, { equipment: assetScope(id) }] }
}

export function channelScope(id) {
  return {
    controller: assetScope(id),
    AND: [
      { OR: [{ equipmentId: null }, { equipment: assetScope(id) }] },
      { OR: [{ instrumentId: null }, { instrument: sensorScope(id) }] },
    ],
  }
}

export function ruleScope(id) {
  return {
    AND: [
      { OR: [{ equipmentId: null }, { equipment: assetScope(id) }] },
      { OR: [{ instrumentId: null }, { instrument: sensorScope(id) }] },
      { OR: [{ instrumentId: { not: null } }, { equipmentId: { not: null } }] },
    ],
  }
}

export function audit(tx, workspaceId, action, entityType, entityId, details) {
  return tx.auditLog.create({
    data: { workspaceId, actorType: 'VISITOR', action, entityType, entityId, details },
  })
}

// Serialize changes with simulation scans and reset, then recheck the sandbox lease.
export async function edit(workspace, operation) {
  if (!workspace?.id || workspace.type !== 'SANDBOX') fail(403, 'Start a sandbox first')
  return prisma.$transaction(async (tx) => {
    const [state] = await tx.$queryRaw`
      SELECT id, scenario, running FROM "Workspace"
      WHERE id = ${workspace.id} AND type = 'SANDBOX'
        AND "expiresAt" > (CURRENT_TIMESTAMP AT TIME ZONE 'UTC') FOR UPDATE`
    if (!state) fail(401, 'Sandbox expired')
    return operation(tx, state)
  })
}

export function sensors(id) {
  return prisma.instrument.findMany({
    where: sensorScope(id),
    orderBy: [{ tag: 'asc' }, { id: 'asc' }],
    include: { measurements: { orderBy: { recordedAt: 'desc' }, take: 1 } },
  })
}

export function readPlant(id) {
  const scope = assetScope(id)
  return Promise.all([
    prisma.workspace.findUniqueOrThrow({
      where: { id },
      select: {
        id: true,
        name: true,
        type: true,
        expiresAt: true,
        scenario: true,
        running: true,
        scannedAt: true,
      },
    }),
    prisma.area.findMany({
      where: areaScope(id),
      orderBy: { createdAt: 'asc' },
      include: { plant: { select: { name: true } } },
    }),
    prisma.equipment.findMany({ where: scope, orderBy: { tag: 'asc' } }),
    sensors(id),
    prisma.iOController.findMany({ where: scope, orderBy: { tag: 'asc' } }),
    prisma.iOChannel.findMany({
      where: channelScope(id),
      orderBy: [{ controllerId: 'asc' }, { channelNumber: 'asc' }],
    }),
    prisma.alarmEvent.count({ where: { alarmRule: ruleScope(id), state: { not: 'CLEARED' } } }),
  ]).then(([workspace, areas, equipment, instruments, controllers, channels, openAlarms]) => ({
    workspace,
    areas,
    equipment,
    instruments,
    controllers,
    channels,
    openAlarms,
  }))
}
