export interface EmergencyContact {
  name: string
  phone: string
  relationship: string
}

export interface PatientProfile {
  id: string
  name: string
  email: string
  role: string
  phone: string
  dateOfBirth: string
  bloodGroup: string
  emergencyContact: EmergencyContact
  address: string
  createdAt?: string
  updatedAt?: string
}

export interface UpdatePatientProfilePayload {
  name?: string
  phone?: string
  dateOfBirth?: string
  bloodGroup?: string
  emergencyContact?: Partial<EmergencyContact>
  address?: string
}

export type MedicalRecordType =
  | 'Lab Report'
  | 'Prescription'
  | 'Diagnosis'
  | 'Vaccination'
  | 'Imaging'
  | 'General Note'

export interface MedicalRecordMedication {
  name: string
  dosage: string
  frequency: string
  duration?: string
  instructions?: string
}

export interface MedicalRecordFollowUp {
  required: boolean
  date?: string
  instructions?: string
}

export interface MedicalRecordAuditEntry {
  action: string
  performedBy: string
  performedByName: string
  role: string
  timestamp: string
  details?: string
}

export interface MedicalRecord {
  _id: string
  patient: string
  doctor?: string
  doctorName?: string
  title: string
  type: MedicalRecordType
  recordDate: string
  visitDate?: string
  diagnosis?: string
  medications?: MedicalRecordMedication[]
  prescribedMedications?: MedicalRecordMedication[]
  notes?: string
  clinicalNotes?: string
  followUp?: MedicalRecordFollowUp
  auditTrail?: MedicalRecordAuditEntry[]
  createdAt: string
  updatedAt: string
}

export interface CreateMedicalRecordPayload {
  title: string
  type?: MedicalRecordType
  recordDate: string
  visitDate?: string
  doctorName?: string
  diagnosis?: string
  medications?: MedicalRecordMedication[]
  prescribedMedications?: MedicalRecordMedication[]
  notes?: string
  clinicalNotes?: string
  followUp?: MedicalRecordFollowUp
}
