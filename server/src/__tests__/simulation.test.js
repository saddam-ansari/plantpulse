import { describe, expect, it, vi } from 'vitest'
import { sample, alarmCondition, tankLevel } from '../services/simulation.js'

vi.mock('../config/prisma.js', () => ({ prisma: {} }))

const meter = {
  id: 'sensor',
  tag: 'FT-101',
  equipmentId: 'pump',
  type: 'FLOW',
  minRange: 0,
  maxRange: 200,
  unit: 'm3/h',
}
const plant = {
  inputs: new Map(),
  outputs: new Map(),
  valve: 100,
  scenario: 'NORMAL',
  equipment: new Map([['pump', { type: 'PUMP', status: 'RUNNING' }]]),
}
const reading = (value, quality = 'GOOD') => ({ engineeringValue: value, quality })
const high = { condition: 'HIGH', threshold: 8, deadband: 0.2 }

describe('virtual inputs', () => {
  it('scales engineering units to 4–20 mA', () => {
    const data = sample(meter, plant, 1000)
    expect(data.rawValue).toBeCloseTo(4 + (data.engineeringValue * 16) / 200, 2)
  })
  it('applies pump reference and valve fraction together', () => {
    const half = new Map([['pump', 50]])
    const reduced = sample(meter, { ...plant, valve: 50, outputs: half }, 1000)
    expect(reduced.engineeringValue).toBeCloseTo(sample(meter, plant, 1000).engineeringValue / 4, 2)
  })
  it('zero flow produces a live zero at 4 mA', () => {
    expect(sample(meter, { ...plant, valve: 0 }, 1000)).toMatchObject({
      rawValue: 4,
      engineeringValue: 0,
      quality: 'GOOD',
    })
  })
  it('marks lost controller signals as bad', () => {
    const inputs = new Map([[meter.id, { isEnabled: true, controller: { status: 'OFFLINE' } }]])
    expect(sample(meter, { ...plant, inputs }, 1000).quality).toBe('BAD')
  })
  it('can fail the turbidity transmitter independently', () => {
    const failure = { ...plant, scenario: 'SENSOR_FAILURE' }
    expect(sample({ ...meter, tag: 'AIT-102' }, failure, 0).quality).toBe('BAD')
    expect(sample(meter, failure, 0).quality).toBe('GOOD')
  })
})

describe('alarm state', () => {
  it('allows a high alarm at the threshold and retains it in the deadband', () => {
    expect(alarmCondition(high, reading(8), false)).toBe(true)
    expect(alarmCondition(high, reading(7.9), false)).toBe(false)
    expect(alarmCondition(high, reading(7.9), true)).toBe(true)
    expect(alarmCondition(high, reading(7.7), true)).toBe(false)
  })
  it('reverses the deadband direction for low alarms', () => {
    const low = { ...high, condition: 'LOW_LOW' }
    expect(alarmCondition(low, reading(8.1), true)).toBe(true)
    expect(alarmCondition(low, reading(8.3), true)).toBe(false)
  })
  it('holds a threshold alarm on bad data and triggers a quality rule', () => {
    expect(alarmCondition(high, reading(0, 'BAD'), true)).toBeNull()
    expect(alarmCondition({ condition: 'BAD_QUALITY' }, reading(0, 'BAD'), false)).toBe(true)
  })
})

it('balances inflow and outflow, bounding tank volume and sleep time', () => {
  expect(tankLevel(78, 125, 125, 5)).toBe(78)
  expect(tankLevel(78, 180, 0, 5)).toBeCloseTo(78.5)
  expect(tankLevel(78, 180, 0, 3600)).toBeCloseTo(79)
  expect(tankLevel(0, 0, 125, 5)).toBe(0)
  expect(tankLevel(100, 125, 0, 5)).toBe(100)
})
