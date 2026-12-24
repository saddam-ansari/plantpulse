import { Router } from 'express'
import { z } from 'zod'
import { prisma } from '../config/prisma.js'
import { fail } from '../utils/http.js'
import {
  areaScope,
  assetScope,
  audit,
  channelScope,
  edit,
  sensorScope,
} from '../services/plant.service.js'

const router = Router()
const label = z.string().trim().min(1).max(100)
const key = z.string().cuid()

router.get('/plants', async (req, res) => {
  const data = await prisma.plant.findMany({
    where: { workspaceId: req.workspace.id },
    orderBy: { createdAt: 'asc' },
    include: { areas: { orderBy: { name: 'asc' }, include: { _count: true } } },
  })
  res.json({ success: true, data })
})

router.get('/plants/:id', async (req, res) => {
  const data = await prisma.plant.findFirstOrThrow({
    where: { id: req.params.id, workspaceId: req.workspace.id },
    include: { areas: true },
  })
  res.json({ success: true, data })
})

router.get('/areas', async (req, res) => {
  const data = await prisma.area.findMany({
    where: areaScope(req.workspace.id),
    orderBy: { name: 'asc' },
  })
  res.json({ success: true, data })
})

for (const entity of ['plant', 'area']) {
  const path = '/' + entity + 's'
  const isPlant = entity === 'plant'
  const scope = (id) => (isPlant ? { workspaceId: id } : areaScope(id))
  const model = z.object({ name: label, description: z.string().trim().max(500).optional() }).strict()
  router.post(path, async (req, res) => {
    const input = (isPlant ? model : model.extend({ plantId: key })).parse(req.body)
    const data = await edit(req.workspace, async (tx, { id }) => {
      if ((await tx[entity].count({ where: scope(id) })) >= (isPlant ? 5 : 20))
        fail(409, 'Workspace limit reached')
      if (!isPlant) await tx.plant.findFirstOrThrow({ where: { id: input.plantId, workspaceId: id } })
      const row = await tx[entity].create({ data: isPlant ? { ...input, workspaceId: id } : input })
      if (!isPlant)
        await tx.iOController.create({
          data: { areaId: row.id, tag: 'PLC-001', name: row.name + ' controller' },
        })
      await audit(tx, id, entity.toUpperCase() + '_CREATED', entity, row.id)
      return row
    })
    res.status(201).json({ success: true, data })
  })
  router.patch(path + '/:id', async (req, res) => {
    const input = model.parse(req.body)
    const data = await edit(req.workspace, async (tx, { id }) => {
      const row = await tx[entity].update({ where: { id: req.params.id, ...scope(id) }, data: input })
      await audit(tx, id, entity.toUpperCase() + '_UPDATED', entity, row.id)
      return row
    })
    res.json({ success: true, data })
  })
  router.delete(path + '/:id', async (req, res) => {
    await edit(req.workspace, async (tx, { id }) => {
      const where = { id: req.params.id, ...scope(id) }
      const row = await tx[entity].findFirstOrThrow({ where, include: { _count: true } })
      const count = row._count
      if (
        isPlant
          ? count.areas
          : count.instruments ||
            count.equipment ||
            (await tx.iOChannel.count({
              where: { controller: { areaId: row.id } },
            }))
      )
        fail(409, 'Remove dependent records first')
      await tx[entity].delete({ where })
      await audit(tx, id, entity.toUpperCase() + '_DELETED', entity, row.id)
    })
    res.json({ success: true })
  })
}

router.post('/controllers', async (req, res) => {
  const input = z
    .object({ areaId: key, tag: label.max(50), name: label })
    .strict()
    .parse(req.body)
  const data = await edit(req.workspace, async (tx, { id }) => {
    await tx.area.findFirstOrThrow({ where: { id: input.areaId, ...areaScope(id) } })
    if ((await tx.iOController.count({ where: { areaId: input.areaId } })) >= 4)
      fail(409, 'Four controllers permitted per area')
    const row = await tx.iOController.create({ data: input })
    await audit(tx, id, 'CONTROLLER_CREATED', 'IOController', row.id)
    return row
  })
  res.status(201).json({ success: true, data })
})

