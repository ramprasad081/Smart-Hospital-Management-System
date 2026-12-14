import mongoose from 'mongoose'
import { Appointment } from '../models/appointmentModel.js'
import { Doctor } from '../models/doctorModel.js'
import { sendSuccess, sendError } from '../utils/apiResponse.js'
import { createNotification } from '../utils/notificationHelper.js'

const DAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
]

/**
 * Helper to get today's date formatted as YYYY-MM-DD in local time
 */
function getTodayDateString() {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * Safely parse timeSlot string into { hour, minute } in 24-hour format
 * Supports '09:00', '09:00 AM', '14:30', '02:30 PM'
 */
function parseTimeSlot(slotStr) {
  if (!slotStr || typeof slotStr !== 'string') return { hour: 0, minute: 0 }
  const clean = slotStr.trim()
  const match = clean.match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i)
  if (!match) return { hour: 0, minute: 0 }
  let hour = parseInt(match[1], 10)
  const minute = parseInt(match[2], 10)
  const meridiem = match[3] ? match[3].toUpperCase() : null
  if (meridiem === 'PM' && hour < 12) hour += 12
  if (meridiem === 'AM' && hour === 12) hour = 0
  return { hour, minute }
}

/**
 * Generate hourly slot list between start and end hours (HH:mm)
 */
function generateHourlySlots(start = '09:00', end = '17:00') {
  const [startHour] = start.split(':').map(Number)
  const [endHour] = end.split(':').map(Number)

  const slots = []
  for (let h = startHour; h < endHour; h++) {
    // Exclude lunch break at 13:00 if span is wide
    if (h === 13 && endHour - startHour >= 6) {
      continue
    }
    slots.push(`${String(h).padStart(2, '0')}:00`)
  }
  return slots
}

/**
 * GET /api/appointments/available-slots
 * Query: doctorId, date (YYYY-MM-DD)
 */
export async function getAvailableSlots(req, res, next) {
  try {
    const { doctorId, date } = req.query

    if (!doctorId || !mongoose.Types.ObjectId.isValid(doctorId)) {
      return sendError(res, { statusCode: 400, message: 'Valid doctorId is required.' })
    }

    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return sendError(res, { statusCode: 400, message: 'Date must be formatted as YYYY-MM-DD.' })
    }

    const todayStr = getTodayDateString()
    if (date < todayStr) {
      return sendError(res, {
        statusCode: 400,
        message: 'Cannot view or book available slots for past dates.',
      })
    }

    const doctor = await Doctor.findById(doctorId).populate('user', 'name')
    if (!doctor || !doctor.isActive) {
      return sendError(res, {
        statusCode: 404,
        message: 'Doctor profile not found or is currently inactive.',
      })
    }

    // Determine day of week
    const dateObj = new Date(`${date}T00:00:00`)
    const dayName = DAY_NAMES[dateObj.getDay()]

    const availableDays = doctor.availability?.days || [
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
    ]

    if (!availableDays.includes(dayName)) {
      return sendSuccess(res, {
        message: `Dr. ${doctor.user?.name || ''} does not practice on ${dayName}s.`,
        data: {
          doctorId,
          date,
          dayName,
          isDoctorWorkingDay: false,
          slots: [],
        },
      })
    }

    const startHour = doctor.availability?.workingHours?.start || '09:00'
    const endHour = doctor.availability?.workingHours?.end || '17:00'
    const allSlots = generateHourlySlots(startHour, endHour)

    // Retrieve active bookings for this doctor on this date
    const bookedAppointments = await Appointment.find({
      doctor: doctorId,
      date,
      status: { $in: ['Pending', 'Confirmed'] },
    }).select('timeSlot status')

    const bookedSlotSet = new Set(bookedAppointments.map((a) => a.timeSlot))

    // If viewing today, filter out times that have already elapsed
    const now = new Date()
    const currentHour = now.getHours()
    const currentMinute = now.getMinutes()

    const slots = allSlots.map((slot) => {
      const { hour: slotHour, minute: slotMinute } = parseTimeSlot(slot)
      const isPastToday =
        date === todayStr &&
        (slotHour < currentHour || (slotHour === currentHour && slotMinute <= currentMinute))

      const isBooked = bookedSlotSet.has(slot)
      return {
        timeSlot: slot,
        isAvailable: !isBooked && !isPastToday,
        reasonUnavailable: isBooked
          ? 'Slot already booked'
          : isPastToday
            ? 'Time has already passed'
            : null,
      }
    })

    return sendSuccess(res, {
      data: {
        doctorId,
        doctorName: doctor.user?.name,
        date,
        dayName,
        isDoctorWorkingDay: true,
        workingHours: { start: startHour, end: endHour },
        slots,
      },
    })
  } catch (error) {
    next(error)
  }
}

