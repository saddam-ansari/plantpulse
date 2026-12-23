import { Router } from 'express'
import { startSandbox } from '../controllers/sandbox.controller.js'

const router = Router()

router.post('/sandbox', startSandbox)

export default router
