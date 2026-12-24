// Optional, isolated integration check. No production URLs and no seed command.
import assert from 'node:assert/strict'
import cookieParser from 'cookie-parser'
import express from 'express'
import request from 'supertest'
import { SHARED_DEMO_NAME } from '../src/config/workspace.js'

const name = 'plantpulse_sandbox_test'
const origin = 'http://localhost:5173'
assert.ok(process.env.SANDBOX_TEST_URL, 'Set SANDBOX_TEST_URL to an empty local test database')
const url = new URL(process.env.SANDBOX_TEST_URL)
assert.ok(['postgresql:', 'postgres:'].includes(url.protocol))
assert.ok(['localhost', '127.0.0.1'].includes(url.hostname))
assert.equal(url.pathname, '/' + name)
assert.equal(url.search + url.hash, '')
process.env.DATABASE_URL = url.href
process.env.NODE_ENV = 'test'
process.env.CLIENT_URL = origin

const { prisma: db } = await import('../src/config/prisma.js')
const { default: equipmentRoutes } = await import('../src/routes/equipment.routes.js')
const { default: sandboxRoutes } = await import('../src/routes/sandbox.routes.js')
const base = '/api/v1/equipment'
const app = express()
app.use(express.json())
app.use(cookieParser())
app.use(base, equipmentRoutes)
app.use('/api/v1/workspaces', sandboxRoutes)
app.use((err, req, res, next) => {
  console.error(err.message)
  res.status(500).json({ success: false })
})

const created = new Set()
const pump = { tag: 'P-101', name: 'Transfer Pump', type: 'PUMP' }

async function openSandbox() {
  const result = await request(app).post('/api/v1/workspaces/sandbox').set('Origin', origin).expect(201)
  const id = result.body.data.id
  created.add(id)
  const cookie = result.headers['set-cookie'][0].split(';')[0]
  const call = (method, suffix = '') =>
    request(app)
      [method](base + suffix)
      .set('Cookie', cookie)
      .set('Origin', origin)
  const list = await call('get').expect(200)
  assert.equal(list.body.pagination.totalRecords, 1)
  assert.equal(list.body.data.length, 1)
  const row = list.body.data[0]
  assert.equal(row.tag, pump.tag)
  assert.equal((await db.plant.findUniqueOrThrow({ where: { id: row.area.plant.id } })).workspaceId, id)
  return { id, call, cookie, row }
}

