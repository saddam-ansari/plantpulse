import { prisma } from '../config/prisma.js'
import { assetScope, channelScope, ruleScope, sensorScope } from './plant.service.js'

const defaults = {
  'PT-101': 4.8,
  'LT-101': 68,
  'FT-101': 125,
  'PT-102': 7.3,
  'PT-103': 3.6,
  'TT-101': 32,
  'AIT-102': 4.1,
  'PT-104': 7.5,
  'FT-102': 8.5,
  'AIT-101': 7.2,
  'LT-102': 72,
  'LT-103': 78,
  'FT-103': 125,
  'AIT-103': 0.8,
  'TT-102': 42,
}
const round = (n) => Math.round(n * 1000) / 1000
const bucket = 300_000

// A 50 m³ tank. Ignore time spent asleep and cap each integration step at ten seconds.
export function tankLevel(level, inlet, outlet, seconds) {
  const change = (((inlet - outlet) * Math.min(10, Math.max(seconds, 0))) / 3600 / 50) * 100
  return Math.max(0, Math.min(100, level + change))
}

export function sample(sensor, state, now) {
  const { tag, minRange: low, maxRange: high, unit, type } = sensor
  const output = state.outputs.get(sensor.equipmentId)
  const asset = state.equipment.get(sensor.equipmentId)
  const ai = state.inputs.get(sensor.id)
  const min = low ?? 0
  const max = high ?? 100
  const span = max - min
  const wave =
    Math.sin(now / 44000 + sensor.id.charCodeAt(sensor.id.length - 1)) * 0.012 +
    Math.sin(now / 9100) * 0.004
  let value = (defaults[tag] ?? min + span / 2) + span * wave
  if (asset?.type === 'PUMP' && ['PRESSURE', 'FLOW'].includes(type)) {
    value *= asset.status === 'RUNNING' ? (output ?? 100) / 100 : 0
  }
  if (tag === 'FT-101') value *= state.valve / 100
  if (state.scenario === 'FILTER_BLOCKAGE' && tag === 'PT-102') value = 10 + wave
  if (state.scenario === 'LOW_INTAKE' && tag === 'LT-101') value = 14 + wave
  if (tag === 'LT-103') value = state.scenario === 'HIGH_LEVEL' ? 96 : (state.treatedLevel ?? 78)
  if (tag === 'FT-103' && state.scenario === 'FLOW_MISMATCH') value *= 0.15
  const stale = tag === 'TT-101' && state.scenario === 'STALE_SIGNAL'
  const bad =
    (state.scenario === 'SENSOR_FAILURE' && tag === 'AIT-102') ||
    (ai && (!ai.isEnabled || ai.controller.status !== 'ONLINE'))
  value = round(Math.max(min, Math.min(max, value)))
  const rawMin = ai?.rawMin ?? 4
  const rawMax = ai?.rawMax ?? 20
  const raw = rawMin + ((value - min) / span) * (rawMax - rawMin)
  return {
    instrumentId: sensor.id,
    recordedAt: new Date(now),
    unit,
    engineeringValue: value,
    rawValue: round(raw),
    quality: bad ? 'BAD' : stale ? 'UNCERTAIN' : 'GOOD',
  }
}

export function alarmCondition(rule, reading, active) {
  if (!reading) return rule.condition === 'BAD_QUALITY' ? true : null
  if (rule.condition === 'BAD_QUALITY') return reading.quality !== 'GOOD'
  if (reading.quality !== 'GOOD' || rule.threshold == null) return null
  const margin = active ? rule.deadband : 0
  if (rule.condition.startsWith('HIGH')) return reading.engineeringValue >= rule.threshold - margin
  if (rule.condition.startsWith('LOW')) return reading.engineeringValue <= rule.threshold + margin
  return null
}

