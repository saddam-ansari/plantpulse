import { z } from 'zod'

export const equipmentQuerySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),

    limit: z.coerce.number().int().min(1).max(100).default(10),

    search: z.string().trim().max(100).optional(),

    areaId: z.string().optional(),

    type: z.enum([
        'PUMP',
        'MOTOR',
        'TANK',
        'VALVE',
        'OTHER',
    ]).optional(),

    status: z.enum([
        'RUNNING',
        'STOPPED',
        'FAULT',
        'MAINTENANCE',
    ]).optional(),

    sortBy: z.enum([
        'tag',
        'name',
        'type',
        'status',
        'createdAt',
        'updatedAt',
    ]).default('createdAt'),

    sortOrder: z.enum([
        'asc',
        'desc',
    ]).default('asc'),
})

export const equipmentIdSchema = z.object({
  id: z.string().cuid(),
})

export const createEquipmentSchema = z.object({
  tag: z.string().trim().min(1).max(50),

  name: z.string().trim().min(1).max(100),

  type: z.enum([
    'PUMP',
    'MOTOR',
    'TANK',
    'VALVE',
    'OTHER',
  ]),

  status: z.enum([
    'RUNNING',
    'STOPPED',
    'FAULT',
    'MAINTENANCE',
  ]).optional(),

  description: z.string().trim().max(500).optional(),

  areaId: z.string().cuid(),
})

export const updateEquipmentSchema = z.object({
  tag: z.string().trim().min(1).max(50).optional(),

  name: z.string().trim().min(1).max(100).optional(),

  type: z.enum([
    'PUMP',
    'MOTOR',
    'TANK',
    'VALVE',
    'OTHER',
  ]).optional(),

  status: z.enum([
    'RUNNING',
    'STOPPED',
    'FAULT',
    'MAINTENANCE',
  ]).optional(),

  description: z.string().trim().max(500).nullable().optional(),

  areaId: z.string().cuid().optional(),
}).refine(
  (data) => Object.keys(data).length > 0,
  {
    message: 'At least one field must be provided for an update',
  },
)