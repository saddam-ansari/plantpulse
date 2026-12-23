import { Router } from 'express'

import {
    getDemoWorkspace,
    getCurrentWorkspace,
} from '../controllers/workspace.controller.js'

const router = Router()

router.get('/demo', getDemoWorkspace)

router.get('/current', getCurrentWorkspace)

export default router