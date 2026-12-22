import { beforeEach, describe, expect, it, vi } from 'vitest'
import request from 'supertest'

// Create mock functions before importing the application.
const mocks = vi.hoisted(() => ({
    getAllEquipment: vi.fn(),
    getEquipmentById: vi.fn(),
    createEquipment: vi.fn(),
    updateEquipment: vi.fn(),
    deleteEquipment: vi.fn(),
}))

// Replace the real service layer with mocked functions.
vi.mock('../services/equipment.service.js', () => ({
    getAllEquipment: mocks.getAllEquipment,
    getEquipmentById: mocks.getEquipmentById,
    createEquipment: mocks.createEquipment,
    updateEquipment: mocks.updateEquipment,
    deleteEquipment: mocks.deleteEquipment,
}))

import app from '../app.js'

// Valid CUID copied from our earlier database inspection.
// The service is mocked, so no database lookup will occur.
const validId = 'cmvy15st8000108d0yh7jg9ck'

const sampleEquipment = {
    id: validId,
    tag: 'P-TEST-101',
    name: 'Test Transfer Pump',
    type: 'PUMP',
    status: 'STOPPED',
}

describe('Equipment API', () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    // GET ALL EQUIPMENT
    describe('GET /api/v1/equipment', () => {
        it('should return all equipment successfully', async () => {
            mocks.getAllEquipment.mockResolvedValue({
                data: [sampleEquipment],
                pagination: {
                    currentPage: 1,
                    pageSize: 10,
                    totalRecords: 1,
                    totalPages: 1,
                },
            })

            const response = await request(app)
                .get('/api/v1/equipment')

            expect(response.status).toBe(200)
            expect(response.body.success).toBe(true)
            expect(response.body.data).toHaveLength(1)
            expect(response.body.data[0].tag).toBe('P-TEST-101')
        })

        it('should reject an invalid page parameter', async () => {
            const response = await request(app)
                .get('/api/v1/equipment?page=abc')

            expect(response.status).toBe(400)
            expect(response.body.success).toBe(false)
            expect(mocks.getAllEquipment).not.toHaveBeenCalled()
        })
    })

    // GET EQUIPMENT BY ID
    describe('GET /api/v1/equipment/:id', () => {
        it('should return equipment details successfully', async () => {
            mocks.getEquipmentById.mockResolvedValue(sampleEquipment)

            const response = await request(app)
                .get(`/api/v1/equipment/${validId}`)

            expect(response.status).toBe(200)
            expect(response.body.success).toBe(true)
            expect(response.body.data.id).toBe(validId)
        })

        it('should return 404 when equipment does not exist', async () => {
            mocks.getEquipmentById.mockResolvedValue(null)

            const response = await request(app)
                .get(`/api/v1/equipment/${validId}`)

            expect(response.status).toBe(404)
            expect(response.body.success).toBe(false)
        })

        it('should reject an invalid equipment ID', async () => {
            const response = await request(app)
                .get('/api/v1/equipment/12345')

            expect(response.status).toBe(400)
            expect(mocks.getEquipmentById).not.toHaveBeenCalled()
        })
    })

    // CREATE EQUIPMENT
    describe('POST /api/v1/equipment', () => {
        it('should create equipment successfully', async () => {
            mocks.createEquipment.mockResolvedValue({
                data: sampleEquipment,
            })

            const response = await request(app)
                .post('/api/v1/equipment')
                .send({
                    tag: 'P-TEST-101',
                    name: 'Test Transfer Pump',
                    type: 'PUMP',
                    areaId: validId,
                })

            expect(response.status).toBe(201)
            expect(response.body.success).toBe(true)
            expect(response.body.data.tag).toBe('P-TEST-101')
        })

        it('should reject invalid equipment data', async () => {
            const response = await request(app)
                .post('/api/v1/equipment')
                .send({
                    name: 'Test Pump',
                    type: 'COMPRESSOR',
                    areaId: validId,
                })

            expect(response.status).toBe(400)
            expect(mocks.createEquipment).not.toHaveBeenCalled()
        })
    })

    // UPDATE EQUIPMENT
    describe('PATCH /api/v1/equipment/:id', () => {
        it('should update equipment successfully', async () => {
            mocks.updateEquipment.mockResolvedValue({
                data: {
                    ...sampleEquipment,
                    status: 'RUNNING',
                },
            })

            const response = await request(app)
                .patch(`/api/v1/equipment/${validId}`)
                .send({
                    status: 'RUNNING',
                })

            expect(response.status).toBe(200)
            expect(response.body.success).toBe(true)
            expect(response.body.data.status).toBe('RUNNING')
        })

        it('should reject an empty update body', async () => {
            const response = await request(app)
                .patch(`/api/v1/equipment/${validId}`)
                .send({})

            expect(response.status).toBe(400)
            expect(mocks.updateEquipment).not.toHaveBeenCalled()
        })
    })

    // DELETE EQUIPMENT
    describe('DELETE /api/v1/equipment/:id', () => {
        it('should delete equipment successfully', async () => {
            mocks.deleteEquipment.mockResolvedValue({
                data: sampleEquipment,
            })

            const response = await request(app)
                .delete(`/api/v1/equipment/${validId}`)

            expect(response.status).toBe(200)
            expect(response.body.success).toBe(true)
            expect(response.body.data.id).toBe(validId)
        })

        it('should prevent deletion when dependencies exist', async () => {
            mocks.deleteEquipment.mockResolvedValue({
                error: 'EQUIPMENT_HAS_DEPENDENCIES',
                dependencies: {
                    instruments: 1,
                    ioChannels: 2,
                    alarmRules: 1,
                    maintenanceOrders: 0,
                },
            })

            const response = await request(app)
                .delete(`/api/v1/equipment/${validId}`)

            expect(response.status).toBe(409)
            expect(response.body.success).toBe(false)
            expect(response.body.dependencies.ioChannels).toBe(2)
        })
    })
})