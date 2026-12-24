import { ZodError } from 'zod'
import {
  equipmentQuerySchema,
  equipmentIdSchema,
  createEquipmentSchema,
  updateEquipmentSchema,
} from '../validators/equipment.validator.js'
import {
  getAllEquipment,
  getEquipmentById,
  createEquipment,
  updateEquipment,
  deleteEquipment,
} from '../services/equipment.service.js'

// The same response rules apply to every equipment route.
function endpoint(handler) {
  return async (req, res, next) => {
    try {
      await handler(req, res)
    } catch (error) {
      if (error instanceof ZodError) {
        const errors = error.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message,
        }))
        return res.status(400).json({ success: false, message: 'Invalid request', errors })
      }
      if (error.code === 'P2002') {
        return res.status(409).json({ success: false, message: 'Tag already exists in this area' })
      }
      if (error.code === 'P2025') {
        return res.status(404).json({ success: false, message: 'Equipment not found' })
      }
      if (error.code === 'P2034') {
        return res.status(409).json({ success: false, message: 'Concurrent update. Please retry.' })
      }
      if (error.name === 'EquipmentError') {
        return res.status(error.status).json({ success: false, message: error.message })
      }
      return next(error)
    }
  }
}

export const getEquipment = endpoint(async (req, res) => {
  const query = equipmentQuerySchema.parse(req.query)
  const { data, pagination } = await getAllEquipment(req.workspace, query)
  res.json({ success: true, message: 'Equipment retrieved successfully', data, pagination })
})

export const getEquipmentDetails = endpoint(async (req, res) => {
  const { id } = equipmentIdSchema.parse(req.params)
  const data = await getEquipmentById(req.workspace, id)
  res.json({ success: true, message: 'Equipment details retrieved successfully', data })
})

export const createEquipmentRecord = endpoint(async (req, res) => {
  const input = createEquipmentSchema.parse(req.body)
  const data = await createEquipment(req.workspace, input)
  res.status(201).json({ success: true, message: 'Equipment created successfully', data })
})

export const updateEquipmentRecord = endpoint(async (req, res) => {
  const { id } = equipmentIdSchema.parse(req.params)
  const input = updateEquipmentSchema.parse(req.body)
  const data = await updateEquipment(req.workspace, id, input)
  res.json({ success: true, message: 'Equipment updated successfully', data })
})

export const deleteEquipmentRecord = endpoint(async (req, res) => {
  const { id } = equipmentIdSchema.parse(req.params)
  const data = await deleteEquipment(req.workspace, id)
  res.json({ success: true, message: 'Equipment deleted successfully', data })
})
