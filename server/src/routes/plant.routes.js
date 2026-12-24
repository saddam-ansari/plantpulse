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
  readPlant,
  sensors,
  sensorScope,
} from '../services/plant.service.js'
import { scan } from '../services/simulation.js'

const router = Router()
const text = z.string().trim().min(1).max(100)
const numeric = z.number().finite().min(-1e6).max(1e6)
const sensor = z
  .object({
    areaId: z.string().cuid(),
    equipmentId: z.string().cuid().nullable().optional(),
    tag: text.max(50),
    name: text,
    type: z.enum([
      'PRESSURE',
      'TEMPERATURE',
      'LEVEL',
      'FLOW',
      'PH',
      'TURBIDITY',
      'CONDUCTIVITY',
      'CHLORINE',
      'OTHER',
    ]),
    unit: text.max(16),
    minRange: numeric,
    maxRange: numeric,
    isActive: z.boolean().optional(),
  })
  .strict()

router.get('/overview', async (req, res) => {
  const data = await readPlant(req.workspace.id)
  data.workspace.role = req.workspace.role || (req.workspace.type === 'SANDBOX' ? 'ADMIN' : 'VISITOR')
  res.json({ success: true, data })
})

router.get('/instruments', async (req, res) => {
  res.json({ success: true, data: await sensors(req.workspace.id) })
})

router.get('/instruments/:id', async (req, res) => {
  const data = await prisma.instrument.findFirstOrThrow({
    where: { id: req.params.id, ...sensorScope(req.workspace.id) },
    include: { measurements: { orderBy: { recordedAt: 'desc' }, take: 1 } },
  })
  res.json({ success: true, data })
})

router.get('/instruments/:id/measurements', async (req, res) => {
  const { hours } = z
    .object({ hours: z.coerce.number().int().min(1).max(24).default(24) })
    .parse(req.query)
  const instrument = await prisma.instrument.findFirstOrThrow({
    where: { id: req.params.id, ...sensorScope(req.workspace.id) },
    select: {
      measurements: {
        where: { recordedAt: { gte: new Date(Date.now() - hours * 3600000) } },
        orderBy: { recordedAt: 'desc' },
        take: 289,
      },
    },
  })
  res.json({ success: true, data: instrument.measurements.reverse() })
})

async function saveSensor(req, res) {
  const key = req.params.id
  const input = (key ? sensor.partial() : sensor).parse(req.body)
  if (!Object.keys(input).length) fail(400, 'Choose fields to update')
  const data = await edit(req.workspace, async (tx, { id }) => {
    const existing =
      key && (await tx.instrument.findFirstOrThrow({ where: { id: key, ...sensorScope(id) } }))
    const next = { ...existing, ...input }
    if (next.minRange >= next.maxRange) fail(400, 'Maximum must exceed minimum')
    if (existing && existing.areaId !== next.areaId)
      fail(409, 'A wired instrument must stay in its area')
    await tx.area.findFirstOrThrow({ where: { id: next.areaId, ...areaScope(id) } })
    if (next.equipmentId)
      await tx.equipment.findFirstOrThrow({
        where: { id: next.equipmentId, areaId: next.areaId, ...assetScope(id) },
      })
    if (!existing || next.tag !== existing.tag) {
      if (await tx.instrument.count({ where: { tag: next.tag, ...assetScope(id) } }))
        fail(409, 'Choose a distinct instrument tag')
      if (existing && (await tx.alarmRule.count({ where: { instrumentId: key } })))
        fail(409, 'A tag used in alarm rules cannot be renamed')
    }
    if (existing && (existing.minRange !== next.minRange || existing.maxRange !== next.maxRange)) {
      const rules = await tx.alarmRule.findMany({
        where: { instrumentId: key, threshold: { not: null } },
      })
      if (rules.some((r) => r.threshold < next.minRange || r.threshold > next.maxRange))
        fail(409, 'Update alarm thresholds before narrowing this range')
    }
    const scaling = {
      engineeringMin: next.minRange,
      engineeringMax: next.maxRange,
      unit: next.unit,
      name: next.tag + ' Analog Input',
    }
    let record
    if (existing) {
      record = await tx.instrument.update({ where: { id: key }, data: input })
      await tx.iOChannel.updateMany({
        where: { instrumentId: key, ...channelScope(id) },
        data: { ...scaling, equipmentId: next.equipmentId ?? null },
      })
    } else {
      if ((await tx.instrument.count({ where: assetScope(id) })) >= 100)
        fail(409, 'Sandbox instrument limit reached')
      const controller = await tx.iOController.findFirstOrThrow({
        where: { areaId: next.areaId, isSimulated: true },
        orderBy: { tag: 'asc' },
      })
      const last = await tx.iOChannel.aggregate({
        where: { controllerId: controller.id },
        _max: { channelNumber: true },
      })
      const number = (last._max.channelNumber ?? 0) + 1
      record = await tx.instrument.create({ data: { ...input, signalType: 'AI' } })
      await tx.iOChannel.create({
        data: {
          ...scaling,
          equipmentId: next.equipmentId ?? null,
          controllerId: controller.id,
          instrumentId: record.id,
          channelNumber: number,
          tag: 'AI-' + String(number).padStart(3, '0'),
          signalType: 'AI',
          rawMin: 4,
          rawMax: 20,
        },
      })
    }
    await audit(
      tx,
      id,
      existing ? 'INSTRUMENT_UPDATED' : 'INSTRUMENT_CREATED',
      'Instrument',
      record.id,
      { tag: record.tag },
    )
    return record
  })
  res.status(key ? 200 : 201).json({ success: true, data })
}

