import { prisma } from '../config/prisma.js'

export const getAllEquipment = async (filters) => {
  const {
    page,
    limit,
    search,
    areaId,
    type,
    status,
    sortBy,
    sortOrder,
  } = filters

  const skip = (page - 1) * limit

  // Build database filters dynamically.
  const where = {
    ...(areaId && { areaId }),

    ...(type && { type }),

    ...(status && { status }),

    ...(search && {
      OR: [
        {
          tag: {
            contains: search,
            mode: 'insensitive',
          },
        },
        {
          name: {
            contains: search,
            mode: 'insensitive',
          },
        },
      ],
    }),
  }

  // Retrieve equipment and total matching records.
  const [equipment, totalRecords] = await Promise.all([
    prisma.equipment.findMany({
      where,
      skip,
      take: limit,

      orderBy: {
        [sortBy]: sortOrder,
      },

      include: {
        area: {
          select: {
            id: true,
            name: true,
            plant: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },

        _count: {
          select: {
            instruments: true,
            ioChannels: true,
            alarmRules: true,
            maintenanceOrders: true,
          },
        },
      },
    }),

    prisma.equipment.count({
      where,
    }),
  ])

  return {
    data: equipment,
    pagination: {
      currentPage: page,
      pageSize: limit,
      totalRecords,
      totalPages: Math.ceil(totalRecords / limit),
    },
  }
}

export const getEquipmentById = async (id) => {
  const equipment = await prisma.equipment.findUnique({
    where: {
      id,
    },

    include: {
      area: {
        select: {
          id: true,
          name: true,
          plant: {
            select: {
              id: true,
              name: true,
              workspace: {
                select: {
                  id: true,
                  name: true,
                  type: true,
                },
              },
            },
          },
        },
      },

      instruments: true,

      ioChannels: true,

      alarmRules: {
        include: {
          events: {
            orderBy: {
              triggeredAt: 'desc',
            },
            take: 5,
          },
        },
      },

      maintenanceOrders: {
        orderBy: {
          createdAt: 'desc',
        },
      },

      _count: {
        select: {
          instruments: true,
          ioChannels: true,
          alarmRules: true,
          maintenanceOrders: true,
        },
      },
    },
  })

  return equipment
}

export const createEquipment = async (equipmentData) => {
  const {
    tag,
    name,
    type,
    status,
    description,
    areaId,
  } = equipmentData

  // Check whether the area exists.
  const area = await prisma.area.findUnique({
    where: {
      id: areaId,
    },
  })

  if (!area) {
    return {
      error: 'AREA_NOT_FOUND',
    }
  }

  // Check whether the equipment tag already exists in this area.
  const existingEquipment = await prisma.equipment.findUnique({
    where: {
      areaId_tag: {
        areaId,
        tag,
      },
    },
  })

  if (existingEquipment) {
    return {
      error: 'DUPLICATE_TAG',
    }
  }

  // Create the equipment.
  const equipment = await prisma.equipment.create({
    data: {
      tag,
      name,
      type,
      status,
      description,
      areaId,
    },

    include: {
      area: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  })

  return {
    data: equipment,
  }
}

export const updateEquipment = async (id, equipmentData) => {
  // 1. Check whether equipment exists.
  const existingEquipment = await prisma.equipment.findUnique({
    where: { id },
  })

  if (!existingEquipment) {
    return {
      error: 'EQUIPMENT_NOT_FOUND',
    }
  }

  // 2. Check the new area if areaId is supplied.
  if (equipmentData.areaId) {
    const area = await prisma.area.findUnique({
      where: {
        id: equipmentData.areaId,
      },
    })

    if (!area) {
      return {
        error: 'AREA_NOT_FOUND',
      }
    }
  }

  // 3. Check for a duplicate tag in the target area.
  if (equipmentData.tag !== undefined || equipmentData.areaId !== undefined) {
    const targetAreaId = equipmentData.areaId ?? existingEquipment.areaId
    const targetTag = equipmentData.tag ?? existingEquipment.tag

    const duplicateEquipment = await prisma.equipment.findFirst({
      where: {
        areaId: targetAreaId,
        tag: targetTag,
        NOT: {
          id,
        },
      },
    })

    if (duplicateEquipment) {
      return {
        error: 'DUPLICATE_TAG',
      }
    }
  }

  // 4. Update only the fields supplied by the client.
  const updatedEquipment = await prisma.equipment.update({
    where: { id },

    data: equipmentData,

    include: {
      area: {
        select: {
          id: true,
          name: true,
          plant: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      },

      _count: {
        select: {
          instruments: true,
          ioChannels: true,
          alarmRules: true,
          maintenanceOrders: true,
        },
      },
    },
  })

  return {
    data: updatedEquipment,
  }
}

export const deleteEquipment = async (id) => {
  return prisma.$transaction(async (transaction) => {
    // 1. Check whether equipment exists.
    const existingEquipment = await transaction.equipment.findUnique({
      where: { id },
    })

    if (!existingEquipment) {
      return {
        error: 'EQUIPMENT_NOT_FOUND',
      }
    }

    // 2. Check dependent records.
    const [
      instrumentCount,
      ioChannelCount,
      alarmRuleCount,
      maintenanceOrderCount,
    ] = await Promise.all([
      transaction.instrument.count({
        where: { equipmentId: id },
      }),

      transaction.iOChannel.count({
        where: { equipmentId: id },
      }),

      transaction.alarmRule.count({
        where: { equipmentId: id },
      }),

      transaction.maintenanceWorkOrder.count({
        where: { equipmentId: id },
      }),
    ])

    const dependencies = {
      instruments: instrumentCount,
      ioChannels: ioChannelCount,
      alarmRules: alarmRuleCount,
      maintenanceOrders: maintenanceOrderCount,
    }

    const hasDependencies = Object.values(dependencies).some(
      (count) => count > 0,
    )

    if (hasDependencies) {
      return {
        error: 'EQUIPMENT_HAS_DEPENDENCIES',
        dependencies,
      }
    }

    // 3. Delete equipment only when it has no dependent records.
    await transaction.equipment.delete({
      where: { id },
    })

    return {
      data: existingEquipment,
    }
  })
}