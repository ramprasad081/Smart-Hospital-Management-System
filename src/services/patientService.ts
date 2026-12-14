import { apiClient } from './apiClient'
import type { ApiResponse } from '../types/auth'
import type {
  PatientProfile,
  UpdatePatientProfilePayload,
  MedicalRecord,
  CreateMedicalRecordPayload,
} from '../types/patient'

export const patientService = {
  /**
   * Fetch current patient's detailed profile
   */
  async getProfile(): Promise<PatientProfile> {
    const response = await apiClient.get<ApiResponse<{ profile: PatientProfile }>>(
      '/patient/profile',
    )
    if (!response.data.data?.profile) {
      throw new Error(response.data.message || 'Failed to fetch patient profile')
    }
    return response.data.data.profile
  },

  /**
   * Update permitted patient profile details
   */
  async updateProfile(payload: UpdatePatientProfilePayload): Promise<PatientProfile> {
    const response = await apiClient.put<ApiResponse<{ profile: PatientProfile }>>(
      '/patient/profile',
      payload,
    )
    if (!response.data.data?.profile) {
      throw new Error(response.data.message || 'Failed to update profile')
    }
    return response.data.data.profile
  },

  /**
   * Fetch medical records belonging to the logged-in patient
   */
  async getMedicalRecords(type?: string): Promise<MedicalRecord[]> {
    const params = new URLSearchParams()
    if (type) params.append('type', type)

    const response = await apiClient.get<ApiResponse<{ records: MedicalRecord[] }>>(
      `/patient/medical-records?${params.toString()}`,
    )
    return response.data.data?.records || []
  },

  /**
   * Add a personal medical record or outside lab report
   */
  async createMedicalRecord(payload: CreateMedicalRecordPayload): Promise<MedicalRecord> {
    const response = await apiClient.post<ApiResponse<{ record: MedicalRecord }>>(
      '/patient/medical-records',
      payload,
    )
    if (!response.data.data?.record) {
      throw new Error(response.data.message || 'Failed to create medical record')
    }
    return response.data.data.record
  },
}
