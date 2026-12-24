import 'dotenv/config'
import { createServer } from 'node:http'
import app from './app.js'
import { attachRealtime } from './realtime.js'
import { prisma } from './config/prisma.js'

if (!process.env.CLIENT_URL && process.env.NODE_ENV !== 'production')
  process.env.CLIENT_URL = 'http://localhost:5173'
if (!process.env.CLIENT_URL || !process.env.DATABASE_URL)
  throw new Error('Configure CLIENT_URL and DATABASE_URL')
const server = createServer(app)
const stop = attachRealtime(server)
const port = Number(process.env.PORT || 5000)
server.listen(port, () => console.log('PlantPulse API running on port', port))
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => {
    server.close(() => prisma.$disconnect())
    stop()
  })
}
