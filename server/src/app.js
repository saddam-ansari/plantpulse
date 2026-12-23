import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import healthRoutes from './routes/health.routes.js'
import notFound from './middleware/notFound.middleware.js'
import errorHandler from './middleware/error.middleware.js'
import equipmentRoutes from './routes/equipment.routes.js'
import cookieParser from 'cookie-parser'
import workspaceRoutes from './routes/workspace.routes.js'


const app = express()

app.use(helmet())
app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
  }),
)

app.use(express.json({ limit: '1mb' }))
app.use(cookieParser())

app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Welcome to PlantPulse API',
  })
})

app.use('/api/v1/health', healthRoutes)
app.use('/api/v1/equipment', equipmentRoutes)

app.use('/api/v1/workspaces', workspaceRoutes)

app.use(notFound)
app.use(errorHandler)

export default app