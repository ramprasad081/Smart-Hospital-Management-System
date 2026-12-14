import { apiClient } from './apiClient'
import type { ApiResponse } from '../types/auth'
import type {
  Notification,
  NotificationsResponse,
  NotificationFilters,
} from '../types/notification'

export const notificationService = {
  /**
   * Fetch current user's notifications
   */
  async getNotifications(filters: NotificationFilters = {}): Promise<NotificationsResponse> {
    const params = new URLSearchParams()
    if (filters.filter && filters.filter !== 'all') {
      params.append('filter', filters.filter)
    }
    if (filters.limit) {
      params.append('limit', String(filters.limit))
    }

    const response = await apiClient.get<ApiResponse<NotificationsResponse>>(
      `/notifications?${params.toString()}`,
    )
    return (
      response.data.data || {
        notifications: [],
        unreadCount: 0,
        total: 0,
      }
    )
  },

  /**
   * Fetch unread notification count
   */
  async getUnreadCount(): Promise<number> {
    const response = await apiClient.get<ApiResponse<{ unreadCount: number }>>(
      '/notifications/unread-count',
    )
    return response.data.data?.unreadCount || 0
  },

  /**
   * Mark a single notification as read
   */
  async markAsRead(id: string): Promise<Notification> {
    const response = await apiClient.patch<ApiResponse<{ notification: Notification }>>(
      `/notifications/${id}/read`,
    )
    if (!response.data.data?.notification) {
      throw new Error(response.data.message || 'Failed to mark notification as read')
    }
    return response.data.data.notification
  },

  /**
   * Mark all notifications as read
   */
  async markAllAsRead(): Promise<number> {
    const response = await apiClient.patch<ApiResponse<{ modifiedCount: number }>>(
      '/notifications/mark-all-read',
    )
    return response.data.data?.modifiedCount || 0
  },

  /**
   * Delete / clear all notifications
   */
  async clearAll(): Promise<number> {
    const response = await apiClient.delete<ApiResponse<{ deletedCount: number }>>(
      '/notifications/clear-all',
    )
    return response.data.data?.deletedCount || 0
  },

  /**
   * Delete a single notification
   */
  async deleteNotification(id: string): Promise<string> {
    const response = await apiClient.delete<ApiResponse<{ id: string }>>(`/notifications/${id}`)
    return response.data.data?.id || id
  },

  /**
   * Auto-generate reminders for upcoming appointments
   */
  async generateReminders(): Promise<number> {
    const response = await apiClient.post<ApiResponse<{ remindersCreated: number }>>(
      '/notifications/generate-reminders',
    )
    return response.data.data?.remindersCreated || 0
  },
}
