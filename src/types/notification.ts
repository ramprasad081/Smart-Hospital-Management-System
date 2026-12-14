export type NotificationType =
  | 'AppointmentConfirmed'
  | 'AppointmentReminder'
  | 'DoctorApproval'
  | 'AppointmentCancelled'
  | 'AppointmentRescheduled'
  | 'VisitCompleted'
  | 'NewMedicalReport'
  | 'General'

export interface Notification {
  _id: string
  id?: string
  recipient: string
  sender?: string
  type: NotificationType
  title: string
  message: string
  isRead: boolean
  link?: string
  relatedAppointment?: string
  relatedRecord?: string
  metadata?: Record<string, unknown>
  createdAt: string
  updatedAt: string
}

export interface NotificationsResponse {
  notifications: Notification[]
  unreadCount: number
  total: number
}

export interface NotificationFilters {
  filter?: 'all' | 'unread' | 'read'
  limit?: number
}
