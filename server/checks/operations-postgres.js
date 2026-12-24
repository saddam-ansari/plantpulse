// Exercise the full HTTP app with real migrations and a disposable copy of the sample plant.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import request from 'supertest'

const url = new URL(process.env.SANDBOX_TEST_URL)
assert.ok(['postgres:', 'postgresql:'].includes(url.protocol))
assert.ok(['localhost', '127.0.0.1'].includes(url.hostname))
assert.equal(url.pathname, '/plantpulse_sandbox_test')
assert.equal(url.search + url.hash, '')
process.env.DATABASE_URL = url.href
process.env.CLIENT_URL = 'http://localhost:5173'
process.env.NODE_ENV = 'test'
const { default: app } = await import('../src/app.js')
const { prisma: db } = await import('../src/config/prisma.js')
const ids = []
const handle = 'demo_' + randomUUID().slice(0, 8)
const password = randomUUID()
const origin = process.env.CLIENT_URL
const http =
  (cookie) =>
  async (method, path, body, status = 200) => {
    const req = request(app)
      [method]('/api/v1/' + path)
      .set('Origin', origin)
    if (cookie) req.set('Cookie', cookie)
    const res = await req.send(body)
    assert.equal(
      res.status,
      status,
      method + ' ' + path + ' ' + res.status + ' ' + (res.body.message || ''),
    )
    return res.body.data
  }
