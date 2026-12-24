import { describe, it, expect } from 'vitest'
import { allowed } from '../middleware/workspace-access.js'

function may(role, method, path, body) {
  return allowed(role, { method, originalUrl: '/api/v1/' + path, body })
}

describe('Temporary sandbox roles', () => {
  it.each(['SUPERVISOR', 'INSTRUMENTATION', 'OPERATOR', 'MAINTENANCE', 'VISITOR'])(
    '%s cannot manage invitations or reset a sandbox',
    (role) => {
      expect(may(role, 'POST', 'team')).toBe(false)
      expect(may(role, 'POST', 'workspaces/sandbox/reset')).toBe(false)
    },
  )
  it('allows an operator to command but not reconfigure an output', () => {
    expect(may('OPERATOR', 'PATCH', 'io-channels/123', { outputValue: 20 })).toBe(true)
    expect(may('OPERATOR', 'PATCH', 'io-channels/123', { outputValue: 20, isEnabled: true })).toBe(
      false,
    )
    expect(may('OPERATOR', 'PATCH', 'alarm-rules/123')).toBe(false)
    expect(may('OPERATOR', 'PATCH', 'alarms/123/acknowledge')).toBe(true)
  })
  it('separates commissioning from operating equipment', () => {
    expect(may('INSTRUMENTATION', 'POST', 'instruments')).toBe(true)
    expect(may('INSTRUMENTATION', 'PATCH', 'io-channels/123', { outputValue: 1 })).toBe(false)
    expect(may('INSTRUMENTATION', 'PATCH', 'io-channels/123', { isEnabled: false })).toBe(true)
    expect(may('INSTRUMENTATION', 'PATCH', 'simulation')).toBe(false)
  })
  it('limits maintenance to orders and calibration', () => {
    expect(may('MAINTENANCE', 'POST', 'calibrations')).toBe(true)
    expect(may('MAINTENANCE', 'PATCH', 'maintenance/123')).toBe(true)
    expect(may('MAINTENANCE', 'DELETE', 'equipment/123')).toBe(false)
  })
  it('denies unknown roles and visitors all operational writes', () => {
    expect(may('VISITOR', 'PATCH', 'simulation')).toBe(false)
    expect(may('UNKNOWN', 'PATCH', 'equipment/123')).toBe(false)
  })
})
