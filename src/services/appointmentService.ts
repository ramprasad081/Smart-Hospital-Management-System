import { apiClient } from './apiClient'
import type { ApiResponse } from '../types/auth'
import type {
  Appointment,
  AppointmentFilters,
  AvailableSlotsData,
  CreateAppointmentPayload,
  RescheduleAppointmentPayload,
  UpdateAppointmentStatusPayload,
} from '../types/appointment'

export const appointmentService = {
  /**
   * Get available slots for a doctor on a specific date
   */
  async getAvailableSlots(doctorId: string, date: string): Promise<AvailableSlotsData> {
    const response = await apiClient.get<ApiResponse<AvailableSlotsData>>(
      `/appointments/available-slots?doctorId=${encodeURIComponent(doctorId)}&date=${encodeURIComponent(date)}`,
    )
    if (!response.data.data) {
      throw new Error(response.data.message || 'Failed to fetch available slots')
    }
    return response.data.data
  },

  /**
   * Create / book a new appointment
   */
  async createAppointment(payload: CreateAppointmentPayload): Promise<Appointment> {
    const response = await apiClient.post<ApiResponse<{ appointment: Appointment }>>(
      '/appointments',
      payload,
    )
    if (!response.data.data?.appointment) {
      throw new Error(response.data.message || 'Failed to book appointment')
    }
    return response.data.data.appointment
  },

  /**
   * Fetch current user's appointment history
   */
  async getMyAppointments(filters: AppointmentFilters = {}): Promise<Appointment[]> {
    const params = new URLSearchParams()
    if (filters.status) params.append('status', filters.status)
    if (filters.date) params.append('date', filters.date)

    const response = await apiClient.get<ApiResponse<{ appointments: Appointment[] }>>(
      `/appointments/my?${params.toString()}`,
    )
    return response.data.data?.appointments || []
  },

  /**
   * Fetch single appointment by ID
   */
  async getAppointmentById(id: string): Promise<Appointment> {
    const response = await apiClient.get<ApiResponse<{ appointment: Appointment }>>(
      `/appointments/${id}`,
    )
    if (!response.data.data?.appointment) {
      throw new Error('Appointment not found')
    }
    return response.data.data.appointment
  },

  /**
   * Update status of an appointment (Confirm, Reject, Cancel, Complete)
   */
  async updateAppointmentStatus(
    id: string,
    payload: UpdateAppointmentStatusPayload,
  ): Promise<Appointment> {
    const response = await apiClient.patch<ApiResponse<{ appointment: Appointment }>>(
      `/appointments/${id}/status`,
      payload,
    )
    if (!response.data.data?.appointment) {
      throw new Error(response.data.message || 'Failed to update appointment status')
    }
    return response.data.data.appointment
  },

  /**
   * Reschedule appointment date and time slot
   */
  async rescheduleAppointment(
    id: string,
    payload: RescheduleAppointmentPayload,
  ): Promise<Appointment> {
    const response = await apiClient.patch<ApiResponse<{ appointment: Appointment }>>(
      `/appointments/${id}/reschedule`,
      payload,
    )
    if (!response.data.data?.appointment) {
      throw new Error(response.data.message || 'Failed to reschedule appointment')
    }
    return response.data.data.appointment
  },

  /**
   * Cancel an appointment
   */
  async cancelAppointment(id: string, notes?: string): Promise<Appointment> {
    return this.updateAppointmentStatus(id, {
      status: 'Cancelled',
      notes: notes || 'Cancelled by patient',
    })
  },
}
