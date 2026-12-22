import 'dotenv/config'
import { prisma } from '../src/config/prisma.js'

async function cleanupOldData() {
  try {
    console.log('Starting PlantPulse old data cleanup...\n')

    // Step 1: Delete the four obsolete equipment records.
    const equipmentResult = await prisma.equipment.deleteMany({
      where: {
        id: {
          in: [
            'cmvy15suj000708d0kmbp7xtc',
            'cmvy15su0000408d0mooxz6uh',
            'cmvy15su7000508d0576eq65e',
            'cmvy15sud000608d0q7dkggv9',
          ],
        },
      },
    })

    console.log(`Deleted equipment: ${equipmentResult.count}`)

    // Step 2: Delete the two obsolete areas.
    const areaResult = await prisma.area.deleteMany({
      where: {
        id: {
          in: [
            'cmvy15str000308d0ocpa3j9u',
            'cmvy15stl000208d0p4l443fh',
          ],
        },
      },
    })

    console.log(`Deleted areas: ${areaResult.count}`)

    console.log('\nCleanup completed successfully.')
  } catch (error) {
    console.error('Cleanup failed:', error)
    process.exitCode = 1
  } finally {
    await prisma.$disconnect()
  }
}

cleanupOldData()