router.post('/instruments', saveSensor)
router.patch('/instruments/:id', saveSensor)
router.delete('/instruments/:id', async (req, res) => {
  const data = await edit(req.workspace, async (tx, { id }) => {
    const item = await tx.instrument.findFirstOrThrow({
      where: { id: req.params.id, ...sensorScope(id) },
      include: { _count: true },
    })
    if (item._count.alarmRules || item._count.calibrations)
      fail(409, 'Instrument has rules or calibration history')
    await tx.iOChannel.deleteMany({ where: { instrumentId: item.id, ...channelScope(id) } })
    await tx.instrument.delete({ where: { id: item.id } })
    await audit(tx, id, 'INSTRUMENT_DELETED', 'Instrument', item.id, { tag: item.tag })
    return { id: item.id }
  })
  res.json({ success: true, data })
})

router.get('/controllers', async (req, res) => {
  res.json({
    success: true,
    data: await prisma.iOController.findMany({ where: assetScope(req.workspace.id) }),
  })
})
router.get('/io-channels', async (req, res) => {
  res.json({
    success: true,
    data: await prisma.iOChannel.findMany({ where: channelScope(req.workspace.id) }),
  })
})

router.patch('/controllers/:id', async (req, res) => {
  const input = z
    .object({ status: z.enum(['ONLINE', 'OFFLINE', 'FAULT']) })
    .strict()
    .parse(req.body)
  const data = await edit(req.workspace, async (tx, { id }) => {
    const controller = await tx.iOController.update({
      where: { id: req.params.id, isSimulated: true, ...assetScope(id) },
      data: input,
    })
    await audit(tx, id, 'CONTROLLER_UPDATED', 'IOController', controller.id, input)
    return controller
  })
  res.json({ success: true, data })
})

router.patch('/io-channels/:id', async (req, res) => {
  const input = z
    .object({
      isEnabled: z.boolean().optional(),
      outputValue: z.number().min(0).max(100).optional(),
    })
    .strict()
    .refine((obj) => Object.keys(obj).length > 0)
    .parse(req.body)
  const data = await edit(req.workspace, async (tx, state) => {
    const ch = await tx.iOChannel.findFirstOrThrow({
      where: { id: req.params.id, ...channelScope(state.id), isSimulated: true },
      include: { controller: true, equipment: true },
    })
    const value = input.outputValue
    if (value != null) {
      if (!['AO', 'DO'].includes(ch.signalType)) fail(400, 'Inputs are read-only')
      if (!ch.isEnabled || input.isEnabled === false || ch.controller.status !== 'ONLINE')
        fail(409, 'Output unavailable')
      if (ch.signalType === 'DO' && ![0, 1].includes(value)) fail(400, 'Digital commands accept 0 or 1')
      const asset = ch.equipment
      if (!asset || ['FAULT', 'MAINTENANCE'].includes(asset.status)) fail(409, 'Equipment unavailable')
      if (asset.tag === 'P-101' && ['LOW_INTAKE', 'PUMP_STOPPED'].includes(state.scenario) && value > 0)
        fail(409, 'Clear the pump trip scenario first')
      if (ch.signalType === 'DO' || asset.type === 'VALVE') {
        await tx.equipment.update({
          where: { id: asset.id },
          data: { status: value > 0 ? 'RUNNING' : 'STOPPED' },
        })
      }
    }
    await audit(tx, state.id, 'CHANNEL_UPDATED', 'IOChannel', ch.id, input)
    return tx.iOChannel.update({ where: { id: ch.id }, data: input })
  })
  res.json({ success: true, data })
})

router.patch('/simulation', async (req, res) => {
  const input = z
    .object({
      running: z.boolean().optional(),
      scenario: z
        .enum([
          'NORMAL',
          'FILTER_BLOCKAGE',
          'LOW_INTAKE',
          'SENSOR_FAILURE',
          'HIGH_LEVEL',
          'PUMP_STOPPED',
          'STALE_SIGNAL',
          'FLOW_MISMATCH',
        ])
        .optional(),
    })
    .strict()
    .refine((obj) => Object.keys(obj).length > 0)
    .parse(req.body)
  const data = await edit(req.workspace, async (tx, { id }) => {
    if (['LOW_INTAKE', 'PUMP_STOPPED'].includes(input.scenario)) {
      await tx.equipment.updateMany({
        where: { ...assetScope(id), tag: 'P-101', status: 'RUNNING' },
        data: { status: 'STOPPED' },
      })
      await tx.iOChannel.updateMany({
        where: { ...channelScope(id), equipment: { tag: 'P-101' }, signalType: 'DO' },
        data: { outputValue: 0 },
      })
    }
    await audit(tx, id, 'SIMULATION_CHANGED', 'Workspace', id, input)
    return tx.workspace.update({ where: { id }, data: input })
  })
  if (data.running || input.scenario) await scan(data.id, true)
  res.json({ success: true, data })
})

router.post('/simulation/step', async (req, res) => {
  if (!(await scan(req.workspace.id, true))) fail(409, 'Plant is busy. Try again.')
  res.json({ success: true })
})
export default router
