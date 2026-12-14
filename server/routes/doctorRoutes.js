import { Router } from 'express'
import mongoose from 'mongoose'
import { authenticate, authorize } from '../middleware/authMiddleware.js'
import { Doctor } from '../models/doctorModel.js'
import { Appointment } from '../models/appointmentModel.js'
import { MedicalRecord } from '../models/medicalRecordModel.js'
import { User } from '../models/userModel.js'
import { sendSuccess, sendError } from '../utils/apiResponse.js'

const router = Router()

// All routes require authentication and doctor role
router.use(authenticate)
router.use(authorize('doctor'))

/**
 * Helper to fetch Doctor profile document linked to current logged-in user
 */
async function getDoctorProfileForUser(userId) {
  return Doctor.findOne({ user: userId })
}

/**
 * GET /api/doctor/dashboard
 * Aggregated summary for attending physician
 */
router.get('/dashboard', async (req, res, next) => {
  try {
    const doctorProfile = await getDoctorProfileForUser(req.user._id)
    const doctorId = doctorProfile?._id

    let patientsToday = 0
    let pendingConsultations = 0
    let completedToday = 0

    if (doctorId) {
      pendingConsultations = await Appointment.countDocuments({
        doctor: doctorId,
        status: 'Pending',
      })

      completedToday = await Appointment.countDocuments({
        doctor: doctorId,
        status: 'Completed',
      })

      patientsToday = await Appointment.countDocuments({
        doctor: doctorId,
        status: { $in: ['Pending', 'Confirmed', 'Completed'] },
      })
    }

    return sendSuccess(res, {
      message: 'Doctor Clinical Workspace accessed successfully',
      data: {
        doctor: {
          id: req.user._id,
          name: req.user.name,
          email: req.user.email,
          role: req.user.role,
          specialization: doctorProfile?.specialization || 'Physician',
        },
        scheduleSummary: {
          patientsToday,
          pendingConsultations,
          criticalCases: 0,
          completedToday,
        },
        clinicalAlerts: [
          'Reminder: Complete clinical charts within 24 hours of patient consultation.',
          'Hospital-wide clinical staff meeting scheduled for Friday at 4:30 PM.',
        ],
      },
    })
  } catch (error) {
    next(error)
  }
})

/**
 * GET /api/doctor/patients
 * List of authorized patients who have appointments with this doctor
 */
router.get('/patients', async (req, res, next) => {
  try {
    const doctorProfile = await getDoctorProfileForUser(req.user._id)
    if (!doctorProfile) {
      return sendSuccess(res, { data: { patients: [] } })
    }

    // Find all distinct patient IDs from appointments
    const patientIds = await Appointment.find({ doctor: doctorProfile._id }).distinct('patient')
    const patients = await User.find({ _id: { $in: patientIds } }).select(
      'name email phone dateOfBirth bloodGroup address',
    )

    // For each patient, retrieve their appointment history with this doctor
    const enrichedPatients = await Promise.all(
      patients.map(async (p) => {
        const lastAppt = await Appointment.findOne({
          doctor: doctorProfile._id,
          patient: p._id,
        })
          .sort({ date: -1, timeSlot: -1 })
          .select('date timeSlot status reason')

        const apptCount = await Appointment.countDocuments({
          doctor: doctorProfile._id,
          patient: p._id,
        })

        return {
          id: p._id,
          name: p.name,
          email: p.email,
          phone: p.phone || '',
          bloodGroup: p.bloodGroup || '',
          dateOfBirth: p.dateOfBirth || '',
          totalAppointments: apptCount,
          lastAppointment: lastAppt,
        }
      }),
    )

    return sendSuccess(res, {
      message: 'Authorized patient registry retrieved',
      data: { patients: enrichedPatients },
    })
  } catch (error) {
    next(error)
  }
})

/**
 * GET /api/doctor/patients/:patientId/records
 * View medical records for an authorized patient
 * (Requirement 5 & 8: Rejects access to unrelated patients' records with 403 Forbidden)
 */
router.get('/patients/:patientId/records', async (req, res, next) => {
  try {
    const { patientId } = req.params

    if (!mongoose.Types.ObjectId.isValid(patientId)) {
      return sendError(res, { statusCode: 400, message: 'Invalid patient ID format.' })
    }

    const doctorProfile = await getDoctorProfileForUser(req.user._id)
    if (!doctorProfile) {
      return sendError(res, {
        statusCode: 403,
        message: 'Forbidden: No active physician profile found for this account.',
      })
    }

    const hasRelationship = await Appointment.exists({
      doctor: doctorProfile._id,
      patient: patientId,
    })

    if (!hasRelationship) {
      return sendError(res, {
        statusCode: 403,
        message: 'Forbidden: You are not authorized to access medical records for this patient.',
      })
    }

    const records = await MedicalRecord.find({ patient: patientId }).sort({
      recordDate: -1,
      createdAt: -1,
    })

    return sendSuccess(res, {
      message: 'Patient medical records retrieved',
      data: { records },
    })
  } catch (error) {
    next(error)
  }
})

/**
 * POST /api/doctor/patients/:patientId/records
 * Create a new medical visit record for an authorized patient
 */
