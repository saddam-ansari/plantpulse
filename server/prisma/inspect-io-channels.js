import 'dotenv/config'
import { prisma } from '../src/config/prisma.js'

async function inspectIOChannels() {
  try {
    const total = await prisma.iOChannel.count()

    const bySignalType = await prisma.iOChannel.groupBy({
      by: ['signalType'],
      _count: {
        id: true,
      },
    })

    const byController = await prisma.iOChannel.groupBy({
      by: ['controllerId'],
      _count: {
        id: true,
      },
    })

    const channels = await prisma.iOChannel.findMany({
      select: {
        tag: true,
        name: true,
        signalType: true,
        channelNumber: true,
        controller: {
          select: {
            tag: true,
          },
        },
      },
      orderBy: [
        { controllerId: 'asc' },
        { channelNumber: 'asc' },
      ],
    })

    console.log('\nTOTAL I/O CHANNELS:', total)
    console.log('\nCHANNELS BY SIGNAL TYPE:')
    console.dir(bySignalType, { depth: null })

    console.log('\nCHANNELS BY CONTROLLER:')
    console.dir(byController, { depth: null })

    console.log('\nALL I/O CHANNELS:')
    console.table(
      channels.map((channel) => ({
        tag: channel.tag,
        name: channel.name,
        signalType: channel.signalType,
        channelNumber: channel.channelNumber,
        controller: channel.controller.tag,
      }))
    )
  } catch (error) {
    console.error(error)
  } finally {
    await prisma.$disconnect()
  }
}

inspectIOChannels()