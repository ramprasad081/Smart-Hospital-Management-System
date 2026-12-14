import { Router } from 'express'
import mongoose from 'mongoose'
import { authenticate, authorize } from '../middleware/authMiddleware.js'
import { Department } from '../models/departmentModel.js'
import { Doctor } from '../models/doctorModel.js'
import { Appointment } from '../models/appointmentModel.js'
import { sendSuccess, sendError } from '../utils/apiResponse.js'

const router = Router()

const INITIAL_DEPARTMENTS = [
  {
    name: 'Cardiology',
    description: 'Specialized diagnosis and clinical intervention for cardiovascular conditions, heart rhythms, and hypertension.',
    headDoctorName: 'Dr. Sarah Smith',
    contactPhone: '+1 (555) 012-3401',
    roomNumber: 'Wing A - 302',
    floor: '3rd Floor',
    operatingHours: '08:00 AM - 05:00 PM',
  },
  {
    name: 'Neurology',
    description: 'Comprehensive neurological evaluation, epilepsy monitoring, cognitive care, and stroke rehabilitation.',
    headDoctorName: 'Dr. James Wilson',
    contactPhone: '+1 (555) 012-3402',
    roomNumber: 'Wing B - 405',
    floor: '4th Floor',
    operatingHours: '09:00 AM - 05:00 PM',
  },
  {
    name: 'Pediatrics',
    description: 'Newborn, infant, and adolescent medical care, immunizations, and pediatric wellness screenings.',
    headDoctorName: 'Dr. Emily Chen',
    contactPhone: '+1 (555) 012-3403',
    roomNumber: 'Children Pavillion 101',
    floor: '1st Floor',
    operatingHours: '08:30 AM - 06:00 PM',
  },
  {
    name: 'Orthopedics',
    description: 'Musculoskeletal surgery, arthroscopic reconstruction, joint replacements, and sports physical therapy.',
    headDoctorName: 'Dr. Marcus Vance',
    contactPhone: '+1 (555) 012-3404',
    roomNumber: 'Surgical Wing 204',
    floor: '2nd Floor',
    operatingHours: '09:00 AM - 05:30 PM',
  },
  {
    name: 'Dermatology',
    description: 'Clinical dermatology, allergen management, autoimmune skin treatment, and minor skin lesion procedures.',
    headDoctorName: 'Dr. Ralph Edwards',
    contactPhone: '+1 (555) 012-3405',
    roomNumber: 'Outpatient Clinic 110',
    floor: '1st Floor',
    operatingHours: '09:00 AM - 04:30 PM',
  },
  {
    name: 'Dentistry',
    description: 'Preventative, restorative, and surgical dental treatments, root canal procedures, and oral health assessments.',
    headDoctorName: 'Dr. Albert Boje',
    contactPhone: '+1 (555) 012-3406',
    roomNumber: 'Dental Suite 120',
    floor: '1st Floor',
    operatingHours: '08:00 AM - 04:00 PM',
  },
  {
    name: 'Psychiatry',
    description: 'Mental health assessment, psychotherapy coordination, behavioral health, and psychiatric pharmacotherapy.',
    headDoctorName: 'Dr. Leslie Alexander',
    contactPhone: '+1 (555) 012-3407',
    roomNumber: 'Wellness Suite 501',
    floor: '5th Floor',
    operatingHours: '09:30 AM - 05:00 PM',
  },
  {
    name: 'General Medicine',
    description: 'Primary care triage, preventive health checks, acute illness diagnosis, and outpatient disease management.',
    headDoctorName: 'Prof. Brooklyn Crean',
    contactPhone: '+1 (555) 012-3408',
    roomNumber: 'OPD Central 100',
    floor: 'Ground Floor',
    operatingHours: '24/7 Service',
  },
]

/**
 * GET /api/departments
 * List all hospital departments with aggregated doctor counts and stats
 */
