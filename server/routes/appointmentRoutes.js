import { Router } from 'express'
import { authenticate, authorize } from '../middleware/authMiddleware.js'
import {
  getAvailableSlots,
  createAppointment,
  getMyAppointments,
  getAppointmentById,
  updateAppointmentStatus,
  rescheduleAppointment,
} from '../controllers/appointmentController.js'

const router = Router()

// All appointment routes require authentication
router.use(authenticate)

// Available slots for doctor & date (Patients, Doctors, Admins)
router.get('/available-slots', authorize('patient', 'doctor', 'admin'), getAvailableSlots)

// View current user's appointments (Patient: own; Doctor: own schedule; Admin: all)
router.get('/my', authorize('patient', 'doctor', 'admin'), getMyAppointments)

// Create new appointment (Patient or Admin)
router.post('/', authorize('patient', 'admin'), createAppointment)

// View specific appointment details (Ownership-guarded)
router.get('/:id', authorize('patient', 'doctor', 'admin'), getAppointmentById)

// Reschedule appointment date and slot (Ownership-guarded)
router.patch('/:id/reschedule', authorize('patient', 'doctor', 'admin'), rescheduleAppointment)

// Update status (Confirm/Reject/Cancel/Complete with state-machine & ownership rules)
router.patch('/:id/status', authorize('patient', 'doctor', 'admin'), updateAppointmentStatus)

export default router
