import { Router } from 'express'
import mongoose from 'mongoose'
import { authenticate, authorize } from '../middleware/authMiddleware.js'
import { User } from '../models/userModel.js'
import { Appointment } from '../models/appointmentModel.js'
import { MedicalRecord } from '../models/medicalRecordModel.js'
import { sendSuccess, sendError } from '../utils/apiResponse.js'

const router = Router()

// All routes in this router require authentication and patient (or admin) role
router.use(authenticate)
router.use(authorize('patient', 'admin'))

/**
 * GET /api/patient/dashboard
 * Aggregated patient dashboard overview
 */
router.get('/dashboard', async (req, res, next) => {
  try {
    const patientId = req.user._id

    // Real dynamic counts from MongoDB
    const totalAppointments = await Appointment.countDocuments({
      patient: patientId,
    })

    const upcomingAppointments = await Appointment.countDocuments({
      patient: patientId,
      status: { $in: ['Pending', 'Confirmed'] },
    })

    const completedAppointments = await Appointment.countDocuments({
      patient: patientId,
      status: 'Completed',
    })

    const cancelledAppointments = await Appointment.countDocuments({
      patient: patientId,
      status: 'Cancelled',
    })

    const pendingAppointments = await Appointment.countDocuments({
      patient: patientId,
      status: 'Pending',
    })

    const confirmedAppointments = await Appointment.countDocuments({
      patient: patientId,
      status: 'Confirmed',
    })

    const totalRecords = await MedicalRecord.countDocuments({
      patient: patientId,
    })

    const activePrescriptions = await MedicalRecord.countDocuments({
      patient: patientId,
      type: 'Prescription',
    })

    return sendSuccess(res, {
      message: 'Welcome to your Patient Portal',
      data: {
        patient: {
          id: req.user._id,
          name: req.user.name,
          email: req.user.email,
          role: req.user.role,
          phone: req.user.phone || '',
          bloodGroup: req.user.bloodGroup || '',
        },
        overview: {
          totalAppointments,
          upcomingAppointments,
          completedAppointments,
          cancelledAppointments,
          pendingAppointments,
          confirmedAppointments,
          activePrescriptions: activePrescriptions || 0,
          recentLabReports: totalRecords,
          vitalsSummary: {
            bloodPressure: '120/80 mmHg',
            heartRate: '72 bpm',
            temperature: '98.6 °F',
          },
        },
        announcements: [
          'Annual wellness checkups are now available for scheduling.',
          'Flu vaccine clinic is open Monday through Friday, 9:00 AM - 4:00 PM.',
          'Upload prior immunization and lab reports directly to your Medical Records tab.',
        ],
      },
    })
  } catch (error) {
    next(error)
  }
})

/**
 * GET /api/patient/profile
 * Retrieve full patient profile details
 */
router.get('/profile', async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('-password')
    if (!user) {
      return sendError(res, { statusCode: 404, message: 'User not found.' })
    }

    return sendSuccess(res, {
      data: {
        profile: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          phone: user.phone || '',
          dateOfBirth: user.dateOfBirth || '',
          bloodGroup: user.bloodGroup || '',
          emergencyContact: user.emergencyContact || { name: '', phone: '', relationship: '' },
          address: user.address || '',
          createdAt: user.createdAt,
          updatedAt: user.updatedAt,
        },
      },
    })
  } catch (error) {
    next(error)
  }
})

/**
 * PUT /api/patient/profile
 * Update permitted patient profile details
 */
