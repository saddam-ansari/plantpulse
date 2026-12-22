import { Router } from 'express'
import {
    getEquipment,
    getEquipmentDetails,
    createEquipmentRecord,
    updateEquipmentRecord,
    deleteEquipmentRecord,
} from '../controllers/equipment.controller.js'

const router = Router()

router.get('/', getEquipment)
router.get('/:id', getEquipmentDetails)
router.post('/', createEquipmentRecord)
router.patch('/:id', updateEquipmentRecord)
router.delete('/:id', deleteEquipmentRecord)

export default router