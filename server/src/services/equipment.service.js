import { audit } from './plant.service.js'
import { prisma } from '../config/prisma.js'

class EquipmentError extends Error {
  constructor(status, message) {
    super(message)
    this.name = 'EquipmentError'
    this.status = status
  }
}

function workspaceIdFor(workspace, write = false) {
  if (!workspace?.id || !['SHARED_DEMO', 'SANDBOX'].includes(workspace.type)) {
    throw new EquipmentError(401, 'Workspace required')
  }
  if (write && workspace.type !== 'SANDBOX') {
    throw new EquipmentError(403, 'Shared demo is read-only')
  }
  return workspace.id
}

function inWorkspace(workspaceId) {
  return { area: { plant: { workspaceId } } }
}

// Check both ends of optional links, including data imported with inconsistent IDs.
function equipmentRelations(workspaceId, details = false) {
  const own = inWorkspace(workspaceId)
  const validInstrument = { OR: [{ instrumentId: null }, { instrument: own }] }
  const channels = { controller: own, ...validInstrument }
  const workspace = { select: { id: true, name: true, type: true } }
  const plant = details ? { include: { workspace } } : { select: { id: true, name: true } }
  const include = {
    area: { include: { plant } },
    _count: {
      select: {
        instruments: { where: own },
        ioChannels: { where: channels },
        alarmRules: { where: validInstrument },
        maintenanceOrders: true,
      },
    },
  }

  if (details) {
    include.instruments = { where: own, orderBy: { tag: 'asc' } }
    include.ioChannels = { where: channels, orderBy: { channelNumber: 'asc' } }
    include.alarmRules = {
      where: validInstrument,
      include: { events: { take: 5, orderBy: [{ triggeredAt: 'desc' }, { id: 'desc' }] } },
    }
    include.maintenanceOrders = { orderBy: { createdAt: 'desc' } }
  }
  return include
}

