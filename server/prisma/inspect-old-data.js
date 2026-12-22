import 'dotenv/config'
import { prisma } from '../src/config/prisma.js'

async function inspectOldData() {
    try {
        const oldAreas = await prisma.area.findMany({
            where: {
                createdAt: {
                    lt: new Date('2026-11-02T00:00:00.000Z'),
                },
            },
            include: {
                _count: {
                    select: {
                        equipment: true,
                        instruments: true,
                        controllers: true,
                    },
                },
            },
        })

        console.log('\nOLD AREAS:')
        console.dir(oldAreas, { depth: null })

        const oldEquipment = await prisma.equipment.findMany({
            where: {
                createdAt: {
                    lt: new Date('2026-11-02T00:00:00.000Z'),
                },
            },
            include: {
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

        console.log('\nOLD EQUIPMENT:')
        console.dir(oldEquipment, { depth: null })
    } catch (error) {
        console.error('Inspection failed:', error)
    } finally {
        await prisma.$disconnect()
    }
}

inspectOldData()