/**
 * POST /api/appointments
 * Patient creates a new appointment request
 */
export async function createAppointment(req, res, next) {
  try {
    const { doctorId, date, timeSlot, reason } = req.body

    // 1. Validation of inputs
    if (!doctorId || !mongoose.Types.ObjectId.isValid(doctorId)) {
      return sendError(res, { statusCode: 400, message: 'Valid doctorId is required.' })
    }

    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return sendError(res, {
        statusCode: 400,
        message: 'Appointment date must be formatted as YYYY-MM-DD.',
      })
    }

    if (!timeSlot || typeof timeSlot !== 'string' || !timeSlot.trim()) {
      return sendError(res, { statusCode: 400, message: 'Time slot is required.' })
    }

    if (!reason || typeof reason !== 'string' || reason.trim().length < 3) {
      return sendError(res, {
        statusCode: 400,
        message: 'Appointment reason is required and must be at least 3 characters.',
      })
    }

    // 2. Prevent booking in the past (Requirement 8)
    const todayStr = getTodayDateString()
    if (date < todayStr) {
      return sendError(res, {
        statusCode: 400,
        message: 'Cannot schedule an appointment for a past date.',
      })
    }

    // If date is today, check if timeSlot has passed
    const now = new Date()
    const { hour: slotHour, minute: slotMinute } = parseTimeSlot(timeSlot)
    if (
      date === todayStr &&
      (slotHour < now.getHours() ||
        (slotHour === now.getHours() && slotMinute <= now.getMinutes()))
    ) {
      return sendError(res, {
        statusCode: 400,
        message: 'The selected time slot has already passed for today.',
      })
    }

    // 3. Verify Doctor exists and is active
    const doctor = await Doctor.findById(doctorId).populate('user', 'name email')
    if (!doctor || !doctor.isActive) {
      return sendError(res, {
        statusCode: 404,
        message: 'Doctor profile not found or is currently inactive.',
      })
    }

    // 4. Verify Doctor practices on this day of week
    const dateObj = new Date(`${date}T00:00:00`)
    const dayName = DAY_NAMES[dateObj.getDay()]
    const availableDays = doctor.availability?.days || [
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
    ]

    if (!availableDays.includes(dayName)) {
      return sendError(res, {
        statusCode: 400,
        message: `Dr. ${doctor.user?.name || ''} does not practice on ${dayName}s.`,
      })
    }

    // 5. Pre-check for duplicate slot booking
    const existing = await Appointment.findOne({
      doctor: doctorId,
      date,
      timeSlot: timeSlot.trim(),
      status: { $in: ['Pending', 'Confirmed'] },
    })

    if (existing) {
      return sendError(res, {
        statusCode: 409,
        message:
          'This doctor already has an active appointment at the requested date and time slot. Please select another slot.',
      })
    }

    // 6. Safe server-side concurrency handling (Requirement 6 & 9)
    // The MongoDB partial unique index enforces atomic collision detection
    let appointment
    try {
      appointment = await Appointment.create({
        patient: req.user._id,
        doctor: doctorId,
        date,
        timeSlot: timeSlot.trim(),
        reason: reason.trim(),
        status: 'Pending',
      })
    } catch (dbErr) {
      if (dbErr.code === 11000) {
        return sendError(res, {
          statusCode: 409,
          message:
            'A conflicting booking was just completed for this slot. Please select another time slot.',
        })
      }
      throw dbErr
    }

    const populated = await Appointment.findById(appointment._id)
      .populate('patient', 'name email')
      .populate({
        path: 'doctor',
        populate: { path: 'user', select: 'name email' },
      })

    // Dispatch real-time notifications
    const docName = populated?.doctor?.user?.name || doctor.user?.name || 'Physician'
    createNotification({
      recipient: req.user._id,
      type: 'General',
      title: 'Appointment Request Submitted',
      message: `Your appointment request with Dr. ${docName} for ${date} at ${timeSlot} is awaiting approval.`,
      relatedAppointment: appointment._id,
      link: '/appointments',
      metadata: { date, timeSlot, doctorName: docName },
    })

    if (doctor.user?._id) {
      createNotification({
        recipient: doctor.user._id,
        sender: req.user._id,
        type: 'General',
        title: 'New Appointment Request',
        message: `${req.user.name} requested an appointment for ${date} at ${timeSlot}.`,
        relatedAppointment: appointment._id,
        link: '/doctor/dashboard',
        metadata: { date, timeSlot, patientName: req.user.name },
      })
    }

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Appointment booked successfully. Status is Pending confirmation.',
      data: { appointment: populated },
    })
  } catch (error) {
    next(error)
  }
}

