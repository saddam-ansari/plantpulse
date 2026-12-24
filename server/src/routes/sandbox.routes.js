import { Router } from 'express'
import { startSandbox } from '../controllers/sandbox.controller.js'
import { resetSandbox, exitSandbox } from '../controllers/sandbox-lifecycle.js'
import { requireWorkspaceAccess } from '../middleware/workspace-access.js'
import { quota, requireOrigin } from '../utils/http.js'

const router = Router()
const starts = quota(12, 10 * 60_000)
router.post('/sandbox', starts, startSandbox)
router.post('/sandbox/reset', starts, requireWorkspaceAccess, resetSandbox)
router.delete('/sandbox', requireOrigin, exitSandbox)
export default router
