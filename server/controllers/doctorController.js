import mongoose from 'mongoose'
import { Doctor } from '../models/doctorModel.js'
import { User } from '../models/userModel.js'
import { sendSuccess, sendError } from '../utils/apiResponse.js'

/**
 * Helper to normalize and sanitize qualifications input.
 */
function parseQualifications(raw) {
  if (Array.isArray(raw)) {
    return raw.map((q) => String(q).trim()).filter(Boolean)
  }
  if (typeof raw === 'string') {
    return raw
      .split(',')
      .map((q) => q.trim())
      .filter(Boolean)
  }
  return []
}

/**
 * GET /api/doctors
 * Directory of doctors with search, specialization filter, and pagination.
 * Patients and non-admins strictly see active doctors only.
 */
export async function getDoctors(req, res, next) {
  try {
    const {
      search = '',
      specialization = '',
      page = 1,
      limit = 6,
      status, // 'active' | 'inactive' | 'all' (Admin only)
    } = req.query

    const pageNum = Math.max(1, parseInt(page, 10) || 1)
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 6))
    const skip = (pageNum - 1) * limitNum

    const query = {}

    // Role-based visibility check
    const isAdmin = req.user?.role === 'admin'
    if (!isAdmin) {
      query.isActive = true
    } else if (status === 'active') {
      query.isActive = true
    } else if (status === 'inactive') {
      query.isActive = false
    }
    // If admin and status is 'all' or undefined, returns both active and inactive

    // Filter by specialization
    if (specialization && typeof specialization === 'string' && specialization.trim()) {
      query.specialization = { $regex: new RegExp(`^${specialization.trim()}$`, 'i') }
    }

    // Search by doctor name or specialization text
    if (search && typeof search === 'string' && search.trim()) {
      const searchRegex = new RegExp(search.trim(), 'i')

      // Find user IDs whose name matches the search term
      const matchingUsers = await User.find({
        role: 'doctor',
        name: { $regex: searchRegex },
      }).select('_id')

      const matchingUserIds = matchingUsers.map((u) => u._id)

      query.$or = [
        { user: { $in: matchingUserIds } },
        { specialization: { $regex: searchRegex } },
      ]
    }

    const total = await Doctor.countDocuments(query)
    const doctors = await Doctor.find(query)
      .populate('user', 'name email role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)

    // Mask internal or sensitive info depending on viewer role
    const sanitizedDoctors = doctors.map((doc) => {
      const plain = doc.toObject()
      if (!isAdmin) {
        // Patients see doctor name and professional profile without account metadata
        return {
          id: plain._id,
          name: plain.user?.name || 'Dr. Specialist',
          specialization: plain.specialization,
          qualifications: plain.qualifications,
          experience: plain.experience,
          consultationFee: plain.consultationFee,
          availability: plain.availability,
          bio: plain.bio,
          isActive: plain.isActive,
        }
      }
      return {
        id: plain._id,
        user: {
          id: plain.user?._id,
          name: plain.user?.name,
          email: plain.user?.email,
          role: plain.user?.role,
        },
        specialization: plain.specialization,
        qualifications: plain.qualifications,
        experience: plain.experience,
        consultationFee: plain.consultationFee,
        availability: plain.availability,
        bio: plain.bio,
        isActive: plain.isActive,
        createdAt: plain.createdAt,
        updatedAt: plain.updatedAt,
      }
    })

    return sendSuccess(res, {
      message: 'Doctors retrieved successfully',
      data: {
        doctors: sanitizedDoctors,
        pagination: {
          total,
          page: pageNum,
          limit: limitNum,
          totalPages: Math.ceil(total / limitNum) || 1,
          hasNextPage: pageNum * limitNum < total,
          hasPrevPage: pageNum > 1,
        },
      },
    })
  } catch (error) {
    next(error)
  }
}

/**
 * GET /api/doctors/specializations
 * Retrieve unique specializations list for filter dropdowns.
 */
