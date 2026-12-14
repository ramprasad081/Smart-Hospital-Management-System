import { apiClient } from './apiClient'
import type { ApiResponse, User } from '../types/auth'
import type { Appointment } from '../types/appointment'

export interface AdminUserQueryParams {
  page?: number
  limit?: number
  role?: string
  status?: 'active' | 'inactive' | 'all' | ''
  search?: string
}

export interface AdminUsersResponse {
  users: Array<User & { _id?: string }>
  pagination: {
    total: number
    page: number
    limit: number
    totalPages: number
  }
}

export interface AdminAppointmentQueryParams {
  page?: number
  limit?: number
  status?: string
  date?: string
  doctorId?: string
  patientId?: string
  search?: string
}

export interface AdminAppointmentsResponse {
  appointments: Appointment[]
  pagination: {
    total: number
    page: number
    limit: number
    totalPages: number
  }
}

export const adminService = {
  /**
   * Fetch paginated and filtered users list
   */
  async getUsers(params: AdminUserQueryParams = {}): Promise<AdminUsersResponse> {
    const searchParams = new URLSearchParams()
    if (params.page) searchParams.append('page', String(params.page))
    if (params.limit) searchParams.append('limit', String(params.limit))
    if (params.role) searchParams.append('role', params.role)
    if (params.status && params.status !== 'all') searchParams.append('status', params.status)
    if (params.search) searchParams.append('search', params.search)

    const query = searchParams.toString()
    const url = `/admin/users${query ? `?${query}` : ''}`
    const response = await apiClient.get<ApiResponse<AdminUsersResponse>>(url)

    if (!response.data.data) {
      throw new Error(response.data.message || 'Failed to retrieve users')
    }

    return response.data.data
  },

  /**
   * Activate or deactivate a user account
   */
  async toggleUserStatus(userId: string, isActive: boolean): Promise<User> {
    const response = await apiClient.patch<ApiResponse<{ user: User }>>(
      `/admin/users/${userId}/status`,
      { isActive },
    )

    if (!response.data.data?.user) {
      throw new Error(response.data.message || 'Failed to update user status')
    }

    return response.data.data.user
  },

  /**
   * Provision a new account
   */
  async provisionUser(payload: {
    name: string
    email: string
    password: string
    role: string
  }): Promise<User> {
    const response = await apiClient.post<ApiResponse<{ user: User }>>('/admin/users', payload)
    if (!response.data.data?.user) {
      throw new Error(response.data.message || 'Failed to provision user')
    }
    return response.data.data.user
  },

  /**
   * Fetch hospital-wide appointments with multi-criteria filters
   */
  async getAppointments(
    params: AdminAppointmentQueryParams = {},
  ): Promise<AdminAppointmentsResponse> {
    const searchParams = new URLSearchParams()
    if (params.page) searchParams.append('page', String(params.page))
    if (params.limit) searchParams.append('limit', String(params.limit))
    if (params.status) searchParams.append('status', params.status)
    if (params.date) searchParams.append('date', params.date)
    if (params.doctorId) searchParams.append('doctorId', params.doctorId)
    if (params.patientId) searchParams.append('patientId', params.patientId)
    if (params.search) searchParams.append('search', params.search)

    const query = searchParams.toString()
    const url = `/admin/appointments${query ? `?${query}` : ''}`
    const response = await apiClient.get<ApiResponse<AdminAppointmentsResponse>>(url)

    if (!response.data.data) {
      throw new Error(response.data.message || 'Failed to retrieve appointments')
    }

    return response.data.data
  },

  /**
   * Cancel an appointment administratively
   */
  async cancelAppointment(appointmentId: string, reason?: string): Promise<Appointment> {
    const response = await apiClient.patch<ApiResponse<{ appointment: Appointment }>>(
      `/admin/appointments/${appointmentId}/cancel`,
      { reason },
    )

    if (!response.data.data?.appointment) {
      throw new Error(response.data.message || 'Failed to cancel appointment')
    }

    return response.data.data.appointment
  },

  /**
   * Fetch dedicated hospital revenue and finance reports
   */
  async getRevenueReports(range: string = 'all') {
    const response = await apiClient.get<
      ApiResponse<{
        totalRevenue: number
        pendingRevenue: number
        topDoctors: Array<{ doctorName: string; earnings: number }>
        departmentReports: Array<{ department: string; revenue: number }>
        invoiceCount: number
      }>
    >(`/admin/revenue?range=${range}`)

    if (!response.data.data) {
      throw new Error(response.data.message || 'Failed to retrieve revenue reports')
    }

    return response.data.data
  },
}
