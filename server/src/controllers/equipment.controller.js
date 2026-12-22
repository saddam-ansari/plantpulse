import {
  getAllEquipment,
  getEquipmentById as findEquipmentById,
  createEquipment as saveEquipment,
  updateEquipment as saveEquipmentUpdate,
  deleteEquipment as removeEquipment,
} from '../services/equipment.service.js'

import {
  equipmentQuerySchema,
  equipmentIdSchema,
  createEquipmentSchema,
  updateEquipmentSchema,
} from '../validators/equipment.validator.js'

export const getEquipment = async (req, res, next) => {
  try {
    // Validate incoming query parameters.
    const validation = equipmentQuerySchema.safeParse(req.query)

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: 'Invalid query parameters',
        errors: validation.error.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message,
        })),
      })
    }

    // Retrieve equipment using validated filters.
    const result = await getAllEquipment(validation.data)

    return res.status(200).json({
      success: true,
      message: 'Equipment retrieved successfully',
      ...result,
    })
  } catch (error) {
    next(error)
  }
}

export const getEquipmentDetails = async (req, res, next) => {
  try {
    // Validate the equipment ID.
    const validation = equipmentIdSchema.safeParse(req.params)

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: 'Invalid equipment ID',
        errors: validation.error.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message,
        })),
      })
    }

    // Find equipment by ID.
    const equipment = await findEquipmentById(validation.data.id)

    // Handle equipment not found.
    if (!equipment) {
      return res.status(404).json({
        success: false,
        message: 'Equipment not found',
      })
    }

    return res.status(200).json({
      success: true,
      message: 'Equipment details retrieved successfully',
      data: equipment,
    })
  } catch (error) {
    next(error)
  }
}

export const createEquipmentRecord = async (req, res, next) => {
  try {
    // Validate request body.
    const validation = createEquipmentSchema.safeParse(req.body)

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: 'Invalid equipment data',
        errors: validation.error.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message,
        })),
      })
    }

    // Save equipment through the service.
    const result = await saveEquipment(validation.data)

    if (result.error === 'AREA_NOT_FOUND') {
      return res.status(404).json({
        success: false,
        message: 'The specified area was not found',
      })
    }

    if (result.error === 'DUPLICATE_TAG') {
      return res.status(409).json({
        success: false,
        message: 'Equipment tag already exists in this area',
      })
    }

    return res.status(201).json({
      success: true,
      message: 'Equipment created successfully',
      data: result.data,
    })
  } catch (error) {
    // PostgreSQL unique constraint violation.
    if (error.code === 'P2002') {
      return res.status(409).json({
        success: false,
        message: 'Equipment tag already exists in this area',
      })
    }

    next(error)
  }
}

export const updateEquipmentRecord = async (req, res, next) => {
  try {
    // 1. Validate equipment ID.
    const idValidation = equipmentIdSchema.safeParse(req.params)

    if (!idValidation.success) {
      return res.status(400).json({
        success: false,
        message: 'Invalid equipment ID',
        errors: idValidation.error.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message,
        })),
      })
    }

    // 2. Validate request body.
    const bodyValidation = updateEquipmentSchema.safeParse(req.body)

    if (!bodyValidation.success) {
      return res.status(400).json({
        success: false,
        message: 'Invalid equipment data',
        errors: bodyValidation.error.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message,
        })),
      })
    }

    // 3. Update equipment.
    const result = await saveEquipmentUpdate(
      idValidation.data.id,
      bodyValidation.data,
    )

    // 4. Handle service errors.
    if (result.error === 'EQUIPMENT_NOT_FOUND') {
      return res.status(404).json({
        success: false,
        message: 'Equipment not found',
      })
    }

    if (result.error === 'AREA_NOT_FOUND') {
      return res.status(404).json({
        success: false,
        message: 'The specified area was not found',
      })
    }

    if (result.error === 'DUPLICATE_TAG') {
      return res.status(409).json({
        success: false,
        message: 'Equipment tag already exists in this area',
      })
    }

    return res.status(200).json({
      success: true,
      message: 'Equipment updated successfully',
      data: result.data,
    })
  } catch (error) {
    // Handle database-level unique constraint violations.
    if (error.code === 'P2002') {
      return res.status(409).json({
        success: false,
        message: 'Equipment tag already exists in this area',
      })
    }

    next(error)
  }
}

export const deleteEquipmentRecord = async (req, res, next) => {
  try {
    // 1. Validate equipment ID.
    const validation = equipmentIdSchema.safeParse(req.params)

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: 'Invalid equipment ID',
        errors: validation.error.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message,
        })),
      })
    }

    // 2. Delete equipment through the service.
    const result = await removeEquipment(validation.data.id)

    if (result.error === 'EQUIPMENT_NOT_FOUND') {
      return res.status(404).json({
        success: false,
        message: 'Equipment not found',
      })
    }

    if (result.error === 'EQUIPMENT_HAS_DEPENDENCIES') {
      return res.status(409).json({
        success: false,
        message: 'Equipment cannot be deleted because dependent records exist',
        dependencies: result.dependencies,
      })
    }

    return res.status(200).json({
      success: true,
      message: 'Equipment deleted successfully',
      data: {
        id: result.data.id,
        tag: result.data.tag,
        name: result.data.name,
      },
    })
  } catch (error) {
    next(error)
  }
}