export async function getSpecializations(_req, res, next) {
  try {
    const list = await Doctor.distinct('specialization', { isActive: true })
    return sendSuccess(res, {
      data: { specializations: list.sort() },
    })
  } catch (error) {
    next(error)
  }
}

/**
 * GET /api/doctors/:id
 * Retrieve a single doctor profile.
 */
export async function getDoctorById(req, res, next) {
  try {
    const { id } = req.params

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, { statusCode: 400, message: 'Invalid doctor identifier format.' })
    }

    const doctor = await Doctor.findById(id).populate('user', 'name email role')
    if (!doctor) {
      return sendError(res, { statusCode: 404, message: 'Doctor profile not found.' })
    }

    const isAdmin = req.user?.role === 'admin'
    if (!isAdmin && !doctor.isActive) {
      return sendError(res, { statusCode: 404, message: 'Doctor profile is currently inactive.' })
    }

    const plain = doctor.toObject()
    const sanitized = isAdmin
      ? {
          id: plain._id,
          user: {
            id: plain.user?._id,
            name: plain.user?.name,
            email: plain.user?.email,
            role: plain.user?.role,
          },
          specialization: plain.specialization,
          qualifications: plain.qualifications,
          experience: plain.experience,
          consultationFee: plain.consultationFee,
          availability: plain.availability,
          bio: plain.bio,
          isActive: plain.isActive,
          createdAt: plain.createdAt,
          updatedAt: plain.updatedAt,
        }
      : {
          id: plain._id,
          name: plain.user?.name || 'Dr. Specialist',
          specialization: plain.specialization,
          qualifications: plain.qualifications,
          experience: plain.experience,
          consultationFee: plain.consultationFee,
          availability: plain.availability,
          bio: plain.bio,
          isActive: plain.isActive,
        }

    return sendSuccess(res, {
      data: { doctor: sanitized },
    })
  } catch (error) {
    next(error)
  }
}

/**
 * POST /api/doctors
 * Admin creates a new Doctor profile (and optionally provisions user account).
 */
export async function createDoctor(req, res, next) {
  try {
    const {
      userId,
      name,
      email,
      password,
      specialization,
      qualifications,
      experience,
      consultationFee,
      availability,
      bio = '',
      isActive = true,
    } = req.body

    // Server-side validation
    if (!specialization || typeof specialization !== 'string' || !specialization.trim()) {
      return sendError(res, { statusCode: 400, message: 'Doctor specialization is required.' })
    }

    const parsedQualifications = parseQualifications(qualifications)
    if (parsedQualifications.length === 0) {
      return sendError(res, {
        statusCode: 400,
        message: 'At least one qualification or degree is required.',
      })
    }

    if (experience === undefined || isNaN(Number(experience)) || Number(experience) < 0) {
      return sendError(res, {
        statusCode: 400,
        message: 'Experience must be a non-negative number.',
      })
    }

    if (
      consultationFee === undefined ||
      isNaN(Number(consultationFee)) ||
      Number(consultationFee) < 0
    ) {
      return sendError(res, {
        statusCode: 400,
        message: 'Consultation fee must be a non-negative number.',
      })
    }

    let linkedUserId = userId

    // If userId not provided, provision new Doctor user account
    if (!linkedUserId) {
      if (!name || !email || !password) {
        return sendError(res, {
          statusCode: 400,
          message:
            'When creating a new doctor without existing userId, name, email, and password are required.',
        })
      }

      const normalizedEmail = email.trim().toLowerCase()
      const existingUser = await User.findOne({ email: normalizedEmail })
      if (existingUser) {
        return sendError(res, {
          statusCode: 409,
          message: 'A user account with this email address already exists.',
        })
      }

      const newUser = await User.create({
        name: name.trim(),
        email: normalizedEmail,
        password,
        role: 'doctor',
      })
      linkedUserId = newUser._id
    } else {
      // Verify existing user
      const existingUser = await User.findById(linkedUserId)
      if (!existingUser) {
        return sendError(res, { statusCode: 404, message: 'Specified user account does not exist.' })
      }
      if (existingUser.role !== 'doctor') {
        existingUser.role = 'doctor'
        await existingUser.save()
      }
    }

    // Check if this user already has a doctor profile
    const existingProfile = await Doctor.findOne({ user: linkedUserId })
    if (existingProfile) {
      return sendError(res, {
        statusCode: 409,
        message: 'A doctor profile already exists for this user account.',
      })
    }

    const doctor = await Doctor.create({
      user: linkedUserId,
      specialization: specialization.trim(),
      qualifications: parsedQualifications,
      experience: Number(experience),
      consultationFee: Number(consultationFee),
      availability: availability || {
        days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
        workingHours: { start: '09:00', end: '17:00' },
      },
      bio: typeof bio === 'string' ? bio.trim() : '',
      isActive: Boolean(isActive),
    })

    const populated = await Doctor.findById(doctor._id).populate('user', 'name email role')

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Doctor profile created successfully.',
      data: { doctor: populated },
    })
  } catch (error) {
    next(error)
  }
}

