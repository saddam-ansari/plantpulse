// Optional local check. Use an empty, migrated plantpulse_sandbox_test database.
import assert from 'node:assert/strict'
import express from 'express'
import cookieParser from 'cookie-parser'
import request from 'supertest'
import { hashSandboxToken } from '../src/utils/session-token.js'
import { SHARED_DEMO_NAME, SANDBOX_COOKIE_NAME } from '../src/config/workspace.js'

const url = new URL(process.env.SANDBOX_TEST_URL)
const dbName = 'plantpulse_sandbox_test'
assert.ok(['localhost', '127.0.0.1'].includes(url.hostname))
assert.equal(url.pathname, '/' + dbName)
assert.equal(url.search, '')
assert.ok(['postgresql:', 'postgres:'].includes(url.protocol))
process.env.DATABASE_URL = url.href
process.env.CLIENT_URL = 'http://localhost:5173'
process.env.NODE_ENV = 'test'

// Resolve the Prisma configuration only after selecting the test database.
const { prisma: db } = await import('../src/config/prisma.js')
const { default: sandboxRoutes } = await import('../src/routes/sandbox.routes.js')
const { default: workspaceRoutes } = await import('../src/routes/workspace.routes.js')
const app = express()
app.use(cookieParser())
app.use('/api/v1/workspaces', workspaceRoutes)
app.use('/api/v1/workspaces', sandboxRoutes)
let serviceError
app.use((error, req, res, next) => {
    serviceError = error
    res.status(500).json({ success: false })
})

const createdIds = new Set()
const base = '/api/v1/workspaces'
const start = () => request(app).post(base + '/sandbox').set('Origin', process.env.CLIENT_URL)

async function makeFixture() {
    const demo = await db.workspace.create({ data: { type: 'SHARED_DEMO', name: SHARED_DEMO_NAME } })
    createdIds.add(demo.id)
    const plant = await db.plant.create({ data: { workspaceId: demo.id, name: 'Water Treatment Plant' } })
    const intake = await db.area.create({ data: { plantId: plant.id, name: 'Intake' } })
    const storage = await db.area.create({ data: { plantId: plant.id, name: 'Storage' } })
    const pump = { name: 'Pump', tag: 'P-101', type: 'PUMP' }
    const equipment = await db.equipment.create({ data: { ...pump, areaId: intake.id } })
    await db.equipment.create({ data: { ...pump, areaId: storage.id } })
    const meter = await db.instrument.create({
        data: { tag: 'PT-101', type: 'PRESSURE', name: 'Pressure', signalType: 'AI',
            areaId: intake.id, equipmentId: equipment.id },
    })
    const plc = await db.iOController.create({
        data: { tag: 'PLC-101', name: 'Intake PLC', areaId: intake.id },
    })
    const channel = await db.iOChannel.create({
        data: { tag: 'AI-001', name: 'Pressure', signalType: 'AI', channelNumber: 1,
            controllerId: plc.id, equipmentId: equipment.id, instrumentId: meter.id },
    })
    await db.iOChannel.create({
        data: { tag: 'DO-002', name: 'Pump command', signalType: 'DO', channelNumber: 2,
            controllerId: plc.id, equipmentId: equipment.id },
    })
    await db.measurement.create({
        data: { instrumentId: meter.id, rawValue: 12, engineeringValue: 5, recordedAt: new Date() },
    })
    await db.calibrationRecord.create({
        data: { instrumentId: meter.id, calibratedAt: new Date(), result: 'PASSED', performedBy: 'Test' },
    })
    const rule = await db.alarmRule.create({
        data: { instrumentId: meter.id, equipmentId: equipment.id, name: 'High', condition: 'HIGH' },
    })
    await db.alarmEvent.create({ data: { alarmRuleId: rule.id, message: 'High pressure' } })
    await db.maintenanceWorkOrder.create({
        data: { workOrderNo: 'WO-101', title: 'Inspect pump', equipmentId: equipment.id },
    })
    await db.auditLog.create({
        data: { workspaceId: demo.id, action: 'DEMO_SEEDED', entityType: 'Workspace' },
    })
    return { demo, channel, equipment }
}

