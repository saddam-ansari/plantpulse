import { z } from 'zod'

const id = z.string().cuid()
const type = z.enum(['PUMP', 'MOTOR', 'TANK', 'VALVE', 'OTHER'])
const status = z.enum(['RUNNING', 'STOPPED', 'FAULT', 'MAINTENANCE'])

export const equipmentIdSchema = z.object({ id })

export const equipmentQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
    search: z.string().trim().max(100).optional(),
    type: type.optional(),
    status: status.optional(),
    areaId: id.optional(),
    sortBy: z.enum(['tag', 'name', 'type', 'status', 'createdAt', 'updatedAt']).default('createdAt'),
    sortOrder: z.enum(['asc', 'desc']).default('asc'),
  })
  .strict()
  .refine(({ page, limit }) => (page - 1) * limit <= 2_147_483_647, {
    path: ['page'],
    message: 'Pagination offset is too large',
  })

export const createEquipmentSchema = z
  .object({
    tag: z.string().trim().min(1).max(50),
    name: z.string().trim().min(1).max(100),
    type,
    areaId: id,
    status: status.optional(),
    description: z.string().trim().max(500).nullable().optional(),
  })
  .strict()

export const updateEquipmentSchema = createEquipmentSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, { message: 'Provide at least one field to update' })
