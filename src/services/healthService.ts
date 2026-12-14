import { apiClient } from './apiClient'
import type { ApiHealth } from '../types/api'

export async function getApiHealth(): Promise<ApiHealth> {
  const response = await apiClient.get<ApiHealth>('/health')
  return response.data
}