// Analog inputs are allocated when a sensor is created. Other signals are mapped to equipment.
router.post('/io-channels', async (req, res) => {
  const input = z
    .object({
      controllerId: key,
      equipmentId: key,
      signalType: z.enum(['DI', 'DO', 'AO']),
    })
    .strict()
    .parse(req.body)
  const data = await edit(req.workspace, async (tx, { id }) => {
    const plc = await tx.iOController.findFirstOrThrow({
      where: { id: input.controllerId, isSimulated: true, ...assetScope(id) },
    })
    const asset = await tx.equipment.findFirstOrThrow({
      where: { id: input.equipmentId, areaId: plc.areaId, ...assetScope(id) },
    })
    const signal = input.signalType
    const analog = signal === 'AO'
    if (analog && !['PUMP', 'VALVE'].includes(asset.type))
      fail(400, 'Use a pump or valve for an analog output')
    if (await tx.iOChannel.count({ where: { equipmentId: asset.id, signalType: signal } }))
      fail(409, 'Signal already mapped to this equipment')
    const last = await tx.iOChannel.aggregate({
      where: { controllerId: plc.id },
      _max: { channelNumber: true },
    })
    const number = (last._max.channelNumber || 0) + 1
    const row = await tx.iOChannel.create({
      data: {
        ...input,
        name:
          asset.tag +
          ' ' +
          (signal === 'DI' ? 'Running Feedback' : analog ? 'Reference' : 'Run Command'),
        tag: signal + '-' + String(number).padStart(3, '0'),
        channelNumber: number,
        rawMin: analog ? 4 : 0,
        rawMax: analog ? 20 : 1,
        engineeringMin: 0,
        engineeringMax: analog ? 100 : 1,
        unit: analog ? '%' : null,
      },
    })
    await audit(tx, id, 'CHANNEL_CREATED', 'IOChannel', row.id)
    return row
  })
  res.status(201).json({ success: true, data })
})

router.post('/io-channels/:id/assign', async (req, res) => {
  const { controllerId } = z.object({ controllerId: key }).strict().parse(req.body)
  const data = await edit(req.workspace, async (tx, { id }) => {
    const channel = await tx.iOChannel.findFirstOrThrow({
      where: { id: req.params.id, ...channelScope(id) },
      include: { controller: true },
    })
    await tx.iOController.findFirstOrThrow({
      where: { id: controllerId, areaId: channel.controller.areaId, isSimulated: true },
    })
    const last = await tx.iOChannel.aggregate({
      where: { controllerId },
      _max: { channelNumber: true },
    })
    const number = (last._max.channelNumber || 0) + 1
    const updated = await tx.iOChannel.update({
      where: { id: channel.id },
      data: {
        controllerId,
        channelNumber: number,
        tag: channel.signalType + '-' + String(number).padStart(3, '0'),
        address: null,
      },
    })
    await audit(tx, id, 'CHANNEL_REASSIGNED', 'IOChannel', updated.id)
    return updated
  })
  res.json({ success: true, data })
})

router.delete('/io-channels/:id', async (req, res) => {
  await edit(req.workspace, async (tx, { id }) => {
    const channel = await tx.iOChannel.findFirstOrThrow({
      where: { id: req.params.id, ...channelScope(id) },
      include: { equipment: true },
    })
    if (channel.instrumentId || ['P-101', 'XV-101'].includes(channel.equipment?.tag))
      fail(409, 'This signal is required by the simulation')
    await tx.iOChannel.delete({ where: { id: channel.id } })
    await audit(tx, id, 'CHANNEL_REMOVED', 'IOChannel', channel.id)
  })
  res.json({ success: true })
})

router.post('/alarm-rules', async (req, res) => {
  const input = z
    .object({
      name: label,
      instrumentId: key,
      condition: z.enum(['HIGH', 'HIGH_HIGH', 'LOW', 'LOW_LOW', 'BAD_QUALITY']),
      severity: z.enum(['INFO', 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
      threshold: z.number().nullable(),
    })
    .strict()
    .parse(req.body)
  const data = await edit(req.workspace, async (tx, { id }) => {
    const sensor = await tx.instrument.findFirstOrThrow({
      where: { id: input.instrumentId, ...sensorScope(id) },
    })
    if (input.condition === 'BAD_QUALITY') input.threshold = null
    else if (
      input.threshold == null ||
      input.threshold < sensor.minRange ||
      input.threshold > sensor.maxRange
    )
      fail(400, 'Use a threshold within the instrument range')
    if ((await tx.alarmRule.count({ where: { instrumentId: sensor.id } })) >= 8)
      fail(409, 'Eight rules permitted per instrument')
    const rule = await tx.alarmRule.create({ data: input })
    await audit(tx, id, 'ALARM_RULE_CREATED', 'AlarmRule', rule.id)
    return rule
  })
  res.status(201).json({ success: true, data })
})
export default router
