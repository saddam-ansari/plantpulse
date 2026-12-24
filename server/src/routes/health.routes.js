import { Router } from 'express'
import { getHealthStatus, getDatabaseHealth } from '../controllers/health.controller.js'

const router = Router()

router.get('/', getHealthStatus)
router.get(['/database', '/ready'], getDatabaseHealth)

export default router