export async function getAllEquipment(workspace, query) {
  const workspaceId = workspaceIdFor(workspace)
  const { page, limit, sortBy, sortOrder, search, areaId, type, status } = query
  const where = inWorkspace(workspaceId)
  if (areaId) where.areaId = areaId
  if (type) where.type = type
  if (status) where.status = status
  if (search) {
    const match = { contains: search, mode: 'insensitive' }
    where.OR = [{ tag: match }, { name: match }]
  }

  const [data, totalRecords] = await prisma.$transaction(
    [
      prisma.equipment.findMany({
        where,
        include: equipmentRelations(workspaceId),
        orderBy: [{ [sortBy]: sortOrder }, { id: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.equipment.count({ where }),
    ],
    { isolationLevel: 'RepeatableRead' },
  )

  return {
    data,
    pagination: {
      currentPage: page,
      pageSize: limit,
      totalRecords,
      totalPages: Math.ceil(totalRecords / limit),
    },
  }
}

export async function getEquipmentById(workspace, id) {
  const workspaceId = workspaceIdFor(workspace)
  const row = await prisma.equipment.findFirst({
    where: { id, ...inWorkspace(workspaceId) },
    include: equipmentRelations(workspaceId, true),
  })
  if (!row) throw new EquipmentError(404, 'Equipment not found')
  return row
}

// PostgreSQL row locks keep the ownership path stable until the mutation commits.
// Tagged templates bind values as parameters. Do not concatenate request strings.
async function lockArea(tx, workspaceId, areaId) {
  const [area] = await tx.$queryRaw`
        SELECT a."plantId"
        FROM "Area" a
        JOIN "Plant" p ON p.id = a."plantId"
        JOIN "Workspace" w ON w.id = p."workspaceId"
        WHERE a.id = ${areaId} AND w.id = ${workspaceId}
          AND w.type = 'SANDBOX' AND w."expiresAt" > (CURRENT_TIMESTAMP AT TIME ZONE 'UTC')
        FOR SHARE OF a, p FOR UPDATE OF w
    `
  if (!area) throw new EquipmentError(404, 'Area not found')
  return area
}

async function lockEquipment(tx, workspaceId, id) {
  const [row] = await tx.$queryRaw`
        SELECT e."areaId", e.tag, a."plantId", w.scenario
        FROM "Equipment" e
        JOIN "Area" a ON a.id = e."areaId"
        JOIN "Plant" p ON p.id = a."plantId"
        JOIN "Workspace" w ON w.id = p."workspaceId"
        WHERE e.id = ${id} AND w.id = ${workspaceId}
          AND w.type = 'SANDBOX' AND w."expiresAt" > (CURRENT_TIMESTAMP AT TIME ZONE 'UTC')
        FOR UPDATE OF e FOR SHARE OF a, p FOR UPDATE OF w
    `
  if (!row) throw new EquipmentError(404, 'Equipment not found')
  return row
}

export async function createEquipment(workspace, input) {
  const workspaceId = workspaceIdFor(workspace, true)
  return prisma.$transaction(async (tx) => {
    await lockArea(tx, workspaceId, input.areaId)
    if ((await tx.equipment.count({ where: inWorkspace(workspaceId) })) >= 200) {
      throw new EquipmentError(409, 'Sandbox equipment limit reached')
    }
    if (await tx.equipment.count({ where: { ...inWorkspace(workspaceId), tag: input.tag } })) {
      throw new EquipmentError(409, 'Tag already exists in this workspace')
    }
    const record = await tx.equipment.create({ data: input, include: equipmentRelations(workspaceId) })
    await audit(tx, workspaceId, 'EQUIPMENT_CREATED', 'Equipment', record.id, { tag: record.tag })
    return record
  })
}

export async function updateEquipment(workspace, id, input) {
  const workspaceId = workspaceIdFor(workspace, true)
  return prisma.$transaction(async (tx) => {
    const current = await lockEquipment(tx, workspaceId, id)
    if (input.areaId && input.areaId !== current.areaId) {
      const target = await lockArea(tx, workspaceId, input.areaId)
      if (target.plantId !== current.plantId) {
        throw new EquipmentError(409, 'Choose an area within the same plant')
      }
    }
    if (
      input.areaId &&
      input.areaId !== current.areaId &&
      ((await tx.iOChannel.count({ where: { equipmentId: id } })) ||
        (await tx.instrument.count({ where: { equipmentId: id } })))
    )
      throw new EquipmentError(409, 'Disconnect linked equipment before moving it')
    if (
      current.tag === 'P-101' &&
      ['LOW_INTAKE', 'PUMP_STOPPED'].includes(current.scenario) &&
      input.status === 'RUNNING'
    ) {
      throw new EquipmentError(409, 'Clear the pump trip scenario first')
    }
    if (
      input.tag &&
      input.tag !== current.tag &&
      (await tx.iOChannel.count({ where: { equipmentId: id } }))
    ) {
      throw new EquipmentError(409, 'Linked control tags cannot be renamed')
    }
    if (
      input.tag &&
      input.tag !== current.tag &&
      (await tx.equipment.count({ where: { ...inWorkspace(workspaceId), tag: input.tag } }))
    ) {
      throw new EquipmentError(409, 'Tag already exists in this workspace')
    }
    if (input.status) {
      await tx.iOChannel.updateMany({
        where: { equipmentId: id, signalType: 'DO', controller: inWorkspace(workspaceId) },
        data: { outputValue: input.status === 'RUNNING' ? 1 : 0 },
      })
    }
    await audit(tx, workspaceId, 'EQUIPMENT_UPDATED', 'Equipment', id, { fields: Object.keys(input) })
    return tx.equipment.update({
      where: { id, ...inWorkspace(workspaceId) },
      data: input,
      include: equipmentRelations(workspaceId),
    })
  })
}

export async function deleteEquipment(workspace, id) {
  const workspaceId = workspaceIdFor(workspace, true)
  return prisma.$transaction(
    async (tx) => {
      await lockEquipment(tx, workspaceId, id)
      const where = { id, ...inWorkspace(workspaceId) }
      // All dependencies must block deletion, even inconsistent links hidden on reads.
      const equipment = await tx.equipment.findUniqueOrThrow({
        where,
        select: { _count: true },
      })
      if (Object.values(equipment._count).some((count) => count > 0)) {
        throw new EquipmentError(409, 'Equipment has linked records and cannot be deleted')
      }
      await audit(tx, workspaceId, 'EQUIPMENT_DELETED', 'Equipment', id)
      return tx.equipment.delete({ where, select: { id: true, tag: true, name: true } })
    },
    { isolationLevel: 'ReadCommitted' },
  )
}