async function exercise() {
  const [database] = await db.$queryRaw`SELECT current_database() AS name`
  assert.equal(database.name, name)
  assert.equal(await db.workspace.count(), 0, 'Use an empty, migrated local test database')
  const demo = await db.workspace.create({ data: { type: 'SHARED_DEMO', name: SHARED_DEMO_NAME } })
  created.add(demo.id)
  const plant = await db.plant.create({ data: { name: 'Water Treatment Plant', workspaceId: demo.id } })
  const area = await db.area.create({ data: { name: 'Intake', plantId: plant.id } })
  const source = await db.equipment.create({ data: { ...pump, areaId: area.id } })
  const a = await openSandbox()
  const b = await openSandbox()
  assert.equal(new Set([source.id, a.row.id, b.row.id]).size, 3)
  const guest = await request(app).get(base).expect(200)
  assert.deepEqual(
    guest.body.data.map((item) => item.id),
    [source.id],
  )
  assert.equal(guest.body.pagination.totalRecords, 1)
  await request(app)
    .get(base + '/' + a.row.id)
    .expect(404)
  for (const method of ['post', 'patch', 'delete']) {
    const path = method === 'post' ? base : base + '/' + source.id
    await request(app)[method](path).set('Origin', origin).expect(403)
  }
  console.log('PASS  Guest sees only the demo. All three guest writes are blocked.')

  for (const foreign of [source, b.row]) {
    await a.call('get', '/' + foreign.id).expect(404)
    await a
      .call('patch', '/' + foreign.id)
      .send({ status: 'FAULT' })
      .expect(404)
    await a.call('delete', '/' + foreign.id).expect(404)
    await a
      .call('post')
      .send({ ...pump, tag: 'P-900', areaId: foreign.areaId })
      .expect(404)
    await a
      .call('patch', '/' + a.row.id)
      .send({ areaId: foreign.areaId })
      .expect(404)
    const filtered = await a.call('get').query({ areaId: foreign.areaId }).expect(200)
    assert.equal(filtered.body.pagination.totalRecords, 0)
    assert.deepEqual(filtered.body.data, [])
  }
  await a
    .call('patch', '/' + a.row.id)
    .send({ workspaceId: b.id, name: 'Wrong' })
    .expect(400)
  await a.call('get').query({ workspaceId: b.id }).expect(400)
  const newPlant = await db.plant.create({ data: { name: 'Second', workspaceId: a.id } })
  const other = await db.area.create({ data: { plantId: newPlant.id, name: 'Other' } })
  await a
    .call('patch', '/' + a.row.id)
    .send({ areaId: other.id })
    .expect(409)
  console.log('PASS  Other workspaces return 404. Cross-workspace area targets and forged scope fail.')

  const own = await a
    .call('patch', '/' + a.row.id)
    .send({ status: 'FAULT' })
    .expect(200)
  assert.equal(own.body.data.status, 'FAULT')
  assert.equal(own.body.data.areaId, a.row.areaId)
  assert.equal((await b.call('get', '/' + b.row.id).expect(200)).body.data.status, 'STOPPED')
  assert.equal(
    (
      await request(app)
        .get(base + '/' + source.id)
        .expect(200)
    ).body.data.status,
    'STOPPED',
  )
  const input = { ...pump, tag: 'P-102', areaId: a.row.areaId }
  const added = (await a.call('post').send(input).expect(201)).body.data
  await a.call('post').send(input).expect(409)
  await a
    .call('patch', '/' + added.id)
    .send({ tag: pump.tag })
    .expect(409)
  const page = await a
    .call('get')
    .query({
      page: 2,
      limit: 1,
      search: 'tRaNsFeR',
      type: 'PUMP',
      sortBy: 'tag',
      sortOrder: 'asc',
    })
    .expect(200)
  assert.equal(page.body.data[0].id, added.id)
  assert.equal(page.body.pagination.totalRecords, 2)
  assert.equal(page.body.pagination.totalPages, 2)
  const faulted = await b.call('get').query({ status: 'FAULT' }).expect(200)
  assert.equal(faulted.body.pagination.totalRecords, 0)
  const target = await db.area.create({ data: { plantId: a.row.area.plant.id, name: 'Outlet' } })
  const moved = await a
    .call('patch', '/' + added.id)
    .send({ areaId: target.id })
    .expect(200)
  assert.equal(moved.body.data.areaId, target.id)
  await a.call('delete', '/' + added.id).expect(200)
  await a.call('get', '/' + added.id).expect(404)
  console.log(
    'PASS  Own CRUD, duplicate tags, same-plant moves, search, pagination and filtered totals.',
  )

  const meter = await db.instrument.create({
    data: {
      tag: 'PT-101',
      name: 'Pressure',
      type: 'PRESSURE',
      signalType: 'AI',
      areaId: a.row.areaId,
      equipmentId: a.row.id,
    },
  })
  const rule = await db.alarmRule.create({
    data: { name: 'High', condition: 'HIGH', equipmentId: a.row.id, instrumentId: meter.id },
  })
  await db.alarmEvent.createMany({
    data: Array.from({ length: 7 }, (_, index) => ({
      alarmRuleId: rule.id,
      message: 'Reading ' + index,
      triggeredAt: new Date(1000 * index),
    })),
  })
  // Simulate inconsistent historical links. The response must not expose sandbox B data.
  const wrong = await db.instrument.create({
    data: {
      tag: 'PT-B',
      name: 'B only',
      type: 'PRESSURE',
      signalType: 'AI',
      areaId: b.row.areaId,
      equipmentId: a.row.id,
    },
  })
  await db.alarmRule.create({
    data: { name: 'B only', condition: 'LOW', instrumentId: wrong.id, equipmentId: a.row.id },
  })
  const plcB = await db.iOController.create({
    data: { tag: 'PLC-B', name: 'B only', areaId: b.row.areaId },
  })
  await db.iOChannel.create({
    data: {
      tag: 'DI-1',
      signalType: 'DI',
      name: 'B only',
      controllerId: plcB.id,
      channelNumber: 1,
      equipmentId: a.row.id,
    },
  })
  const details = await a.call('get', '/' + a.row.id).expect(200)
  const row = details.body.data
  assert.equal(details.text.includes('B only'), false)
  assert.equal(row._count.instruments, 1)
  assert.equal(row._count.ioChannels, 0)
  assert.equal(row._count.alarmRules, 1)
  assert.deepEqual(
    row.instruments.map((item) => item.id),
    [meter.id],
  )
  assert.equal(row.alarmRules[0].events.length, 5)
  assert.equal(row.alarmRules[0].events[0].message, 'Reading 6')
  assert.deepEqual((await a.call('get').expect(200)).body.data[0]._count, row._count)
  await a.call('delete', '/' + a.row.id).expect(409)
  assert.equal(await db.alarmEvent.count({ where: { alarmRuleId: rule.id } }), 7)
  console.log('PASS  Guarded nested records and counts, latest five events and dependency protection.')

  await db.workspace.update({ where: { id: a.id }, data: { expiresAt: new Date(0) } })
  await a.call('get').expect(401)
  await a.call('delete', '/' + a.row.id).expect(401)
  await b.call('get').expect(200)
  console.log('PASS  An expired session cannot read or write. The other session still works.')
}

try {
  await exercise()
} finally {
  try {
    if (created.size) await db.workspace.deleteMany({ where: { id: { in: [...created] } } })
  } finally {
    await db.$disconnect()
  }
}