async function openSandbox() {
    const response = await start()
    if (serviceError) throw serviceError
    assert.equal(response.status, 201)
    const id = response.body.data.id
    createdIds.add(id)
    const cookie = response.headers['set-cookie'][0].split(';')[0]
    const token = cookie.split('=')[1]
    assert.equal(cookie, SANDBOX_COOKIE_NAME + '=' + token)
    const session = await db.sandboxSession.findUniqueOrThrow({ where: { workspaceId: id } })
    assert.equal(session.tokenHash, hashSandboxToken(token))
    assert.ok(!response.text.includes(token) && !response.text.includes(session.tokenHash))
    const current = await request(app).get(base + '/current').set('Cookie', cookie).expect(200)
    assert.equal(current.body.data.id, id)
    const again = await start().set('Cookie', cookie).expect(200)
    assert.equal(again.body.data.id, id)
    return { id, cookie }
}

async function checkCopy(id) {
    const equipment = await db.equipment.findMany({
        where: { area: { plant: { workspaceId: id }} },
        include: { area: true, maintenanceOrders: true, instruments: {
            include: { measurements: true, calibrations: true, alarmRules: { include: { events: true } } },
        } },
    })
    assert.equal(equipment.length, 2)
    const pump = equipment.find(row => row.area.name === 'Intake')
    const meter = pump.instruments[0]
    assert.equal(meter.areaId, pump.areaId)
    assert.equal(meter.measurements[0].engineeringValue, 5)
    assert.equal(meter.calibrations[0].result, 'PASSED')
    assert.equal(meter.alarmRules.length, 1)
    assert.equal(meter.alarmRules[0].equipmentId, pump.id)
    assert.equal(meter.alarmRules[0].events[0].message, 'High pressure')
    assert.equal(pump.maintenanceOrders[0].workOrderNo, 'SB-' + id + '-WO-101')
    const channels = await db.iOChannel.findMany({
        where: { controller: { areaId: pump.areaId } }, orderBy: { channelNumber: 'asc' },
    })
    assert.equal(channels.length, 2)
    assert.equal(channels[0].instrumentId, meter.id)
    assert.equal(channels[1].instrumentId, null)
    assert.ok(channels.every(c => c.equipmentId === pump.id && c.isSimulated))
    const logs = await db.auditLog.findMany({ where: { workspaceId: id } })
    assert.deepEqual(logs.map(log => log.action), ['SANDBOX_CREATED'])
    return pump.id
}

try {
    const [database] = await db.$queryRaw`SELECT current_database() AS name`
    assert.equal(database.name, dbName)
    assert.equal(await db.workspace.count(), 0, 'Use an empty test database')
    await start().expect(503)
    const source = await makeFixture()
    const a = await openSandbox()
    const b = await openSandbox()
    assert.notEqual(a.id, b.id)
    const pumpA = await checkCopy(a.id)
    const pumpB = await checkCopy(b.id)
    assert.equal(new Set([pumpA, pumpB, source.equipment.id]).size, 3)
    assert.equal(await db.workspace.count(), 3)
    await db.equipment.update({ where: { id: pumpA }, data: { status: 'FAULT' } })
    for (const id of [pumpB, source.equipment.id]) {
        assert.equal((await db.equipment.findUniqueOrThrow({ where: { id } })).status, 'STOPPED')
    }
    console.log('PASS  Separate copies, cookie lookup, repeat POST, linked records and unique work orders')

    await db.workspace.update({ where: { id: a.id }, data: { expiresAt: new Date(0) } })
    await start().set('Cookie', a.cookie).expect(401)
    assert.equal(await db.workspace.count(), 3)
    console.log('PASS  Expired session rejected')

    // An inconsistent input must roll back even after earlier inserts have succeeded.
    await db.iOChannel.update({ where: { id: source.channel.id }, data: { equipmentId: pumpB } })
    const failed = await start().expect(500)
    assert.match(serviceError.message, /Invalid link/)
    assert.equal(failed.headers['set-cookie'], undefined)
    assert.equal(await db.workspace.count(), 3)
    assert.equal(await db.sandboxSession.count(), 2)
    assert.equal(await db.equipment.count(), 6)
    console.log('PASS  Invalid foreign link rolled back without issuing a cookie')
} finally {
    try {
        // Only test fixture IDs and successful sandbox IDs created in this run.
        if (createdIds.size) await db.workspace.deleteMany({ where: { id: { in: [...createdIds] } } })
    } finally {
        await db.$disconnect()
    }
}