/**
 * GET /api/appointments/my
 * View current user's appointment history and active bookings.
 * Patients see their own appointments; Doctors see their own schedule.
 */
export async function getMyAppointments(req, res, next) {
  try {
    const { status, date } = req.query
    const query = {}

    if (status && ['Pending', 'Confirmed', 'Rejected', 'Cancelled', 'Completed'].includes(status)) {
      query.status = status
    }

    if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
      query.date = date
    }

    if (req.user.role === 'patient') {
      // Restrict access strictly to own appointments (Requirement 13)
      query.patient = req.user._id
    } else if (req.user.role === 'doctor') {
      // Find doctor profile corresponding to this doctor user
      const doctorProfile = await Doctor.findOne({ user: req.user._id })
      if (!doctorProfile) {
        return sendSuccess(res, {
          data: { appointments: [] },
        })
      }
      query.doctor = doctorProfile._id
    } else if (req.user.role !== 'admin') {
      return sendError(res, { statusCode: 403, message: 'Unauthorized role.' })
    }

    const appointments = await Appointment.find(query)
      .populate('patient', 'name email')
      .populate({
        path: 'doctor',
        populate: { path: 'user', select: 'name email' },
      })
      .sort({ date: 1, timeSlot: 1 })

    return sendSuccess(res, {
      message: 'Appointments retrieved successfully',
      data: { appointments },
    })
  } catch (error) {
    next(error)
  }
}

/**
 * GET /api/appointments/:id
 * Retrieve a single appointment with ownership verification (Requirement 13)
 */
export async function getAppointmentById(req, res, next) {
  try {
    const { id } = req.params

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, { statusCode: 400, message: 'Invalid appointment ID format.' })
    }

    const appointment = await Appointment.findById(id)
      .populate('patient', 'name email')
      .populate({
        path: 'doctor',
        populate: { path: 'user', select: 'name email' },
      })

    if (!appointment) {
      return sendError(res, { statusCode: 404, message: 'Appointment not found.' })
    }

    // Ownership check (Requirement 13)
    const isAdmin = req.user.role === 'admin'
    const isPatientOwner = appointment.patient._id.equals(req.user._id)
    const isDoctorOwner =
      appointment.doctor?.user && appointment.doctor.user._id.equals(req.user._id)

    if (!isAdmin && !isPatientOwner && !isDoctorOwner) {
      return sendError(res, {
        statusCode: 403,
        message: 'Forbidden: You do not have permission to view this appointment.',
      })
    }

    return sendSuccess(res, {
      data: { appointment },
    })
  } catch (error) {
    next(error)
  }
}

/**
 * PATCH /api/appointments/:id/status
 * Transition appointment status with state-machine & ownership rules
 */
