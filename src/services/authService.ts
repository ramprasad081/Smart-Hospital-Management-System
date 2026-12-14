import { apiClient, AUTH_TOKEN_KEY } from './apiClient'
import type {
  ApiResponse,
  AuthResponse,
  LoginCredentials,
  RegisterCredentials,
  User,
  PatientDashboardData,
  DoctorDashboardData,
  AdminDashboardData,
} from '../types/auth'

export const authService = {
  /**
   * Register a new patient account
   */
  async register(credentials: RegisterCredentials): Promise<AuthResponse> {
    const response = await apiClient.post<ApiResponse<AuthResponse>>(
      '/auth/register',
      {
        name: credentials.name,
        email: credentials.email,
        password: credentials.password,
        role: 'patient',
      },
    )

    if (!response.data.data) {
      throw new Error(response.data.message || 'Registration failed')
    }

    const authData = response.data.data
    localStorage.setItem(AUTH_TOKEN_KEY, authData.token)
    return authData
  },

  /**
   * Login with email and password
   */
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    const response = await apiClient.post<ApiResponse<AuthResponse>>(
      '/auth/login',
      credentials,
    )

    if (!response.data.data) {
      throw new Error(response.data.message || 'Login failed')
    }

    const authData = response.data.data
    localStorage.setItem(AUTH_TOKEN_KEY, authData.token)
    return authData
  },

  /**
   * Fetch current authenticated user from /auth/me
   */
  async getMe(): Promise<User> {
    const response = await apiClient.get<ApiResponse<{ user: User }>>('/auth/me')
    if (!response.data.data?.user) {
      throw new Error('Failed to retrieve user profile')
    }
    return response.data.data.user
  },

  /**
   * Safe logout: notify backend and clear client token
   */
  async logout(): Promise<void> {
    try {
      await apiClient.post('/auth/logout')
    } catch {
      // Ignore network errors on logout
    } finally {
      localStorage.removeItem(AUTH_TOKEN_KEY)
    }
  },

  /**
   * Fetch patient portal dashboard data
   */
  async getPatientDashboard(): Promise<PatientDashboardData> {
    const response = await apiClient.get<ApiResponse<PatientDashboardData>>('/patient/dashboard')
    if (!response.data.data) {
      throw new Error('No patient dashboard data received')
    }
    return response.data.data
  },

  /**
   * Fetch doctor workspace dashboard data
   */
  async getDoctorDashboard(): Promise<DoctorDashboardData> {
    const response = await apiClient.get<ApiResponse<DoctorDashboardData>>('/doctor/dashboard')
    if (!response.data.data) {
      throw new Error('No doctor dashboard data received')
    }
    return response.data.data
  },

  /**
   * Fetch admin console dashboard data
   */
  async getAdminDashboard(): Promise<AdminDashboardData> {
    const response = await apiClient.get<ApiResponse<AdminDashboardData>>('/admin/dashboard')
    if (!response.data.data) {
      throw new Error('No admin dashboard data received')
    }
    return response.data.data
  },
}