router.put('/profile', async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id)
    if (!user) {
      return sendError(res, { statusCode: 404, message: 'User not found.' })
    }

    const {
      name,
      phone,
      dateOfBirth,
      bloodGroup,
      emergencyContact,
      address,
    } = req.body

    // Validate and update permitted fields
    if (name !== undefined) {
      if (typeof name !== 'string' || name.trim().length < 2) {
        return sendError(res, { statusCode: 400, message: 'Name must be at least 2 characters.' })
      }
      user.name = name.trim()
    }

    if (phone !== undefined) {
      user.phone = String(phone).trim()
    }

    if (dateOfBirth !== undefined) {
      user.dateOfBirth = String(dateOfBirth).trim()
    }

    if (bloodGroup !== undefined) {
      const allowedBlood = ['', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']
      if (!allowedBlood.includes(bloodGroup)) {
        return sendError(res, { statusCode: 400, message: 'Invalid blood group specified.' })
      }
      user.bloodGroup = bloodGroup
    }

    if (emergencyContact !== undefined && typeof emergencyContact === 'object') {
      user.emergencyContact = {
        name: String(emergencyContact.name || '').trim(),
        phone: String(emergencyContact.phone || '').trim(),
        relationship: String(emergencyContact.relationship || '').trim(),
      }
    }

    if (address !== undefined) {
      user.address = String(address).trim()
    }

    // Role, Email, and Password remain protected from unauthorized tampering
    await user.save()

    return sendSuccess(res, {
      message: 'Profile updated successfully.',
      data: {
        profile: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          phone: user.phone || '',
          dateOfBirth: user.dateOfBirth || '',
          bloodGroup: user.bloodGroup || '',
          emergencyContact: user.emergencyContact || { name: '', phone: '', relationship: '' },
          address: user.address || '',
          updatedAt: user.updatedAt,
        },
      },
    })
  } catch (error) {
    next(error)
  }
})

/**
 * GET /api/patient/medical-records
 * Retrieve only medical records belonging to the logged-in patient (Requirement 7 & 13)
 */
router.get('/medical-records', async (req, res, next) => {
  try {
    const { type } = req.query
    const query = { patient: req.user._id }

    if (type && typeof type === 'string' && type.trim()) {
      query.type = type.trim()
    }

    const records = await MedicalRecord.find(query).sort({ recordDate: -1, createdAt: -1 })

    return sendSuccess(res, {
      message: 'Medical records retrieved successfully',
      data: { records },
    })
  } catch (error) {
    next(error)
  }
})

/**
 * GET /api/patient/medical-records/:id
 * Retrieve a specific record with ownership verification
 */
router.get('/medical-records/:id', async (req, res, next) => {
  try {
    const { id } = req.params

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, { statusCode: 400, message: 'Invalid medical record ID format.' })
    }

    const record = await MedicalRecord.findById(id)
    if (!record) {
      return sendError(res, { statusCode: 404, message: 'Medical record not found.' })
    }

    // Ownership check (Requirement 7: Do not display another patient's private information)
    const isAdmin = req.user.role === 'admin'
    const isOwner = record.patient.equals(req.user._id)

    if (!isAdmin && !isOwner) {
      return sendError(res, {
        statusCode: 403,
        message: 'Forbidden: You do not have permission to access another patient’s medical records.',
      })
    }

    return sendSuccess(res, {
      data: { record },
    })
  } catch (error) {
    next(error)
  }
})

/**
 * POST /api/patient/medical-records
 * Add a medical record (for personal record tracking or test results)
 */
router.post('/medical-records', async (req, res, next) => {
  try {
    const {
      title,
      type = 'General Note',
      recordDate,
      doctorName = '',
      diagnosis = '',
      medications = [],
      notes = '',
    } = req.body

    if (!title || typeof title !== 'string' || !title.trim()) {
      return sendError(res, { statusCode: 400, message: 'Record title is required.' })
    }

    if (!recordDate || !/^\d{4}-\d{2}-\d{2}$/.test(recordDate)) {
      return sendError(res, { statusCode: 400, message: 'Record date must be in YYYY-MM-DD format.' })
    }

    const newRecord = await MedicalRecord.create({
      patient: req.user._id,
      title: title.trim(),
      type,
      recordDate,
      visitDate: recordDate,
      doctorName: doctorName.trim(),
      diagnosis: diagnosis.trim(),
      medications: Array.isArray(medications) ? medications : [],
      prescribedMedications: Array.isArray(medications) ? medications : [],
      notes: notes.trim(),
      clinicalNotes: notes.trim(),
      auditTrail: [
        {
          action: 'Created',
          performedBy: req.user._id,
          performedByName: req.user.name,
          role: 'patient',
          timestamp: new Date(),
          details: 'Self-reported health entry added by patient',
        },
      ],
    })

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Medical record added successfully.',
      data: { record: newRecord },
    })
  } catch (error) {
    next(error)
  }
})

export default router
