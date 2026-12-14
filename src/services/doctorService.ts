import { apiClient } from './apiClient'
import type { ApiResponse } from '../types/auth'
import type {
  Doctor,
  DoctorFilters,
  PaginatedDoctorsResponse,
  CreateDoctorPayload,
  UpdateDoctorPayload,
  DoctorSelfUpdatePayload,
} from '../types/doctor'

export const doctorService = {
  /**
   * Fetch paginated doctors with search & filter
   */
  async getDoctors(filters: DoctorFilters = {}): Promise<PaginatedDoctorsResponse> {
    const params = new URLSearchParams()
    if (filters.search) params.append('search', filters.search)
    if (filters.specialization) params.append('specialization', filters.specialization)
    if (filters.page) params.append('page', String(filters.page))
    if (filters.limit) params.append('limit', String(filters.limit))
    if (filters.status) params.append('status', filters.status)

    const response = await apiClient.get<ApiResponse<PaginatedDoctorsResponse>>(
      `/doctors?${params.toString()}`,
    )

    if (!response.data.data) {
      throw new Error(response.data.message || 'Failed to fetch doctors')
    }

    return response.data.data
  },

  /**
   * Fetch distinct active specializations for filters
   */
  async getSpecializations(): Promise<string[]> {
    const response = await apiClient.get<ApiResponse<{ specializations: string[] }>>(
      '/doctors/specializations',
    )
    return response.data.data?.specializations || []
  },

  /**
   * Fetch single doctor profile by ID
   */
  async getDoctorById(id: string): Promise<Doctor> {
    const response = await apiClient.get<ApiResponse<{ doctor: Doctor }>>(`/doctors/${id}`)
    if (!response.data.data?.doctor) {
      throw new Error('Doctor profile not found')
    }
    return response.data.data.doctor
  },

  /**
   * Admin: Create new Doctor profile (and provision doctor User)
   */
  async createDoctor(payload: CreateDoctorPayload): Promise<Doctor> {
    const response = await apiClient.post<ApiResponse<{ doctor: Doctor }>>('/doctors', payload)
    if (!response.data.data?.doctor) {
      throw new Error(response.data.message || 'Failed to create doctor')
    }
    return response.data.data.doctor
  },

  /**
   * Admin: Update doctor profile
   */
  async updateDoctor(id: string, payload: UpdateDoctorPayload): Promise<Doctor> {
    const response = await apiClient.put<ApiResponse<{ doctor: Doctor }>>(
      `/doctors/${id}`,
      payload,
    )
    if (!response.data.data?.doctor) {
      throw new Error(response.data.message || 'Failed to update doctor')
    }
    return response.data.data.doctor
  },

  /**
   * Admin: Activate / Deactivate doctor profile
   */
  async toggleDoctorStatus(id: string, isActive?: boolean): Promise<{ id: string; isActive: boolean }> {
    const response = await apiClient.patch<ApiResponse<{ id: string; isActive: boolean }>>(
      `/doctors/${id}/status`,
      { isActive },
    )
    if (!response.data.data) {
      throw new Error(response.data.message || 'Failed to update doctor status')
    }
    return response.data.data
  },

  /**
   * Doctor: Fetch own profile
   */
  async getMyDoctorProfile(): Promise<Doctor> {
    const response = await apiClient.get<ApiResponse<{ doctor: Doctor }>>('/doctors/me/profile')
    if (!response.data.data?.doctor) {
      throw new Error('Failed to retrieve physician profile')
    }
    return response.data.data.doctor
  },

  /**
   * Doctor: Update permitted fields in own profile
   */
  async updateMyDoctorProfile(payload: DoctorSelfUpdatePayload): Promise<Doctor> {
    const response = await apiClient.put<ApiResponse<{ doctor: Doctor }>>(
      '/doctors/me/profile',
      payload,
    )
    if (!response.data.data?.doctor) {
      throw new Error(response.data.message || 'Failed to update profile')
    }
    return response.data.data.doctor
  },

  /**
   * Doctor: Fetch authorized patients who have appointments with this doctor
   */
  async getAuthorizedPatients(): Promise<any[]> {
    const response = await apiClient.get<ApiResponse<{ patients: any[] }>>('/doctor/patients')
    return response.data.data?.patients || []
  },

  /**
   * Doctor: Fetch medical records for authorized patient
   */
  async getPatientRecords(patientId: string): Promise<any[]> {
    const response = await apiClient.get<ApiResponse<{ records: any[] }>>(
      `/doctor/patients/${patientId}/records`,
    )
    return response.data.data?.records || []
  },

  /**
   * Doctor: Create clinical visit record for authorized patient
   */
  async createPatientRecord(patientId: string, payload: any): Promise<any> {
    const response = await apiClient.post<ApiResponse<{ record: any }>>(
      `/doctor/patients/${patientId}/records`,
      payload,
    )
    if (!response.data.data?.record) {
      throw new Error(response.data.message || 'Failed to file clinical record')
    }
    return response.data.data.record
  },

  /**
   * Doctor: Update clinical record authored by this doctor
   */
  async updatePatientRecord(recordId: string, payload: any): Promise<any> {
    const response = await apiClient.put<ApiResponse<{ record: any }>>(
      `/doctor/records/${recordId}`,
      payload,
    )
    if (!response.data.data?.record) {
      throw new Error(response.data.message || 'Failed to update record')
    }
    return response.data.data.record
  },
}
