import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import request from 'supertest'
import app from '../app.js'
import { SANDBOX_COOKIE_NAME } from '../config/workspace.js'
import * as equipment from '../services/equipment.service.js'
import * as workspaces from '../services/workspace.service.js'

vi.mock('../services/equipment.service.js', () => ({
  getAllEquipment: vi.fn(),
  getEquipmentById: vi.fn(),
  createEquipment: vi.fn(),
  updateEquipment: vi.fn(),
  deleteEquipment: vi.fn(),
}))
vi.mock('../services/workspace.service.js', () => ({
  getSharedDemoWorkspace: vi.fn(),
  getSandboxWorkspace: vi.fn(),
}))

const base = '/api/v1/equipment'
const origin = 'http://localhost:5173'
const cookie = SANDBOX_COOKIE_NAME + '=' + 'a'.repeat(64)
const demo = { id: 'demo', type: 'SHARED_DEMO' }
const sandbox = { id: 'sandbox-a', type: 'SANDBOX' }
const id = 'cmvy15su0000408d0mooxz6uh'
const input = { tag: 'P-101', name: 'Transfer Pump', type: 'PUMP', areaId: 'cmvy15stl000208d0p4l443fh' }
const pump = { ...input, id, status: 'STOPPED' }
const details = base + '/' + id

function owner(method, path) {
  return request(app)[method](path).set('Cookie', cookie).set('Origin', origin)
}

function failure(status, message) {
  return Object.assign(new Error(message), { name: 'EquipmentError', status })
}

beforeEach(() => {
  vi.resetAllMocks()
  vi.stubEnv('CLIENT_URL', origin)
  workspaces.getSharedDemoWorkspace.mockResolvedValue(demo)
  workspaces.getSandboxWorkspace.mockResolvedValue(sandbox)
})

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('Equipment API', () => {
  it('lists equipment with demo scope and pagination', async () => {
    const pagination = { currentPage: 1, pageSize: 10, totalRecords: 1, totalPages: 1 }
    equipment.getAllEquipment.mockResolvedValue({ data: [pump], pagination })
    const res = await request(app).get(base).expect(200)
    expect(res.body.data).toEqual([pump])
    expect(res.body.pagination).toEqual(pagination)
    expect(equipment.getAllEquipment).toHaveBeenCalledWith(demo, expect.objectContaining({ page: 1 }))
  })

  it('rejects an invalid page', async () => {
    await request(app)
      .get(base + '?page=abc')
      .expect(400)
    expect(equipment.getAllEquipment).not.toHaveBeenCalled()
  })

  it('returns details from the owner workspace', async () => {
    equipment.getEquipmentById.mockResolvedValue(pump)
    const res = await owner('get', details).expect(200)
    expect(res.body.data).toEqual(pump)
    expect(equipment.getEquipmentById).toHaveBeenCalledWith(sandbox, id)
  })

  it('returns 404 for a missing or inaccessible record', async () => {
    equipment.getEquipmentById.mockRejectedValue(failure(404, 'Equipment not found'))
    await owner('get', details).expect(404)
  })

  it('rejects an invalid ID', async () => {
    await request(app)
      .get(base + '/bad-id')
      .expect(400)
    expect(equipment.getEquipmentById).not.toHaveBeenCalled()
  })

  it('creates equipment in an authorized sandbox', async () => {
    equipment.createEquipment.mockResolvedValue(pump)
    const res = await owner('post', base).send(input).expect(201)
    expect(res.body.data).toEqual(pump)
    expect(equipment.createEquipment).toHaveBeenCalledWith(sandbox, input)
  })

  it('rejects incomplete equipment data', async () => {
    await owner('post', base).send({ tag: '' }).expect(400)
    expect(equipment.createEquipment).not.toHaveBeenCalled()
  })

  it('updates a single field', async () => {
    const change = { status: 'RUNNING' }
    equipment.updateEquipment.mockResolvedValue({ ...pump, ...change })
    const res = await owner('patch', details).send(change).expect(200)
    expect(res.body.data.status).toBe('RUNNING')
    expect(equipment.updateEquipment).toHaveBeenCalledWith(sandbox, id, change)
  })

  it('rejects an empty PATCH', async () => {
    await owner('patch', details).send({}).expect(400)
    expect(equipment.updateEquipment).not.toHaveBeenCalled()
  })

  it('deletes equipment in the verified workspace', async () => {
    equipment.deleteEquipment.mockResolvedValue({ id, name: pump.name, tag: pump.tag })
    const res = await owner('delete', details).expect(200)
    expect(res.body.data.id).toBe(id)
    expect(equipment.deleteEquipment).toHaveBeenCalledWith(sandbox, id)
  })

  it('returns 409 when dependencies block deletion', async () => {
    equipment.deleteEquipment.mockRejectedValue(failure(409, 'Equipment has linked records'))
    await owner('delete', details).expect(409)
  })

  it('blocks every guest write before the service runs', async () => {
    await request(app).post(base).send(input).expect(403)
    await request(app).patch(details).send({ status: 'FAULT' }).expect(403)
    await request(app).delete(details).expect(403)
    expect(equipment.createEquipment).not.toHaveBeenCalled()
    expect(equipment.updateEquipment).not.toHaveBeenCalled()
    expect(equipment.deleteEquipment).not.toHaveBeenCalled()
  })

  it('rejects an unknown session on reads and writes', async () => {
    workspaces.getSandboxWorkspace.mockResolvedValue(null)
    await owner('get', base).expect(401)
    await owner('delete', details).expect(401)
    expect(equipment.getAllEquipment).not.toHaveBeenCalled()
    expect(equipment.deleteEquipment).not.toHaveBeenCalled()
  })

  it('rejects an unapproved origin', async () => {
    await request(app)
      .delete(details)
      .set('Cookie', cookie)
      .set('Origin', 'https://outside.example')
      .expect(403)
    expect(equipment.deleteEquipment).not.toHaveBeenCalled()
  })

  it('rejects client workspace IDs and nested relation writes', async () => {
    await owner('get', base + '?workspaceId=other').expect(400)
    await owner('post', base)
      .send({ ...input, workspaceId: 'other' })
      .expect(400)
    await owner('patch', details)
      .send({ area: { connect: { id: input.areaId } } })
      .expect(400)
    expect(equipment.getAllEquipment).not.toHaveBeenCalled()
    expect(equipment.createEquipment).not.toHaveBeenCalled()
    expect(equipment.updateEquipment).not.toHaveBeenCalled()
  })

  it('passes validated filters with the verified sandbox ID', async () => {
    equipment.getAllEquipment.mockResolvedValue({ data: [], pagination: { totalRecords: 0 } })
    await owner('get', base)
      .set('X-Workspace-Id', 'other')
      .query({
        page: '2',
        limit: '5',
        sortBy: 'tag',
        status: 'RUNNING',
        type: 'PUMP',
        search: ' pump ',
      })
      .expect(200)
    expect(equipment.getAllEquipment).toHaveBeenCalledWith(
      sandbox,
      expect.objectContaining({
        page: 2,
        limit: 5,
        sortBy: 'tag',
        status: 'RUNNING',
        type: 'PUMP',
        search: 'pump',
      }),
    )
  })

  it('returns 409 for a duplicate area and tag', async () => {
    equipment.createEquipment.mockRejectedValue({ code: 'P2002' })
    await owner('post', base).send(input).expect(409)
  })
})