/**
 * PUT /api/doctors/:id
 * Admin updates doctor profile.
 */
export async function updateDoctorByAdmin(req, res, next) {
  try {
    const { id } = req.params
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, { statusCode: 400, message: 'Invalid doctor ID format.' })
    }

    const doctor = await Doctor.findById(id)
    if (!doctor) {
      return sendError(res, { statusCode: 404, message: 'Doctor profile not found.' })
    }

    const {
      name,
      specialization,
      qualifications,
      experience,
      consultationFee,
      availability,
      bio,
      isActive,
    } = req.body

    // Update doctor's name on User record if supplied
    if (name && typeof name === 'string' && name.trim().length >= 2) {
      await User.findByIdAndUpdate(doctor.user, { name: name.trim() })
    }

    if (specialization !== undefined) {
      if (typeof specialization !== 'string' || !specialization.trim()) {
        return sendError(res, { statusCode: 400, message: 'Specialization cannot be empty.' })
      }
      doctor.specialization = specialization.trim()
    }

    if (qualifications !== undefined) {
      const parsed = parseQualifications(qualifications)
      if (parsed.length === 0) {
        return sendError(res, { statusCode: 400, message: 'Qualifications cannot be empty.' })
      }
      doctor.qualifications = parsed
    }

    if (experience !== undefined) {
      if (isNaN(Number(experience)) || Number(experience) < 0) {
        return sendError(res, { statusCode: 400, message: 'Experience must be a non-negative number.' })
      }
      doctor.experience = Number(experience)
    }

    if (consultationFee !== undefined) {
      if (isNaN(Number(consultationFee)) || Number(consultationFee) < 0) {
        return sendError(res, { statusCode: 400, message: 'Consultation fee must be non-negative.' })
      }
      doctor.consultationFee = Number(consultationFee)
    }

    if (availability !== undefined && typeof availability === 'object') {
      doctor.availability = {
        days: Array.isArray(availability.days) ? availability.days : doctor.availability.days,
        workingHours: {
          start: availability.workingHours?.start || doctor.availability.workingHours?.start || '09:00',
          end: availability.workingHours?.end || doctor.availability.workingHours?.end || '17:00',
        },
      }
    }

    if (bio !== undefined) {
      doctor.bio = String(bio).trim()
    }

    if (isActive !== undefined) {
      doctor.isActive = Boolean(isActive)
    }

    await doctor.save()
    const updated = await Doctor.findById(doctor._id).populate('user', 'name email role')

    return sendSuccess(res, {
      message: 'Doctor profile updated successfully.',
      data: { doctor: updated },
    })
  } catch (error) {
    next(error)
  }
}

/**
 * PATCH /api/doctors/:id/status
 * Admin activates or deactivates a doctor profile.
 */