router.get('/', async (_req, res, next) => {
  try {
    // Auto-seed initial departments if database is empty
    const count = await Department.countDocuments()
    if (count === 0) {
      await Department.insertMany(INITIAL_DEPARTMENTS)
    }

    const departments = await Department.find().sort({ name: 1 }).lean()

    // Aggregate doctor count and fees per department
    const doctors = await Doctor.find({ isActive: true })
      .select('specialization consultationFee')
      .lean()

    const enriched = departments.map((dept) => {
      const matchingDoctors = doctors.filter(
        (doc) =>
          doc.specialization?.toLowerCase() === dept.name.toLowerCase()
      )
      const avgFee =
        matchingDoctors.length > 0
          ? Math.round(
              matchingDoctors.reduce((sum, d) => sum + (d.consultationFee || 0), 0) /
                matchingDoctors.length
            )
          : 120

      return {
        ...dept,
        doctorCount: matchingDoctors.length,
        avgConsultationFee: avgFee,
      }
    })

    return sendSuccess(res, {
      message: 'Departments retrieved successfully',
      data: {
        departments: enriched,
        total: enriched.length,
      },
    })
  } catch (error) {
    next(error)
  }
})

/**
 * POST /api/departments
 * Admin creates a new hospital department
 */
router.post('/', authenticate, authorize('admin'), async (req, res, next) => {
  try {
    const {
      name,
      description,
      headDoctorName,
      contactPhone,
      roomNumber,
      floor,
      operatingHours,
    } = req.body

    if (!name || !name.trim()) {
      return sendError(res, { statusCode: 400, message: 'Department name is required.' })
    }

    const trimmedName = name.trim()
    const existing = await Department.findOne({
      name: new RegExp(`^${trimmedName}$`, 'i'),
    })
    if (existing) {
      return sendError(res, {
        statusCode: 409,
        message: `Department '${trimmedName}' already exists.`,
      })
    }

    const department = await Department.create({
      name: trimmedName,
      description: description?.trim() || '',
      headDoctorName: headDoctorName?.trim() || 'Assigned Senior Consultant',
      contactPhone: contactPhone?.trim() || '+1 (555) 019-2834',
      roomNumber: roomNumber?.trim() || 'Suite 100',
      floor: floor?.trim() || '1st Floor',
      operatingHours: operatingHours?.trim() || '08:00 AM - 05:00 PM',
      isActive: true,
    })

    return sendSuccess(res, {
      statusCode: 201,
      message: `Department '${department.name}' created successfully.`,
      data: { department },
    })
  } catch (error) {
    next(error)
  }
})

/**
 * PATCH /api/departments/:id
 * Admin updates department details
 */
router.patch('/:id', authenticate, authorize('admin'), async (req, res, next) => {
  try {
    const { id } = req.params
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, { statusCode: 400, message: 'Invalid department ID.' })
    }

    const allowedUpdates = [
      'name',
      'description',
      'headDoctorName',
      'contactPhone',
      'roomNumber',
      'floor',
      'operatingHours',
      'isActive',
    ]

    const updates = {}
    for (const key of allowedUpdates) {
      if (req.body[key] !== undefined) {
        updates[key] = req.body[key]
      }
    }

    const department = await Department.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    })

    if (!department) {
      return sendError(res, { statusCode: 404, message: 'Department not found.' })
    }

    return sendSuccess(res, {
      message: 'Department updated successfully.',
      data: { department },
    })
  } catch (error) {
    next(error)
  }
})

/**
 * DELETE /api/departments/:id
 * Admin deletes a department
 */
router.delete('/:id', authenticate, authorize('admin'), async (req, res, next) => {
  try {
    const { id } = req.params
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, { statusCode: 400, message: 'Invalid department ID.' })
    }

    const department = await Department.findByIdAndDelete(id)
    if (!department) {
      return sendError(res, { statusCode: 404, message: 'Department not found.' })
    }

    return sendSuccess(res, {
      message: `Department '${department.name}' removed successfully.`,
      data: { id },
    })
  } catch (error) {
    next(error)
  }
})

export default router
