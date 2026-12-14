export type AppointmentStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Rejected'
  | 'Cancelled'
  | 'Completed'

export interface AppointmentDoctor {
  _id: string
  id?: string
  user?: {
    _id: string
    name: string
    email: string
  }
  name?: string
  specialization: string
  consultationFee: number
}

export interface AppointmentPatient {
  _id: string
  id?: string
  name: string
  email: string
}

export interface Appointment {
  _id: string
  id?: string
  patient: AppointmentPatient
  doctor: AppointmentDoctor
  date: string // YYYY-MM-DD
  timeSlot: string
  reason: string
  status: AppointmentStatus
  notes?: string
  createdAt: string
  updatedAt: string
}

export interface AvailableSlot {
  timeSlot: string
  isAvailable: boolean
  reasonUnavailable?: string | null
}

export interface AvailableSlotsData {
  doctorId: string
  doctorName?: string
  date: string
  dayName: string
  isDoctorWorkingDay: boolean
  workingHours?: {
    start: string
    end: string
  }
  slots: AvailableSlot[]
}

export interface CreateAppointmentPayload {
  doctorId: string
  date: string // YYYY-MM-DD
  timeSlot: string
  reason: string
}

export interface RescheduleAppointmentPayload {
  date: string // YYYY-MM-DD
  timeSlot: string
  reason?: string
}

export interface UpdateAppointmentStatusPayload {
  status: AppointmentStatus
  notes?: string
}

export interface AppointmentFilters {
  status?: AppointmentStatus | ''
  date?: string
}
