import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import cookieParser from 'cookie-parser'
import { fileURLToPath } from 'node:url'
import { existsSync } from 'node:fs'
import healthRoutes from './routes/health.routes.js'
import equipmentRoutes from './routes/equipment.routes.js'
import workspaceRoutes from './routes/workspace.routes.js'
import sandboxRoutes from './routes/sandbox.routes.js'
import accountRoutes from './routes/account.routes.js'
import teamRoutes from './routes/team.routes.js'
import setupRoutes from './routes/setup.routes.js'
import { requireWorkspaceAccess } from './middleware/workspace-access.js'
import plantRoutes from './routes/plant.routes.js'
import operations from './routes/operations.routes.js'
import { quota } from './utils/http.js'
import notFound from './middleware/notFound.middleware.js'
import errorHandler from './middleware/error.middleware.js'

const app = express()
if (process.env.TRUST_PROXY_HOPS === '1') app.set('trust proxy', 1)
app.use(helmet())
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true }))
app.use(express.json({ limit: '64kb' }))
app.use(cookieParser())
app.use('/api/v1', quota(300))
const writes = quota(60)
app.use('/api/v1', (req, res, next) => {
  if (['GET', 'HEAD'].includes(req.method)) return next()
  return writes(req, res, next)
})
app.use('/api/v1/health', healthRoutes)
app.use('/api/v1/account', accountRoutes)
app.use('/api/v1/team', teamRoutes)
app.use('/api/v1/workspaces', workspaceRoutes, sandboxRoutes)
app.use('/api/v1/equipment', equipmentRoutes)
app.use('/api/v1', requireWorkspaceAccess, plantRoutes, operations, setupRoutes)
app.use('/api', notFound)

const index = fileURLToPath(new URL('../../client/dist/index.html', import.meta.url))
if (process.env.NODE_ENV === 'production' && existsSync(index)) {
  app.use(express.static(fileURLToPath(new URL('../../client/dist/', import.meta.url))))
  app.get(['/docs', '/demo{/*path}'], (req, res) => res.sendFile(index))
} else {
  app.get('/', (req, res) => res.json({ success: true, message: 'Welcome to PlantPulse API' }))
}
app.use(notFound)
app.use(errorHandler)
export default app
