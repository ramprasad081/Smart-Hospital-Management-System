import { Router } from 'express'
import healthRoutes from './healthRoutes.js'
import authRoutes from './authRoutes.js'
import patientRoutes from './patientRoutes.js'
import doctorRoutes from './doctorRoutes.js'
import adminRoutes from './adminRoutes.js'
import doctorManagementRoutes from './doctorManagementRoutes.js'
import appointmentRoutes from './appointmentRoutes.js'
import medicalRecordRoutes from './medicalRecordRoutes.js'
import notificationRoutes from './notificationRoutes.js'
import departmentRoutes from './departmentRoutes.js'

const router = Router()

// Mounted under /api
router.use('/health', healthRoutes)
router.use('/auth', authRoutes)
router.use('/patient', patientRoutes)
router.use('/doctor', doctorRoutes)
router.use('/admin', adminRoutes)
router.use('/doctors', doctorManagementRoutes)
router.use('/appointments', appointmentRoutes)
router.use('/medical-records', medicalRecordRoutes)
router.use('/notifications', notificationRoutes)
router.use('/departments', departmentRoutes)

export default router
