import { Notification } from '../models/notificationModel.js'

/**
 * Reusable helper to dispatch notifications asynchronously without blocking request handlers
 */
export async function createNotification({
  recipient,
  sender = null,
  type = 'General',
  title,
  message,
  link = '',
  relatedAppointment = null,
  relatedRecord = null,
  metadata = {},
}) {
  try {
    if (!recipient || !title || !message) {
      return null
    }

    const notification = await Notification.create({
      recipient,
      sender,
      type,
      title,
      message,
      link,
      relatedAppointment,
      relatedRecord,
      metadata,
    })

    return notification
  } catch (error) {
    console.error('[Notification Dispatch Error]', error.message)
    return null
  }
}