router.post('/patients/:patientId/records', async (req, res, next) => {
  try {
    const { patientId } = req.params
    const {
      title,
      type = 'Diagnosis',
      recordDate,
      visitDate,
      diagnosis = '',
      medications = [],
      prescribedMedications = [],
      notes = '',
      clinicalNotes = '',
      followUp,
    } = req.body

    if (!mongoose.Types.ObjectId.isValid(patientId)) {
      return sendError(res, { statusCode: 400, message: 'Invalid patient ID format.' })
    }

    if (!title || typeof title !== 'string' || !title.trim()) {
      return sendError(res, { statusCode: 400, message: 'Medical record title is required.' })
    }

    const doctorProfile = await getDoctorProfileForUser(req.user._id)
    if (!doctorProfile) {
      return sendError(res, {
        statusCode: 403,
        message: 'Forbidden: No active physician profile found for this account.',
      })
    }

    const hasRelationship = await Appointment.exists({
      doctor: doctorProfile._id,
      patient: patientId,
    })

    if (!hasRelationship) {
      return sendError(res, {
        statusCode: 403,
        message:
          'Forbidden: You are only permitted to create medical records for patients you treat.',
      })
    }

    const rawDate = visitDate || recordDate
    const dateToSave =
      rawDate && /^\d{4}-\d{2}-\d{2}$/.test(rawDate)
        ? rawDate
        : new Date().toISOString().split('T')[0]

    const medsToSave =
      Array.isArray(prescribedMedications) && prescribedMedications.length > 0
        ? prescribedMedications
        : Array.isArray(medications)
          ? medications
          : []

    const notesToSave = clinicalNotes || notes || ''

    const newRecord = await MedicalRecord.create({
      patient: patientId,
      doctor: doctorProfile._id,
      doctorName: `Dr. ${req.user.name}`,
      title: title.trim(),
      type,
      recordDate: dateToSave,
      visitDate: dateToSave,
      diagnosis: String(diagnosis).trim(),
      medications: medsToSave,
      prescribedMedications: medsToSave,
      notes: String(notesToSave).trim(),
      clinicalNotes: String(notesToSave).trim(),
      followUp:
        followUp && typeof followUp === 'object'
          ? {
              required: Boolean(followUp.required),
              date: String(followUp.date || '').trim(),
              instructions: String(followUp.instructions || '').trim(),
            }
          : { required: false, date: '', instructions: '' },
      auditTrail: [
        {
          action: 'Created',
          performedBy: req.user._id,
          performedByName: `Dr. ${req.user.name}`,
          role: 'doctor',
          timestamp: new Date(),
          details: 'Initial clinical visit record charted by attending physician',
        },
      ],
    })

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Clinical record created successfully.',
      data: { record: newRecord },
    })
  } catch (error) {
    next(error)
  }
})

/**
 * PUT /api/doctor/records/:recordId
 * Update an existing medical visit record authored by this doctor
 */
router.put('/records/:recordId', async (req, res, next) => {
  try {
    const { recordId } = req.params
    const {
      title,
      diagnosis,
      medications,
      prescribedMedications,
      notes,
      clinicalNotes,
      type,
      followUp,
    } = req.body

    if (!mongoose.Types.ObjectId.isValid(recordId)) {
      return sendError(res, { statusCode: 400, message: 'Invalid record ID format.' })
    }

    const record = await MedicalRecord.findById(recordId)
    if (!record) {
      return sendError(res, { statusCode: 404, message: 'Medical record not found.' })
    }

    const doctorProfile = await getDoctorProfileForUser(req.user._id)
    const isAuthor =
      doctorProfile && record.doctor && record.doctor.toString() === doctorProfile._id.toString()

    if (!isAuthor) {
      return sendError(res, {
        statusCode: 403,
        message: 'Forbidden: You can only edit medical records authored by your physician profile.',
      })
    }

    // Restrict updates strictly to permitted fields (Requirement 7)
    const changeDetails = []

    if (title && typeof title === 'string') {
      record.title = title.trim()
      changeDetails.push('Title updated')
    }
    if (diagnosis !== undefined) {
      record.diagnosis = String(diagnosis).trim()
      changeDetails.push('Diagnosis updated')
    }
    if (prescribedMedications !== undefined && Array.isArray(prescribedMedications)) {
      record.prescribedMedications = prescribedMedications
      record.medications = prescribedMedications
      changeDetails.push('Medications updated')
    } else if (medications !== undefined && Array.isArray(medications)) {
      record.medications = medications
      record.prescribedMedications = medications
      changeDetails.push('Medications updated')
    }
    if (clinicalNotes !== undefined) {
      record.clinicalNotes = String(clinicalNotes).trim()
      record.notes = String(clinicalNotes).trim()
      changeDetails.push('Clinical notes updated')
    } else if (notes !== undefined) {
      record.notes = String(notes).trim()
      record.clinicalNotes = String(notes).trim()
      changeDetails.push('Clinical notes updated')
    }
    if (type && typeof type === 'string') {
      record.type = type
      changeDetails.push(`Category updated to ${type}`)
    }
    if (followUp && typeof followUp === 'object') {
      record.followUp = {
        required: Boolean(followUp.required),
        date: String(followUp.date || '').trim(),
        instructions: String(followUp.instructions || '').trim(),
      }
      changeDetails.push('Follow-up instructions scheduled')
    }

    // Append to Audit Trail (Requirement 9)
    record.auditTrail.push({
      action: 'Updated',
      performedBy: req.user._id,
      performedByName: `Dr. ${req.user.name}`,
      role: 'doctor',
      timestamp: new Date(),
      details: changeDetails.join('; ') || 'Clinical details modified by attending physician',
    })

    await record.save()

    return sendSuccess(res, {
      message: 'Medical record updated successfully.',
      data: { record },
    })
  } catch (error) {
    next(error)
  }
})

export default router