export async function toggleDoctorStatus(req, res, next) {
  try {
    const { id } = req.params
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, { statusCode: 400, message: 'Invalid doctor ID format.' })
    }

    const doctor = await Doctor.findById(id).populate('user', 'name email')
    if (!doctor) {
      return sendError(res, { statusCode: 404, message: 'Doctor profile not found.' })
    }

    const newStatus = req.body.isActive !== undefined ? Boolean(req.body.isActive) : !doctor.isActive
    doctor.isActive = newStatus
    await doctor.save()

    return sendSuccess(res, {
      message: `Doctor ${doctor.user?.name || ''} has been ${newStatus ? 'activated' : 'deactivated'}.`,
      data: {
        id: doctor._id,
        isActive: doctor.isActive,
      },
    })
  } catch (error) {
    next(error)
  }
}

/**
 * GET /api/doctors/me/profile
 * Logged-in doctor views their own doctor profile.
 */
export async function getMyDoctorProfile(req, res, next) {
  try {
    let doctor = await Doctor.findOne({ user: req.user._id }).populate('user', 'name email role')

    // If profile not yet created, auto-create initial doctor profile shell
    if (!doctor) {
      doctor = await Doctor.create({
        user: req.user._id,
        specialization: 'General Medicine',
        qualifications: ['MBBS'],
        experience: 1,
        consultationFee: 50,
        availability: {
          days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
          workingHours: { start: '09:00', end: '17:00' },
        },
        bio: 'Practicing physician at MediCare Connect.',
        isActive: true,
      })
      doctor = await Doctor.findById(doctor._id).populate('user', 'name email role')
    }

    return sendSuccess(res, {
      data: { doctor },
    })
  } catch (error) {
    next(error)
  }
}

/**
 * PUT /api/doctors/me/profile
 * Logged-in doctor updates permitted fields in their own profile.
 * Prohibited from updating isActive, role, or user identity.
 */
export async function updateMyDoctorProfile(req, res, next) {
  try {
    let doctor = await Doctor.findOne({ user: req.user._id })
    if (!doctor) {
      return sendError(res, {
        statusCode: 404,
        message: 'Doctor profile not found for this account.',
      })
    }

    const {
      bio,
      consultationFee,
      experience,
      qualifications,
      availability,
      specialization,
    } = req.body

    // Permitted field updates
    if (specialization && typeof specialization === 'string' && specialization.trim()) {
      doctor.specialization = specialization.trim()
    }

    if (bio !== undefined) {
      doctor.bio = String(bio).trim()
    }

    if (consultationFee !== undefined) {
      const fee = Number(consultationFee)
      if (isNaN(fee) || fee < 0) {
        return sendError(res, { statusCode: 400, message: 'Consultation fee must be non-negative.' })
      }
      doctor.consultationFee = fee
    }

    if (experience !== undefined) {
      const exp = Number(experience)
      if (isNaN(exp) || exp < 0) {
        return sendError(res, { statusCode: 400, message: 'Experience must be a non-negative number.' })
      }
      doctor.experience = exp
    }

    if (qualifications !== undefined) {
      const parsed = parseQualifications(qualifications)
      if (parsed.length > 0) {
        doctor.qualifications = parsed
      }
    }

    if (availability !== undefined && typeof availability === 'object') {
      doctor.availability = {
        days: Array.isArray(availability.days) ? availability.days : doctor.availability.days,
        workingHours: {
          start: availability.workingHours?.start || doctor.availability.workingHours?.start || '09:00',
          end: availability.workingHours?.end || doctor.availability.workingHours?.end || '17:00',
        },
      }
    }

    // Ignore or reject attempts to update isActive or user
    // doctor.isActive remains untouched

    await doctor.save()
    const updated = await Doctor.findById(doctor._id).populate('user', 'name email role')

    return sendSuccess(res, {
      message: 'Your doctor profile has been updated.',
      data: { doctor: updated },
    })
  } catch (error) {
    next(error)
  }
}
