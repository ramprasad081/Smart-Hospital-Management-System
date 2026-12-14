export type UserRole = 'patient' | 'doctor' | 'admin'

export interface User {
  id: string
  name: string
  email: string
  role: UserRole
  isActive?: boolean
  createdAt?: string
  updatedAt?: string
}

export interface AuthResponse {
  token: string
  user: User
}

export interface LoginCredentials {
  email: string
  password: string
}

export interface RegisterCredentials {
  name: string
  email: string
  password: string
  confirmPassword?: string
}

export interface ApiResponse<T = unknown> {
  success: boolean
  message: string
  data?: T
  errors?: string[]
}

export interface PatientDashboardData {
  patient: {
    id: string
    name: string
    email: string
    role: UserRole
    phone?: string
    bloodGroup?: string
  }
  overview: {
    totalAppointments?: number
    upcomingAppointments: number
    completedAppointments?: number
    cancelledAppointments?: number
    pendingAppointments?: number
    confirmedAppointments?: number
    activePrescriptions: number
    recentLabReports: number
    vitalsSummary: {
      bloodPressure: string
      heartRate: string
      temperature: string
    }
  }
  announcements: string[]
}

export interface DoctorConsultation {
  time: string
  patientName: string
  reason: string
}

export interface DoctorDashboardData {
  doctor: {
    id: string
    name: string
    email: string
    role: UserRole
  }
  scheduleSummary: {
    patientsToday: number
    pendingConsultations: number
    criticalCases: number
    completedToday: number
  }
  upcomingConsultations: DoctorConsultation[]
  clinicalAlerts: string[]
}

export interface AdminRevenueMetrics {
  totalRevenue: number
  onlineConsultationRevenue: number
  overallPurchases: number
  pendingInvoices: number
  monthlyBilling: number
  growthRate: string
  departmentBreakdown: Array<{
    name: string
    revenue: number
    appointments: number
  }>
}

export interface AdminOperationsMetrics {
  surgeries: number
  admitted: number
  discharged: number
  totalBeds: number
  availableBeds: number
  occupiedBeds: number
  opdPatients: number
  labTests: number
}

export interface AdminMonthlyTrend {
  key: string
  month: string
  appointments: number
  completed: number
  newPatients: number
  revenue: number
}

export interface AdminMetrics {
  totalUsers: number
  patients: number
  activeDoctors?: number
  totalDoctors?: number
  inactiveDoctors?: number
  doctors?: number
  admins: number
  totalDepartments?: number
  appointments?: {
    total: number
    pending: number
    confirmed: number
    completed: number
    cancelled: number
    rejected: number
    completionRate?: number
  }
  revenue?: AdminRevenueMetrics
  operations?: AdminOperationsMetrics
  monthlyTrends?: AdminMonthlyTrend[]
}

export interface AdminDashboardData {
  metrics: AdminMetrics
  systemStatus: {
    database: string
    authProvider: string
    uptime: number
  }
  recentRegistrations: Array<{
    _id: string
    name: string
    email: string
    role: UserRole
    isActive?: boolean
    createdAt: string
  }>
  recentAppointments?: Array<{
    _id: string
    patient?: { name: string; email: string }
    doctor?: { specialization: string; user?: { name: string } }
    date: string
    timeSlot: string
    status: string
    reason: string
  }>
}
