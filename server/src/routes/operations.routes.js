import { Router } from 'express'
import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { prisma } from '../config/prisma.js'
import { assetScope, audit, edit, ruleScope, sensorScope } from '../services/plant.service.js'
import { fail } from '../utils/http.js'

// All handlers are mounted after requireWorkspaceAccess.
const router = Router()
const label = z.string().trim().min(1).max(100)

router.get('/alarms', async (req, res) => {
  const scope = ruleScope(req.workspace.id)
  const [rules, open, history] = await Promise.all([
    prisma.alarmRule.findMany({ where: scope, orderBy: { name: 'asc' } }),
    prisma.alarmEvent.findMany({
      where: { alarmRule: scope, state: { not: 'CLEARED' } },
      orderBy: { triggeredAt: 'desc' },
    }),
    prisma.alarmEvent.findMany({
      where: { alarmRule: scope, state: 'CLEARED' },
      orderBy: { clearedAt: 'desc' },
      take: 100,
    }),
  ])
  res.json({ success: true, data: { rules, events: [...open, ...history] } })
})

router.patch('/alarms/:id/acknowledge', async (req, res) => {
  const data = await edit(req.workspace, async (tx, { id }) => {
    const match = await tx.alarmEvent.findFirstOrThrow({
      where: { id: req.params.id, alarmRule: ruleScope(id) },
    })
    if (match.state !== 'ACTIVE') fail(409, 'Alarm is no longer active')
    const record = await tx.alarmEvent.update({
      where: { id: match.id, state: 'ACTIVE' },
      data: { state: 'ACKNOWLEDGED', acknowledgedAt: new Date(), acknowledgedBy: 'Sandbox operator' },
    })
    await audit(tx, id, 'ALARM_ACKNOWLEDGED', 'AlarmEvent', match.id)
    return record
  })
  res.json({ success: true, data })
})

router.patch('/alarm-rules/:id', async (req, res) => {
  const input = z
    .object({
      threshold: z.number().finite(),
      deadband: z.number().nonnegative(),
      delaySeconds: z.number().int().min(0).max(600),
    })
    .strict()
    .parse(req.body)
  const data = await edit(req.workspace, async (tx, { id }) => {
    const rule = await tx.alarmRule.findFirstOrThrow({
      where: { id: req.params.id, ...ruleScope(id) },
      include: { instrument: true },
    })
    const s = rule.instrument
    if (!s || !['HIGH', 'HIGH_HIGH', 'LOW', 'LOW_LOW'].includes(rule.condition))
      fail(400, 'Rule has no adjustable threshold')
    const clearAt =
      input.threshold + (rule.condition.startsWith('HIGH') ? -input.deadband : input.deadband)
    if ([input.threshold, clearAt].some((n) => n < s.minRange || n > s.maxRange))
      fail(400, 'Check threshold and deadband against the sensor range')
    await audit(tx, id, 'ALARM_RULE_CHANGED', 'AlarmRule', rule.id, input)
    return tx.alarmRule.update({ where: { id: rule.id }, data: { ...input, pendingSince: null } })
  })
  res.json({ success: true, data })
})

router.get('/maintenance', async (req, res) => {
  const { id } = req.workspace
  const [orders, calibrations] = await Promise.all([
    prisma.maintenanceWorkOrder.findMany({
      where: { equipment: assetScope(id) },
      orderBy: { createdAt: 'desc' },
      take: 200,
    }),
    prisma.calibrationRecord.findMany({
      where: { instrument: sensorScope(id) },
      orderBy: { calibratedAt: 'desc' },
      take: 200,
    }),
  ])
  res.json({ success: true, data: { orders, calibrations } })
})

router.post('/maintenance', async (req, res) => {
  const input = z
    .object({
      equipmentId: z.string().cuid(),
      title: label,
      assignedTo: label.optional(),
      priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
      type: z.enum(['PREVENTIVE', 'CORRECTIVE', 'INSPECTION', 'EMERGENCY']),
      scheduledAt: z.string().datetime().optional(),
    })
    .strict()
    .parse(req.body)
  const data = await edit(req.workspace, async (tx, { id }) => {
    await tx.equipment.findFirstOrThrow({ where: { id: input.equipmentId, ...assetScope(id) } })
    if ((await tx.maintenanceWorkOrder.count({ where: { equipment: assetScope(id) } })) >= 200)
      fail(409, 'Work order limit reached')
    const row = await tx.maintenanceWorkOrder.create({
      data: { ...input, workOrderNo: 'WO-' + randomUUID() },
    })
    await audit(tx, id, 'ORDER_OPENED', 'MaintenanceWorkOrder', row.id, { title: row.title })
    return row
  })
  res.status(201).json({ success: true, data })
})

router.patch('/maintenance/:id', async (req, res) => {
  const input = z
    .object({ status: z.enum(['IN_PROGRESS', 'COMPLETED', 'ON_HOLD', 'CANCELLED']) })
    .strict()
    .parse(req.body)
  const data = await edit(req.workspace, async (tx, { id }) => {
    const item = await tx.maintenanceWorkOrder.findFirstOrThrow({
      where: { id: req.params.id, equipment: assetScope(id) },
    })
    if (['COMPLETED', 'CANCELLED'].includes(item.status)) fail(409, 'This order is closed')
    const update = { status: input.status }
    if (!item.startedAt && ['IN_PROGRESS', 'COMPLETED'].includes(input.status))
      update.startedAt = new Date()
    if (input.status === 'COMPLETED') update.completedAt = new Date()
    await audit(tx, id, 'ORDER_UPDATED', 'MaintenanceWorkOrder', item.id, input)
    return tx.maintenanceWorkOrder.update({ where: { id: item.id }, data: update })
  })
  res.json({ success: true, data })
})

router.post('/calibrations', async (req, res) => {
  const input = z
    .object({
      instrumentId: z.string().cuid(),
      result: z.enum(['PASSED', 'FAILED', 'CONDITIONAL']),
      performedBy: label,
      asFoundValue: z.number(),
      asLeftValue: z.number(),
      nextDueAt: z.string().datetime().optional(),
    })
    .strict()
    .parse(req.body)
  const data = await edit(req.workspace, async (tx, { id }) => {
    await tx.instrument.findFirstOrThrow({ where: { id: input.instrumentId, ...sensorScope(id) } })
    const row = await tx.calibrationRecord.create({ data: { ...input, calibratedAt: new Date() } })
    await audit(tx, id, 'CALIBRATION_RECORDED', 'CalibrationRecord', row.id, { result: row.result })
    return row
  })
  res.status(201).json({ success: true, data })
})

router.get('/reports', async (req, res) => {
  const id = req.workspace.id
  const [activity, orders, alarms, equipment] = await Promise.all([
    prisma.auditLog.findMany({
      where: { workspaceId: id },
      orderBy: { createdAt: 'desc' },
      take: 100,
      select: { id: true, action: true, entityType: true, actorType: true, createdAt: true },
    }),
    prisma.maintenanceWorkOrder.groupBy({
      by: ['status'],
      where: { equipment: assetScope(id) },
      _count: true,
    }),
    prisma.alarmEvent.groupBy({ by: ['state'], where: { alarmRule: ruleScope(id) }, _count: true }),
    prisma.equipment.groupBy({ by: ['status'], where: assetScope(id), _count: true }),
  ])
  res.json({ success: true, data: { activity, orders, alarms, equipment } })
})
export default router
