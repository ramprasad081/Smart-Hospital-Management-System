import { Router } from 'express'
import { authenticate, authorize } from '../middleware/authMiddleware.js'
import {
  getDoctors,
  getSpecializations,
  getDoctorById,
  createDoctor,
  updateDoctorByAdmin,
  toggleDoctorStatus,
  getMyDoctorProfile,
  updateMyDoctorProfile,
} from '../controllers/doctorController.js'

const router = Router()

// All routes are protected by authentication
router.use(authenticate)

// Doctor directory & specializations (Patients, Doctors, Admins)
router.get('/', authorize('patient', 'doctor', 'admin'), getDoctors)
router.get('/specializations', authorize('patient', 'doctor', 'admin'), getSpecializations)

// Doctor self-management (Doctor only)
router.get('/me/profile', authorize('doctor'), getMyDoctorProfile)
router.put('/me/profile', authorize('doctor'), updateMyDoctorProfile)

// Specific doctor details
router.get('/:id', authorize('patient', 'doctor', 'admin'), getDoctorById)

// Admin-only management endpoints
router.post('/', authorize('admin'), createDoctor)
router.put('/:id', authorize('admin'), updateDoctorByAdmin)
router.patch('/:id/status', authorize('admin'), toggleDoctorStatus)

export default router