const read = http()
const post = async (path, body, status = 200) => {
  const res = await request(app)
    .post('/api/v1/' + path)
    .set('Origin', origin)
    .send(body)
    .expect(status)
  return [res.headers['set-cookie'][0].split(';')[0], res.body.data]
}
async function exercise() {
  const [database] = await db.$queryRaw`SELECT current_database() AS name`
  assert.equal(database.name, 'plantpulse_sandbox_test')
  assert.equal(await db.workspace.count(), 0, 'Use an empty test database')
  assert.equal(await db.account.count(), 0, 'Use an empty test database')
  const seed = () => execFileSync(process.execPath, ['prisma/seed.js'], { stdio: 'pipe' })
  seed()
  const shared = await read('get', 'overview')
  ids.push(shared.workspace.id)
  assert.equal(shared.channels.length, 34)
  assert.equal(await db.measurement.count(), 4320)
  const before = Date.now()
  seed()
  if (Math.floor(before / 300000) === Math.floor(Date.now() / 300000))
    assert.equal(await db.measurement.count(), 4320)
  await read('patch', 'simulation', { running: false }, 403)
  await read('post', 'maintenance', {}, 403)
  console.log('PASS  Shared demo, sample history and repeat seed')

  const [login, account] = await post('account/register', { handle, password })
  assert.deepEqual(account, { handle, favoriteTag: null })
  await http(login)('patch', 'account', { favoriteTag: 'LT-103' })
  await http(login)('post', 'account/logout')
  assert.equal(await http(login)('get', 'account'), null)
  const [second, user] = await post('account/login', { handle, password })
  assert.equal(user.favoriteTag, 'LT-103')
  await http(second)('patch', 'simulation', { running: false }, 403)
  await http(second)('delete', 'account')
  assert.equal(await http(second)('get', 'account'), null)
  console.log('PASS  Account preferences, logout, login and independent plant access')

  const base = 'workspaces/sandbox'
  const [cookie, workspace] = await post(base, {}, 201)
  ids.push(workspace.id)
  const owner = http(cookie)
  const data = await owner('get', 'overview')
  const meter = data.instruments.find((i) => i.tag === 'PT-102')
  const command = data.channels.find((c) => c.name.includes('P-101 Start'))
  const drive = data.channels.find((c) => c.signalType === 'AO' && c.name.includes('P-101'))
  const input = data.channels.find((c) => c.instrumentId === meter.id)
  await owner('get', 'instruments/' + shared.instruments[0].id, null, 404)
  await owner('patch', 'controllers/' + shared.controllers[0].id, { status: 'FAULT' }, 404)
  await owner('patch', 'io-channels/' + shared.channels[0].id, { isEnabled: false }, 404)
  await owner(
    'post',
    'calibrations',
    {
      instrumentId: shared.instruments[0].id,
      result: 'PASSED',
      performedBy: 'A',
      asFoundValue: 1,
      asLeftValue: 1,
    },
    404,
  )
  await owner('patch', 'io-channels/' + input.id, { outputValue: 10 }, 400)
  await owner('patch', 'io-channels/' + drive.id, { outputValue: 101 }, 400)
  await owner('patch', 'io-channels/' + drive.id, { outputValue: 50 })
  await owner('patch', 'simulation', { running: false, scenario: 'NORMAL' })
  const value = async (tag) =>
    (await owner('get', 'overview')).instruments.find((i) => i.tag === tag).measurements[0]
  assert.ok((await value('FT-101')).engineeringValue < 70)
  await owner('patch', 'simulation', { scenario: 'LOW_INTAKE' })
  assert.equal((await value('FT-101')).engineeringValue, 0)
  await owner('patch', 'io-channels/' + command.id, { outputValue: 1 }, 409)
  await owner('patch', 'simulation', { scenario: 'SENSOR_FAILURE' })
  assert.equal((await value('AIT-102')).quality, 'BAD')
  const event = (await owner('get', 'alarms')).events.find(
    (e) => e.state === 'ACTIVE' && e.message.includes('Turbidity'),
  )
  await owner('patch', 'alarms/' + event.id + '/acknowledge')
  await owner('patch', 'alarms/' + event.id + '/acknowledge', null, 409)
  await owner('patch', 'simulation', { scenario: 'HIGH_LEVEL' })
  assert.equal((await value('LT-103')).engineeringValue, 96)
  assert.equal((await owner('get', 'alarms')).events.find((e) => e.id === event.id).state, 'CLEARED')
  await owner('patch', 'simulation', { scenario: 'STALE_SIGNAL' })
  assert.equal((await value('TT-101')).quality, 'UNCERTAIN')
  await owner('post', 'simulation/step')
  await owner('get', 'instruments/' + meter.id + '/measurements?hours=25', null, 400)
  console.log('PASS  Scoped links, analog scaling, quality, pump interlock and alarm lifecycle')

  const pass = await owner('post', 'team', { role: 'OPERATOR' }, 201)
  const [visitor] = await post('team/join', { code: pass.code })
  const operator = http(visitor)
  await read('post', 'team/join', { code: pass.code }, 404)
  assert.equal((await operator('get', 'overview')).workspace.role, 'OPERATOR')
  await operator('patch', 'simulation', { scenario: 'NORMAL' })
  await operator('patch', 'io-channels/' + command.id, { outputValue: 1 })
  await operator('patch', 'io-channels/' + command.id, { isEnabled: false }, 403)
  await operator('post', 'team', { role: 'SUPERVISOR' }, 403)
  await operator('post', base + '/reset', {}, 403)
  await operator('post', 'equipment', {}, 403)
  await owner('delete', 'team/' + pass.id)
  await operator('get', 'overview', null, 401)
  console.log('PASS  Single-use team codes, role checks, owner-only operations and revocation')

  const site = await owner('post', 'plants', { name: 'Workshop' }, 201)
  const area = await owner('post', 'areas', { plantId: site.id, name: 'Lab' }, 201)
  const plc = await owner(
    'post',
    'controllers',
    { areaId: area.id, tag: 'PLC-X', name: 'Test PLC' },
    201,
  )
  const pump = await owner(
    'post',
    'equipment',
    { areaId: area.id, type: 'PUMP', tag: 'PU-8', name: 'Lab pump' },
    201,
  )
  const ch = await owner(
    'post',
    'io-channels',
    { controllerId: plc.id, signalType: 'DO', equipmentId: pump.id },
    201,
  )
  const sensor = await owner(
    'post',
    'instruments',
    {
      areaId: area.id,
      equipmentId: pump.id,
      tag: 'TT-8',
      name: 'Test',
      type: 'TEMPERATURE',
      unit: 'C',
      minRange: 0,
      maxRange: 100,
    },
    201,
  )
  await owner('patch', 'instruments/' + sensor.id, { maxRange: 150 })
  const wired = (await owner('get', 'io-channels')).find((c) => c.instrumentId === sensor.id)
  assert.equal(wired.engineeringMax, 150)
  await owner('post', 'io-channels/' + wired.id + '/assign', { controllerId: plc.id })
  await owner('delete', 'areas/' + area.id, null, 409)
  await owner('delete', 'instruments/' + sensor.id)
  await owner('delete', 'io-channels/' + ch.id)
  await owner('delete', 'equipment/' + pump.id)
  await owner('delete', 'areas/' + area.id)
  await owner('delete', 'plants/' + site.id)
  const order = await owner(
    'post',
    'maintenance',
    { equipmentId: drive.equipmentId, title: 'Inspect', type: 'INSPECTION', priority: 'LOW' },
    201,
  )
  await owner('patch', 'maintenance/' + order.id, { status: 'COMPLETED' })
  await owner('patch', 'maintenance/' + order.id, { status: 'IN_PROGRESS' }, 409)
  await owner(
    'post',
    'calibrations',
    { instrumentId: meter.id, result: 'PASSED', performedBy: 'A', asFoundValue: 1.1, asLeftValue: 1 },
    201,
  )
  assert.ok(
    (await owner('get', 'reports')).activity.some((entry) => entry.action === 'CALIBRATION_RECORDED'),
  )
  const reset = await owner('post', base + '/reset')
  ids.push(reset.id)
  await owner('get', 'overview', null, 401)
  console.log('PASS  Plant setup, I/O mapping, instruments, work orders, calibration, audit and reset')
}

try {
  await exercise()
} finally {
  await db.workspace.deleteMany({ where: { id: { in: ids } } })
  await db.account.deleteMany({ where: { handle } })
  await db.$disconnect()
}
