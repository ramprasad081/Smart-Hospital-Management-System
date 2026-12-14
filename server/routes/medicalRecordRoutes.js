import { Router } from 'express'
import mongoose from 'mongoose'
import { authenticate } from '../middleware/authMiddleware.js'
import { MedicalRecord } from '../models/medicalRecordModel.js'
import { Doctor } from '../models/doctorModel.js'
import { Appointment } from '../models/appointmentModel.js'
import { sendSuccess, sendError } from '../utils/apiResponse.js'
import { createNotification } from '../utils/notificationHelper.js'

const router = Router()

// All routes require authentication
router.use(authenticate)

/**
 * Notice Header Middleware: Attach educational notice to all medical record responses
 */
router.use((_req, res, next) => {
  res.setHeader(
    'X-Educational-Disclaimer',
    'MediCare Connect is an educational project, not a certified clinical or HIPAA-compliant system.',
  )
  next()
})

/**
 * Helper to fetch Doctor profile document linked to current logged-in user
 */
async function getDoctorProfileForUser(userId) {
  return Doctor.findOne({ user: userId })
}

/**
 * GET /api/medical-records
 * Retrieve medical records subject to strict role-based ownership checks
 * - Patient: can read only their own records
 * - Doctor: can read records of patients they have a consultation relationship with, or records they authored
 * - Admin: strictly prohibited (Requirement 9 & HIPAA privacy policy)
 */
router.get('/', async (req, res, next) => {
  try {
    // 1. Block Admins from viewing patient clinical medical records
    if (req.user.role === 'admin') {
      return sendError(res, {
        statusCode: 403,
        message:
          'Forbidden: Administrative users are not permitted to inspect clinical medical records.',
      })
    }

    const { type, patientId } = req.query

    // 2. Patient: Only ever retrieve their own records (Requirement 4)
    if (req.user.role === 'patient') {
      const query = { patient: req.user._id }
      if (type && typeof type === 'string' && type.trim()) {
        query.type = type.trim()
      }
      const records = await MedicalRecord.find(query).sort({ recordDate: -1, createdAt: -1 })
      return sendSuccess(res, {
        message: 'Medical records retrieved successfully',
        data: { records },
      })
    }

    // 3. Doctor: Must have an active profile
    if (req.user.role === 'doctor') {
      const doctorProfile = await getDoctorProfileForUser(req.user._id)
      if (!doctorProfile) {
        return sendError(res, {
          statusCode: 403,
          message: 'Forbidden: No active physician profile found for this user.',
        })
      }

      // If querying records for a specific patient, verify consultation relationship
      if (patientId) {
        if (!mongoose.Types.ObjectId.isValid(patientId)) {
          return sendError(res, { statusCode: 400, message: 'Invalid patient ID format.' })
        }

        const hasRelationship = await Appointment.exists({
          doctor: doctorProfile._id,
          patient: patientId,
        })

        if (!hasRelationship) {
          return sendError(res, {
            statusCode: 403,
            message:
              'Forbidden: You are not authorized to access medical records for this patient.',
          })
        }

        const query = { patient: patientId }
        if (type && typeof type === 'string' && type.trim()) {
          query.type = type.trim()
        }
        const records = await MedicalRecord.find(query).sort({ recordDate: -1, createdAt: -1 })
        return sendSuccess(res, {
          message: 'Patient medical records retrieved successfully',
          data: { records },
        })
      }

      // If no specific patient requested, list records authored by this doctor
      const records = await MedicalRecord.find({ doctor: doctorProfile._id }).sort({
        recordDate: -1,
        createdAt: -1,
      })
      return sendSuccess(res, {
        message: 'Physician authored clinical records retrieved',
        data: { records },
      })
    }

    return sendError(res, { statusCode: 403, message: 'Access forbidden.' })
  } catch (error) {
    next(error)
  }
})