export async function updateAppointmentStatus(req, res, next) {
  try {
    const { id } = req.params
    const { status: targetStatus, notes = '' } = req.body

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, { statusCode: 400, message: 'Invalid appointment ID format.' })
    }

    const validStatuses = ['Confirmed', 'Rejected', 'Cancelled', 'Completed']
    if (!targetStatus || !validStatuses.includes(targetStatus)) {
      return sendError(res, {
        statusCode: 400,
        message: `Invalid status. Must be one of: ${validStatuses.join(', ')}.`,
      })
    }

    const appointment = await Appointment.findById(id)
      .populate('patient', 'name email')
      .populate({
        path: 'doctor',
        populate: { path: 'user', select: 'name email' },
      })

    if (!appointment) {
      return sendError(res, { statusCode: 404, message: 'Appointment not found.' })
    }

    const currentStatus = appointment.status
    const isAdmin = req.user.role === 'admin'
    const isPatientOwner = appointment.patient._id.equals(req.user._id)
    const isDoctorOwner =
      appointment.doctor?.user && appointment.doctor.user._id.equals(req.user._id)

    // Verify ownership
    if (!isAdmin && !isPatientOwner && !isDoctorOwner) {
      return sendError(res, {
        statusCode: 403,
        message: 'Forbidden: You do not have permission to modify this appointment.',
      })
    }

    // Terminal statuses cannot be transitioned
    if (['Cancelled', 'Rejected', 'Completed'].includes(currentStatus)) {
      return sendError(res, {
        statusCode: 400,
        message: `Cannot change status of an appointment that is already ${currentStatus}.`,
      })
    }

    // Role-specific transition rules (Requirements 4, 5, 7)
    if (isPatientOwner && !isAdmin && !isDoctorOwner) {
      // Patients can ONLY cancel eligible bookings (Requirement 5)
      if (targetStatus !== 'Cancelled') {
        return sendError(res, {
          statusCode: 403,
          message: 'Patients are only permitted to cancel their appointments.',
        })
      }
    }

    if (isDoctorOwner && !isAdmin) {
      // Doctors can confirm or reject pending requests, or complete confirmed ones (Requirement 4)
      if (currentStatus === 'Pending' && !['Confirmed', 'Rejected'].includes(targetStatus)) {
        return sendError(res, {
          statusCode: 400,
          message: 'From Pending status, a doctor can only Confirm or Reject.',
        })
      }
      if (currentStatus === 'Confirmed' && !['Completed', 'Cancelled'].includes(targetStatus)) {
        return sendError(res, {
          statusCode: 400,
          message: 'From Confirmed status, a doctor can only Mark Completed or Cancel.',
        })
      }
    }

    // Apply status update
    appointment.status = targetStatus
    if (notes && typeof notes === 'string') {
      appointment.notes = notes.trim()
    }
    await appointment.save()

    // Dispatch notification triggers based on target status
    const docName = appointment.doctor?.user?.name || appointment.doctor?.name || 'Physician'
    if (targetStatus === 'Confirmed') {
      createNotification({
        recipient: appointment.patient._id,
        sender: req.user._id,
        type: 'AppointmentConfirmed',
        title: 'Appointment Confirmed',
        message: `Your appointment with Dr. ${docName} on ${appointment.date} is confirmed.`,
        relatedAppointment: appointment._id,
        link: '/appointments',
        metadata: { date: appointment.date, timeSlot: appointment.timeSlot, doctorName: docName },
      })
    } else if (targetStatus === 'Cancelled') {
      const recipientId = isDoctorOwner
        ? appointment.patient._id
        : appointment.doctor?.user?._id || appointment.doctor?.user
      if (recipientId) {
        createNotification({
          recipient: recipientId,
          sender: req.user._id,
          type: 'AppointmentCancelled',
          title: 'Appointment Cancelled',
          message: `Your appointment with Dr. ${docName} on ${appointment.date} was cancelled.${notes ? ` Reason: ${notes}` : ''}`,
          relatedAppointment: appointment._id,
          link: '/appointments',
          metadata: { date: appointment.date, doctorName: docName, notes },
        })
      }
    } else if (targetStatus === 'Completed') {
      createNotification({
        recipient: appointment.patient._id,
        sender: req.user._id,
        type: 'VisitCompleted',
        title: 'Visit Completed',
        message: `Your session with Dr. ${docName} is finished. You can now view your summary.`,
        relatedAppointment: appointment._id,
        link: '/patient/medical-records',
        metadata: { date: appointment.date, doctorName: docName },
      })
    }

    return sendSuccess(res, {
      message: `Appointment status updated to ${targetStatus}.`,
      data: { appointment },
    })
  } catch (error) {
    next(error)
  }
}

/**
 * PATCH /api/appointments/:id/reschedule
 * Reschedule appointment to a new date and time slot.
 * Enforces ownership, past-date prevention, doctor availability, and double-booking concurrency.
 */
