export interface DoctorAvailability {
  days: string[]
  workingHours: {
    start: string
    end: string
  }
}

export interface Doctor {
  id: string
  name: string
  user?: {
    id: string
    name: string
    email: string
    role: string
  }
  specialization: string
  qualifications: string[]
  experience: number
  consultationFee: number
  availability: DoctorAvailability
  bio: string
  isActive: boolean
  createdAt?: string
  updatedAt?: string
}

export interface DoctorPagination {
  total: number
  page: number
  limit: number
  totalPages: number
  hasNextPage: boolean
  hasPrevPage: boolean
}

export interface PaginatedDoctorsResponse {
  doctors: Doctor[]
  pagination: DoctorPagination
}

export interface DoctorFilters {
  search?: string
  specialization?: string
  page?: number
  limit?: number
  status?: 'active' | 'inactive' | 'all'
}

export interface CreateDoctorPayload {
  name: string
  email: string
  password: string
  specialization: string
  qualifications: string[]
  experience: number
  consultationFee: number
  days?: string[]
  workingHours?: {
    start: string
    end: string
  }
  bio?: string
  isActive?: boolean
}

export interface UpdateDoctorPayload {
  name?: string
  specialization?: string
  qualifications?: string[]
  experience?: number
  consultationFee?: number
  availability?: DoctorAvailability
  bio?: string
  isActive?: boolean
}

export interface DoctorSelfUpdatePayload {
  specialization?: string
  bio?: string
  consultationFee?: number
  experience?: number
  qualifications?: string[]
  availability?: DoctorAvailability
}