async function evaluateRules(tx, id, readings, equipment, now) {
  const rules = await tx.alarmRule.findMany({
    where: { ...ruleScope(id), isEnabled: true },
    include: { events: { where: { state: { not: 'CLEARED' } }, take: 1 } },
  })
  for (const rule of rules) {
    const asset = equipment.get(rule.equipmentId)
    const reading = rule.instrumentId
      ? readings.get(rule.instrumentId)
      : { quality: asset?.status === 'FAULT' ? 'BAD' : 'GOOD', engineeringValue: null }
    const open = rule.events.length > 0
    const trigger = alarmCondition(rule, reading, open)
    if (trigger === false && open) {
      await tx.alarmEvent.updateMany({
        where: { alarmRuleId: rule.id, state: { not: 'CLEARED' } },
        data: { state: 'CLEARED', clearedAt: now },
      })
    }
    let pendingSince = null
    if (trigger && !open) {
      pendingSince = rule.pendingSince ?? now
      if (now - pendingSince >= rule.delaySeconds * 1000) {
        await tx.alarmEvent.create({
          data: {
            alarmRuleId: rule.id,
            message: rule.name,
            triggerValue: reading?.quality === 'GOOD' ? reading.engineeringValue : null,
            triggeredAt: now,
          },
        })
        pendingSince = null
      }
    }
    if (pendingSince !== rule.pendingSince) {
      await tx.alarmRule.update({ where: { id: rule.id }, data: { pendingSince } })
    }
  }
}

// Only the most recent scan in each five-minute interval is kept in the historian.
export async function scan(id, force = false) {
  return prisma.$transaction(
    async (tx) => {
      const [state] = await tx.$queryRaw`
      SELECT scenario, running, "scannedAt", "treatedLevel" FROM "Workspace"
      WHERE id = ${id} AND (type = 'SHARED_DEMO' OR "expiresAt" > (NOW() AT TIME ZONE 'UTC'))
      FOR UPDATE SKIP LOCKED`
      if (!state || (!force && (!state.running || Date.now() - state.scannedAt < 3500))) return false
      const now = new Date()
      const equipment = await tx.equipment.findMany({ where: assetScope(id) })
      const channels = await tx.iOChannel.findMany({
        where: channelScope(id),
        include: { controller: { select: { status: true } } },
      })
      state.equipment = new Map(equipment.map((e) => [e.id, e]))
      state.outputs = new Map()
      state.inputs = new Map()
      state.valve = 100
      for (const ch of channels) {
        if (ch.instrumentId) state.inputs.set(ch.instrumentId, ch)
        if (ch.signalType !== 'AO') continue
        const asset = state.equipment.get(ch.equipmentId)
        if (ch.outputValue != null) state.outputs.set(ch.equipmentId, ch.outputValue)
        if (asset?.tag === 'XV-101')
          state.valve = asset.status === 'RUNNING' ? (ch.outputValue ?? 100) : 0
      }
      const instruments = await tx.instrument.findMany({
        where: { ...sensorScope(id), isActive: true },
      })
      const flow = (tag) => {
        const sensor = instruments.find((s) => s.tag === tag)
        return sensor ? sample(sensor, state, now.getTime()).engineeringValue : 0
      }
      const seconds = state.running && state.scannedAt ? (now - state.scannedAt) / 1000 : 5
      state.treatedLevel = tankLevel(state.treatedLevel, flow('FT-101'), flow('FT-103'), seconds)
      const rows = instruments.map((s) => sample(s, state, now.getTime()))
      const start = new Date(Math.floor(now.getTime() / bucket) * bucket)
      await tx.measurement.deleteMany({
        where: {
          instrument: sensorScope(id),
          OR: [{ recordedAt: { gte: start } }, { recordedAt: { lt: new Date(now - 86400_000) } }],
        },
      })
      if (rows.length) await tx.measurement.createMany({ data: rows })
      await evaluateRules(tx, id, new Map(rows.map((m) => [m.instrumentId, m])), state.equipment, now)
      await tx.workspace.update({
        where: { id },
        data: { scannedAt: now, treatedLevel: state.treatedLevel },
      })
      return true
    },
    { timeout: 12000 },
  )
}