export async function rescheduleAppointment(req, res, next) {
  try {
    const { id } = req.params
    const { date: newDate, timeSlot: newTimeSlot, reason } = req.body

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, { statusCode: 400, message: 'Invalid appointment ID format.' })
    }

    if (!newDate || !/^\d{4}-\d{2}-\d{2}$/.test(newDate)) {
      return sendError(res, {
        statusCode: 400,
        message: 'New appointment date must be formatted as YYYY-MM-DD.',
      })
    }

    if (!newTimeSlot || typeof newTimeSlot !== 'string' || !newTimeSlot.trim()) {
      return sendError(res, { statusCode: 400, message: 'New time slot is required.' })
    }

    const todayStr = getTodayDateString()
    if (newDate < todayStr) {
      return sendError(res, {
        statusCode: 400,
        message: 'Cannot reschedule to a past date.',
      })
    }

    const now = new Date()
    const { hour: slotHour, minute: slotMinute } = parseTimeSlot(newTimeSlot)
    if (
      newDate === todayStr &&
      (slotHour < now.getHours() ||
        (slotHour === now.getHours() && slotMinute <= now.getMinutes()))
    ) {
      return sendError(res, {
        statusCode: 400,
        message: 'The selected time slot has already passed for today.',
      })
    }

    const appointment = await Appointment.findById(id)
      .populate('patient', 'name email')
      .populate({
        path: 'doctor',
        populate: { path: 'user', select: 'name email' },
      })

    if (!appointment) {
      return sendError(res, { statusCode: 404, message: 'Appointment not found.' })
    }

    const isAdmin = req.user.role === 'admin'
    const isPatientOwner = appointment.patient._id.equals(req.user._id)
    const isDoctorOwner =
      appointment.doctor?.user && appointment.doctor.user._id.equals(req.user._id)

    if (!isAdmin && !isPatientOwner && !isDoctorOwner) {
      return sendError(res, {
        statusCode: 403,
        message: 'Forbidden: You do not have permission to reschedule this appointment.',
      })
    }

    if (['Cancelled', 'Completed', 'Rejected'].includes(appointment.status)) {
      return sendError(res, {
        statusCode: 400,
        message: `Cannot reschedule an appointment that is already ${appointment.status}.`,
      })
    }

    const doctor = await Doctor.findById(appointment.doctor._id).populate('user', 'name')
    if (!doctor || !doctor.isActive) {
      return sendError(res, {
        statusCode: 404,
        message: 'Doctor profile not found or doctor is currently inactive.',
      })
    }

    const dateObj = new Date(`${newDate}T00:00:00`)
    const dayName = DAY_NAMES[dateObj.getDay()]
    const availableDays = doctor.availability?.days || [
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
    ]

    if (!availableDays.includes(dayName)) {
      return sendError(res, {
        statusCode: 400,
        message: `Dr. ${doctor.user?.name || ''} does not practice on ${dayName}s.`,
      })
    }

    // Double-booking check: ensure another appointment does not occupy this slot
    const conflicting = await Appointment.findOne({
      _id: { $ne: appointment._id },
      doctor: appointment.doctor._id,
      date: newDate,
      timeSlot: newTimeSlot.trim(),
      status: { $in: ['Pending', 'Confirmed'] },
    })

    if (conflicting) {
      return sendError(res, {
        statusCode: 409,
        message:
          'This doctor already has an active appointment at the requested date and time slot. Please select another slot.',
      })
    }

    const oldDate = appointment.date
    const oldSlot = appointment.timeSlot

    appointment.date = newDate
    appointment.timeSlot = newTimeSlot.trim()
    if (reason && typeof reason === 'string' && reason.trim().length >= 3) {
      appointment.reason = reason.trim()
    }

    appointment.notes = `Rescheduled from ${oldDate} ${oldSlot} to ${newDate} ${newTimeSlot.trim()}${
      appointment.notes ? `; ${appointment.notes}` : ''
    }`

    // Reset status to Pending for reconfirmation if patient reschedules
    if (req.user.role === 'patient') {
      appointment.status = 'Pending'
    }

    try {
      await appointment.save()
    } catch (dbErr) {
      if (dbErr.code === 11000) {
        return sendError(res, {
          statusCode: 409,
          message:
            'A conflicting booking was just completed for this slot. Please select another time slot.',
        })
      }
      throw dbErr
    }

    const updated = await Appointment.findById(appointment._id)
      .populate('patient', 'name email')
      .populate({
        path: 'doctor',
        populate: { path: 'user', select: 'name email' },
      })

    // Notify patient of rescheduled appointment
    const docName = updated?.doctor?.user?.name || doctor.user?.name || 'Physician'
    createNotification({
      recipient: appointment.patient._id,
      sender: req.user._id,
      type: 'AppointmentRescheduled',
      title: 'Appointment Rescheduled',
      message: `Your appointment with Dr. ${docName} has been rescheduled to ${newDate} at ${newTimeSlot.trim()}.`,
      relatedAppointment: appointment._id,
      link: '/appointments',
      metadata: { date: newDate, timeSlot: newTimeSlot.trim(), doctorName: docName },
    })

    return sendSuccess(res, {
      message: `Appointment successfully rescheduled to ${newDate} at ${newTimeSlot.trim()}.`,
      data: { appointment: updated },
    })
  } catch (error) {
    next(error)
  }
}
