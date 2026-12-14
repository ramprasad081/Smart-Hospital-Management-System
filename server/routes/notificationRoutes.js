import { Router } from 'express'
import mongoose from 'mongoose'
import { authenticate } from '../middleware/authMiddleware.js'
import { Notification } from '../models/notificationModel.js'
import { Appointment } from '../models/appointmentModel.js'
import { sendSuccess, sendError } from '../utils/apiResponse.js'
import { createNotification } from '../utils/notificationHelper.js'

const router = Router()

// All notification routes require authentication
router.use(authenticate)

/**
 * GET /api/notifications
 * Retrieve notifications for current user with optional filtering:
 * ?filter=all|unread|read
 */
router.get('/', async (req, res, next) => {
  try {
    const { filter = 'all', limit = 50 } = req.query
    const query = { recipient: req.user._id }

    if (filter === 'unread') {
      query.isRead = false
    } else if (filter === 'read') {
      query.isRead = true
    }

    const notifications = await Notification.find(query)
      .sort({ createdAt: -1 })
      .limit(Number(limit) || 50)

    const unreadCount = await Notification.countDocuments({
      recipient: req.user._id,
      isRead: false,
    })

    return sendSuccess(res, {
      message: 'Notifications retrieved successfully',
      data: {
        notifications,
        unreadCount,
        total: notifications.length,
      },
    })
  } catch (error) {
    next(error)
  }
})

/**
 * GET /api/notifications/unread-count
 * Quick lightweight query for header bell badge
 */
router.get('/unread-count', async (req, res, next) => {
  try {
    const unreadCount = await Notification.countDocuments({
      recipient: req.user._id,
      isRead: false,
    })

    return sendSuccess(res, {
      data: { unreadCount },
    })
  } catch (error) {
    next(error)
  }
})

/**
 * PATCH /api/notifications/:id/read
 * Mark a single notification as read
 */
router.patch('/:id/read', async (req, res, next) => {
  try {
    const { id } = req.params

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, { statusCode: 400, message: 'Invalid notification ID.' })
    }

    const notification = await Notification.findOne({
      _id: id,
      recipient: req.user._id,
    })

    if (!notification) {
      return sendError(res, { statusCode: 404, message: 'Notification not found.' })
    }

    notification.isRead = true
    await notification.save()

    return sendSuccess(res, {
      message: 'Notification marked as read',
      data: { notification },
    })
  } catch (error) {
    next(error)
  }
})

/**
 * PATCH /api/notifications/mark-all-read
 * Mark all notifications for the logged in user as read
 */
router.patch('/mark-all-read', async (req, res, next) => {
  try {
    const result = await Notification.updateMany(
      { recipient: req.user._id, isRead: false },
      { $set: { isRead: true } },
    )

    return sendSuccess(res, {
      message: `Marked ${result.modifiedCount || 0} notifications as read`,
      data: { modifiedCount: result.modifiedCount || 0 },
    })
  } catch (error) {
    next(error)
  }
})

/**
 * DELETE /api/notifications/clear-all
 * Clear / delete all notifications for the logged in user
 */
router.delete('/clear-all', async (req, res, next) => {
  try {
    const result = await Notification.deleteMany({ recipient: req.user._id })

    return sendSuccess(res, {
      message: `Cleared ${result.deletedCount || 0} notifications`,
      data: { deletedCount: result.deletedCount || 0 },
    })
  } catch (error) {
    next(error)
  }
})

/**
 * DELETE /api/notifications/:id
 * Delete a single notification
 */
router.delete('/:id', async (req, res, next) => {
  try {
    const { id } = req.params

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, { statusCode: 400, message: 'Invalid notification ID.' })
    }

    const result = await Notification.findOneAndDelete({
      _id: id,
      recipient: req.user._id,
    })

    if (!result) {
      return sendError(res, { statusCode: 404, message: 'Notification not found.' })
    }

    return sendSuccess(res, {
      message: 'Notification removed successfully',
      data: { id },
    })
  } catch (error) {
    next(error)
  }
})

/**
 * POST /api/notifications/generate-reminders
 * Scan upcoming active appointments within the next 7 days and generate reminders
 */
router.post('/generate-reminders', async (req, res, next) => {
  try {
    const today = new Date()
    const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`

    const upcomingAppointments = await Appointment.find({
      recipient: req.user._id,
      patient: req.user._id,
      date: { $gte: todayStr },
      status: { $in: ['Confirmed', 'Pending'] },
    }).populate({
      path: 'doctor',
      populate: { path: 'user', select: 'name' },
    })

    let remindersCreated = 0

    for (const apt of upcomingAppointments) {
      const doctorName = apt.doctor?.user?.name || apt.doctor?.name || 'Physician'
      // Check if reminder already generated
      const existingReminder = await Notification.findOne({
        recipient: req.user._id,
        relatedAppointment: apt._id,
        type: 'AppointmentReminder',
      })

      if (!existingReminder) {
        await createNotification({
          recipient: req.user._id,
          type: 'AppointmentReminder',
          title: 'Appointment Reminder',
          message: `Reminder: You have an upcoming consultation with Dr. ${doctorName} on ${apt.date} at ${apt.timeSlot}.`,
          relatedAppointment: apt._id,
          link: '/appointments',
          metadata: { date: apt.date, timeSlot: apt.timeSlot, doctorName },
        })
        remindersCreated++
      }
    }

    return sendSuccess(res, {
      message: `Generated ${remindersCreated} appointment reminders.`,
      data: { remindersCreated },
    })
  } catch (error) {
    next(error)
  }
})

export default router