/**
 * GET /api/medical-records/:id
 * Retrieve a specific record with ownership and relationship verification
 * (Requirement 4, 5, & 12)
 */
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, { statusCode: 400, message: 'Invalid medical record ID format.' })
    }

    // Admins prohibited from reading clinical records
    if (req.user.role === 'admin') {
      return sendError(res, {
        statusCode: 403,
        message:
          'Forbidden: Administrative users are not permitted to inspect clinical medical records.',
      })
    }

    const record = await MedicalRecord.findById(id)
    if (!record) {
      return sendError(res, { statusCode: 404, message: 'Medical record not found.' })
    }

    // Patient: Must be the owner
    if (req.user.role === 'patient') {
      if (!record.patient.equals(req.user._id)) {
        return sendError(res, {
          statusCode: 403,
          message: 'Forbidden: You do not have permission to view another patient’s medical records.',
        })
      }
      return sendSuccess(res, {
        message: 'Medical record retrieved',
        data: { record },
      })
    }

    // Doctor: Must be author or treating physician
    if (req.user.role === 'doctor') {
      const doctorProfile = await getDoctorProfileForUser(req.user._id)
      if (!doctorProfile) {
        return sendError(res, {
          statusCode: 403,
          message: 'Forbidden: No active physician profile found.',
        })
      }

      const isAuthor =
        record.doctor && record.doctor.toString() === doctorProfile._id.toString()

      const isTreating = await Appointment.exists({
        doctor: doctorProfile._id,
        patient: record.patient,
      })

      if (!isAuthor && !isTreating) {
        return sendError(res, {
          statusCode: 403,
          message:
            'Forbidden: You are not authorized to view this patient’s confidential record.',
        })
      }

      return sendSuccess(res, {
        message: 'Medical record retrieved',
        data: { record },
      })
    }

    return sendError(res, { statusCode: 403, message: 'Access forbidden.' })
  } catch (error) {
    next(error)
  }
})

/**
 * POST /api/medical-records
 * Create clinical medical record
 * Only authorized treating doctors may create records according to access policy (Requirement 3)
 */
router.post('/', async (req, res, next) => {
  try {
    if (req.user.role !== 'doctor') {
      return sendError(res, {
        statusCode: 403,
        message: 'Forbidden: Only authorized treating doctors can create clinical medical records.',
      })
    }

    const {
      patientId,
      patient,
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

    const targetPatientId = patientId || patient
    if (!targetPatientId || !mongoose.Types.ObjectId.isValid(targetPatientId)) {
      return sendError(res, {
        statusCode: 400,
        message: 'Valid patient ID reference is required.',
      })
    }

    if (!title || typeof title !== 'string' || !title.trim()) {
      return sendError(res, { statusCode: 400, message: 'Record title is required.' })
    }

    const doctorProfile = await getDoctorProfileForUser(req.user._id)
    if (!doctorProfile) {
      return sendError(res, {
        statusCode: 403,
        message: 'Forbidden: No active physician profile found for this account.',
      })
    }

    // Verify consultation relationship (Requirement 3: Only authorized treating doctors)
    const hasRelationship = await Appointment.exists({
      doctor: doctorProfile._id,
      patient: targetPatientId,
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
      patient: targetPatientId,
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

    // Notify patient of newly issued medical report / prescription
    createNotification({
      recipient: targetPatientId,
      sender: req.user._id,
      type: 'NewMedicalReport',
      title: 'New Medical Report Available',
      message: `Dr. ${req.user.name} has issued your medical report for the visit on ${recordDate || visitDate || 'recent consultation'}.`,
      relatedRecord: newRecord._id,
      link: '/patient/medical-records',
      metadata: { recordType: newRecord.type, title: newRecord.title },
    })

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Clinical medical record created successfully.',
      data: { record: newRecord },
    })
  } catch (error) {
    next(error)
  }
})

/**
 * PUT /api/medical-records/:id
 * Update clinical medical record
 * Only the authoring doctor may update the record (Requirement 3 & 7)
 */
router.put('/:id', async (req, res, next) => {
  try {
    if (req.user.role !== 'doctor') {
      return sendError(res, {
        statusCode: 403,
        message: 'Forbidden: Only authorized treating doctors can modify clinical records.',
      })
    }

    const { id } = req.params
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

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, { statusCode: 400, message: 'Invalid record ID format.' })
    }

    const record = await MedicalRecord.findById(id)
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

    // Permitted field updates only (Requirement 7)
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
      changeDetails.push('Follow-up schedule updated')
    }

    // Add Audit Trail Entry (Requirement 9)
    record.auditTrail.push({
      action: 'Updated',
      performedBy: req.user._id,
      performedByName: `Dr. ${req.user.name}`,
      role: 'doctor',
      timestamp: new Date(),
      details: changeDetails.join('; ') || 'Clinical information modified',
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
