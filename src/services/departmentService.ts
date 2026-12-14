import { apiClient } from './apiClient'
import type { ApiResponse } from '../types/auth'
import type {
  Department,
  CreateDepartmentPayload,
  UpdateDepartmentPayload,
} from '../types/department'

export const departmentService = {
  /**
   * Fetch all hospital departments with doctor count and avg fee
   */
  async getDepartments(): Promise<Department[]> {
    const response = await apiClient.get<ApiResponse<{ departments: Department[]; total: number }>>(
      '/departments'
    )
    return response.data.data?.departments || []
  },

  /**
   * Create a new hospital department (Admin only)
   */
  async createDepartment(payload: CreateDepartmentPayload): Promise<Department> {
    const response = await apiClient.post<ApiResponse<{ department: Department }>>(
      '/departments',
      payload
    )
    if (!response.data.data?.department) {
      throw new Error(response.data.message || 'Failed to create department')
    }
    return response.data.data.department
  },

  /**
   * Update a department's details or status (Admin only)
   */
  async updateDepartment(
    id: string,
    payload: UpdateDepartmentPayload
  ): Promise<Department> {
    const response = await apiClient.patch<ApiResponse<{ department: Department }>>(
      `/departments/${id}`,
      payload
    )
    if (!response.data.data?.department) {
      throw new Error(response.data.message || 'Failed to update department')
    }
    return response.data.data.department
  },

  /**
   * Delete a department (Admin only)
   */
  async deleteDepartment(id: string): Promise<string> {
    const response = await apiClient.delete<ApiResponse<{ id: string }>>(
      `/departments/${id}`
    )
    return response.data.data?.id || id
  },
}
