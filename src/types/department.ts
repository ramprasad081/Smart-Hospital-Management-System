export interface Department {
  _id: string
  name: string
  description?: string
  headDoctorName?: string
  contactPhone?: string
  roomNumber?: string
  floor?: string
  operatingHours?: string
  isActive: boolean
  doctorCount?: number
  avgConsultationFee?: number
  createdAt?: string
  updatedAt?: string
}

export interface CreateDepartmentPayload {
  name: string
  description?: string
  headDoctorName?: string
  contactPhone?: string
  roomNumber?: string
  floor?: string
  operatingHours?: string
}

export interface UpdateDepartmentPayload {
  name?: string
  description?: string
  headDoctorName?: string
  contactPhone?: string
  roomNumber?: string
  floor?: string
  operatingHours?: string
  isActive?: boolean
}
