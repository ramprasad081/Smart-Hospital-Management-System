import type { AxiosAdapter, AxiosResponse, InternalAxiosRequestConfig } from 'axios'

const STORAGE_KEY = 'medicare_gh_pages_demo_db_v1'

interface DemoUser {
  _id: string
  id: string
  name: string
  email: string
  password: string
  role: 'patient' | 'doctor' | 'admin'
  isActive: boolean
  phone?: string
  dateOfBirth?: string
  bloodGroup?: string
  address?: string
  emergencyContact?: {
    name: string
    phone: string
    relationship: string
  }
  createdAt: string
}

interface DemoDoctor {
  id: string
  _id: string
  name: string
  user: {
    _id: string
    id: string
    name: string
    email: string
    role: string
  }
  specialization: string
  qualifications: string[]
  experience: number
  consultationFee: number
  availability: {
    days: string[]
    workingHours: { start: string; end: string }
  }
  bio: string
  isActive: boolean
  createdAt: string
}

interface DemoAppointment {
  _id: string
  patient: { _id: string; id: string; name: string; email: string }
  doctor: DemoDoctor
  date: string
  timeSlot: string
  reason: string
  status: string
  notes?: string
  createdAt: string
  updatedAt: string
}

interface DemoMedicalRecord {
  _id: string
  patient: string
  doctor?: string
  doctorName?: string
  title: string
  type: string
  recordDate: string
  diagnosis?: string
  medications?: Array<{ name: string; dosage: string; frequency: string; duration?: string }>
  notes?: string
  followUp?: { required: boolean; date?: string; instructions?: string }
  createdAt: string
  updatedAt: string
}

interface DemoNotification {
  _id: string
  recipient: string
  type: string
  title: string
  message: string
  isRead: boolean
  link?: string
  createdAt: string
}

interface DemoDepartment {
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
}

interface DemoDB {
  users: DemoUser[]
  doctors: DemoDoctor[]
  appointments: DemoAppointment[]
  medicalRecords: DemoMedicalRecord[]
  notifications: DemoNotification[]
  departments: DemoDepartment[]
}

function sanitizeUser(user: DemoUser): Omit<DemoUser, 'password'> {
  const copy: Partial<DemoUser> = { ...user }
  delete copy.password
  return copy as Omit<DemoUser, 'password'>
}

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const ALL_SLOTS = ['08:00', '09:00', '10:00', '11:00', '12:30', '13:30', '14:30', '15:30', '16:30', '17:30']

function addDaysYMD(offsetDays: number): string {
  const d = new Date()
  d.setDate(d.getDate() + offsetDays)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function createInitialDB(): DemoDB {
  const now = new Date().toISOString()
  const tomorrow = addDaysYMD(1)
  const inThreeDays = addDaysYMD(3)
  const lastWeek = addDaysYMD(-7)
  const twoWeeksAgo = addDaysYMD(-14)

  const users: DemoUser[] = [
    {
      _id: 'u-patient-1',
      id: 'u-patient-1',
      name: 'Alex Patient',
      email: 'patient@medicare.local',
      password: 'PatientPassword123!',
      role: 'patient',
      isActive: true,
      phone: '+1 (555) 234-5678',
      dateOfBirth: '1994-05-14',
      bloodGroup: 'O+',
      address: '420 Oakwood Medical Ave, Suite 12, Austin, TX',
      emergencyContact: {
        name: 'Jordan Patient',
        phone: '+1 (555) 876-5432',
        relationship: 'Spouse',
      },
      createdAt: now,
    },
    {
      _id: 'u-doctor-1',
      id: 'u-doctor-1',
      name: 'Dr. Sarah Smith',
      email: 'doctor@medicare.local',
      password: 'DoctorPassword123!',
      role: 'doctor',
      isActive: true,
      createdAt: now,
    },
    {
      _id: 'u-admin-1',
      id: 'u-admin-1',
      name: 'Admin User',
      email: 'admin@medicare.local',
      password: 'AdminPassword123!',
      role: 'admin',
      isActive: true,
      createdAt: now,
    },
  ]

  const doctorsSeed: Array<Omit<DemoDoctor, '_id' | 'createdAt'>> = [
    {
      id: 'doc-1',
      name: 'Dr. Sarah Smith',
      user: { _id: 'u-doctor-1', id: 'u-doctor-1', name: 'Dr. Sarah Smith', email: 'doctor@medicare.local', role: 'doctor' },
      specialization: 'Cardiology',
      qualifications: ['MBBS', 'MD - Cardiology', 'FACC'],
      experience: 12,
      consultationFee: 150,
      availability: { days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], workingHours: { start: '09:00', end: '16:00' } },
      bio: 'Senior consultant cardiologist specializing in preventive cardiovascular care and echocardiography.',
      isActive: true,
    },
    {
      id: 'doc-2',
      name: 'Dr. Ralph Edwards',
      user: { _id: 'u-doc-2', id: 'u-doc-2', name: 'Dr. Ralph Edwards', email: 'redwards@medicare.local', role: 'doctor' },
      specialization: 'Dermatology',
      qualifications: ['MBBS', 'MD - Dermatology'],
      experience: 10,
      consultationFee: 20,
      availability: { days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], workingHours: { start: '08:00', end: '17:30' } },
      bio: 'Over 10 years of clinical dermatology experience treating skin allergies, eczema, and acne.',
      isActive: true,
    },
    {
      id: 'doc-3',
      name: 'Dr. Ronald Richards',
      user: { _id: 'u-doc-3', id: 'u-doc-3', name: 'Dr. Ronald Richards', email: 'rrichards@medicare.local', role: 'doctor' },
      specialization: 'Neurology',
      qualifications: ['MBBS', 'DM - Neurology'],
      experience: 14,
      consultationFee: 20,
      availability: { days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], workingHours: { start: '08:00', end: '17:30' } },
      bio: 'Neurology specialist focusing on migraines, neuropathies, and preventive neurological care.',
      isActive: true,
    },
    {
      id: 'doc-4',
      name: 'Dr. Albert Boje',
      user: { _id: 'u-doc-4', id: 'u-doc-4', name: 'Dr. Albert Boje', email: 'aboje@medicare.local', role: 'doctor' },
      specialization: 'Dentistry',
      qualifications: ['BDS', 'MDS'],
      experience: 9,
      consultationFee: 20,
      availability: { days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], workingHours: { start: '08:00', end: '17:30' } },
      bio: 'Restorative and preventive dental specialist focused on painless patient consultations.',
      isActive: true,
    },
    {
      id: 'doc-5',
      name: 'Dr. Floyd Miles',
      user: { _id: 'u-doc-5', id: 'u-doc-5', name: 'Dr. Floyd Miles', email: 'fmiles@medicare.local', role: 'doctor' },
      specialization: 'Neurology',
      qualifications: ['MBBS', 'MD - Neurology'],
      experience: 11,
      consultationFee: 20,
      availability: { days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], workingHours: { start: '08:00', end: '17:30' } },
      bio: 'Clinical neurologist with expertise in movement disorders and neuro-diagnostics.',
      isActive: true,
    },
    {
      id: 'doc-6',
      name: 'Dr. Leslie Alexander',
      user: { _id: 'u-doc-6', id: 'u-doc-6', name: 'Dr. Leslie Alexander', email: 'lalexander@medicare.local', role: 'doctor' },
      specialization: 'Psychiatry',
      qualifications: ['MBBS', 'MD - Psychiatry'],
      experience: 8,
      consultationFee: 20,
      availability: { days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], workingHours: { start: '08:00', end: '17:30' } },
      bio: 'Dedicated psychiatrist supporting cognitive wellness, sleep therapy, and stress management.',
      isActive: true,
    },
    {
      id: 'doc-7',
      name: 'Prof. Brooklyn Crean',
      user: { _id: 'u-doc-7', id: 'u-doc-7', name: 'Prof. Brooklyn Crean', email: 'bcrean@medicare.local', role: 'doctor' },
      specialization: 'General Medicine',
      qualifications: ['MBBS', 'MD - Internal Medicine'],
      experience: 18,
      consultationFee: 30,
      availability: { days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], workingHours: { start: '08:00', end: '17:30' } },
      bio: 'Senior general practitioner providing holistic primary care and chronic condition follow-ups.',
      isActive: true,
    },
    {
      id: 'doc-8',
      name: 'Dr. Courtney Henry',
      user: { _id: 'u-doc-8', id: 'u-doc-8', name: 'Dr. Courtney Henry', email: 'chenry@medicare.local', role: 'doctor' },
      specialization: 'Cardiology',
      qualifications: ['MBBS', 'DM - Cardiology'],
      experience: 13,
      consultationFee: 20,
      availability: { days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], workingHours: { start: '08:00', end: '17:30' } },
      bio: 'Cardiologist specializing in hypertension management and non-invasive cardiac diagnostics.',
      isActive: true,
    },
    {
      id: 'doc-9',
      name: 'Prof. Eleanor Pena',
      user: { _id: 'u-doc-9', id: 'u-doc-9', name: 'Prof. Eleanor Pena', email: 'epena@medicare.local', role: 'doctor' },
      specialization: 'Psychiatry',
      qualifications: ['MBBS', 'DPM', 'MD'],
      experience: 16,
      consultationFee: 32,
      availability: { days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], workingHours: { start: '08:00', end: '17:30' } },
      bio: 'Behavioral health specialist offering evidence-based counseling and psychiatric evaluation.',
      isActive: true,
    },
    {
      id: 'doc-10',
      name: 'Dr. James Wilson',
      user: { _id: 'u-doc-10', id: 'u-doc-10', name: 'Dr. James Wilson', email: 'jwilson@medicare.local', role: 'doctor' },
      specialization: 'Neurology',
      qualifications: ['MBBS', 'DM - Neurology'],
      experience: 15,
      consultationFee: 180,
      availability: { days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], workingHours: { start: '09:00', end: '17:00' } },
      bio: 'Consultant neurologist specializing in stroke rehabilitation and epilepsy management.',
      isActive: true,
    },
    {
      id: 'doc-11',
      name: 'Dr. Emily Chen',
      user: { _id: 'u-doc-11', id: 'u-doc-11', name: 'Dr. Emily Chen', email: 'echen@medicare.local', role: 'doctor' },
      specialization: 'Pediatrics',
      qualifications: ['MBBS', 'MD - Pediatrics', 'DCH'],
      experience: 8,
      consultationFee: 100,
      availability: { days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], workingHours: { start: '08:30', end: '15:30' } },
      bio: 'Pediatrician focusing on immunizations, child wellness checks, and acute pediatric care.',
      isActive: true,
    },
    {
      id: 'doc-12',
      name: 'Dr. Marcus Vance',
      user: { _id: 'u-doc-12', id: 'u-doc-12', name: 'Dr. Marcus Vance', email: 'mvance@medicare.local', role: 'doctor' },
      specialization: 'Orthopedics',
      qualifications: ['MBBS', 'MS - Orthopedics'],
      experience: 10,
      consultationFee: 140,
      availability: { days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], workingHours: { start: '09:00', end: '16:30' } },
      bio: 'Orthopedic surgeon treating sports injuries, joint pain, and musculoskeletal recovery.',
      isActive: true,
    },
  ]

  const doctors: DemoDoctor[] = doctorsSeed.map((d) => ({
    ...d,
    _id: d.id,
    createdAt: now,
  }))

  const appointments = [
    {
      _id: 'apt-1',
      patient: { _id: 'u-patient-1', id: 'u-patient-1', name: 'Alex Patient', email: 'patient@medicare.local' },
      doctor: doctors[0],
      date: tomorrow,
      timeSlot: '10:00',
      reason: 'Annual cardiovascular checkup and blood pressure review',
      status: 'Confirmed',
      notes: 'Fasting lipid panel reviewed prior to visit.',
      createdAt: now,
      updatedAt: now,
    },
    {
      _id: 'apt-2',
      patient: { _id: 'u-patient-1', id: 'u-patient-1', name: 'Alex Patient', email: 'patient@medicare.local' },
      doctor: doctors[11],
      date: inThreeDays,
      timeSlot: '09:00',
      reason: 'Shoulder pain and mobility evaluation',
      status: 'Pending',
      createdAt: now,
      updatedAt: now,
    },
    {
      _id: 'apt-3',
      patient: { _id: 'u-patient-1', id: 'u-patient-1', name: 'Alex Patient', email: 'patient@medicare.local' },
      doctor: doctors[1],
      date: lastWeek,
      timeSlot: '11:00',
      reason: 'Skin rash follow-up consultation',
      status: 'Completed',
      notes: 'Responded well to topical treatment.',
      createdAt: now,
      updatedAt: now,
    },
  ]

  const medicalRecords = [
    {
      _id: 'rec-1',
      patient: 'u-patient-1',
      doctor: 'doc-1',
      doctorName: 'Dr. Sarah Smith',
      title: 'Comprehensive Lipid & Cardiac Panel',
      type: 'Lab Report',
      recordDate: lastWeek,
      diagnosis: 'Optimal Lipid Profile — Mild Borderline LDL',
      notes: 'Total Cholesterol: 184 mg/dL, HDL: 56 mg/dL, Triglycerides: 110 mg/dL. Continue balanced diet and cardio.',
      followUp: { required: true, date: addDaysYMD(30), instructions: 'Repeat fasting lipid check in 1 month.' },
      createdAt: now,
      updatedAt: now,
    },
    {
      _id: 'rec-2',
      patient: 'u-patient-1',
      doctor: 'doc-2',
      doctorName: 'Dr. Ralph Edwards',
      title: 'Topical Dermatitis Prescription',
      type: 'Prescription',
      recordDate: lastWeek,
      diagnosis: 'Mild Contact Dermatitis',
      medications: [
        { name: 'Hydrocortisone 1% Cream', dosage: 'Thin layer', frequency: 'Twice daily', duration: '7 days' },
        { name: 'Cetirizine 10mg', dosage: '1 tablet', frequency: 'Once at bedtime', duration: '5 days' },
      ],
      notes: 'Avoid scented soaps and prolonged direct sun exposure during treatment.',
      createdAt: now,
      updatedAt: now,
    },
    {
      _id: 'rec-3',
      patient: 'u-patient-1',
      doctor: 'doc-7',
      doctorName: 'Prof. Brooklyn Crean',
      title: 'Annual General Wellness Assessment',
      type: 'Diagnosis',
      recordDate: twoWeeksAgo,
      diagnosis: 'Healthy Baseline Vitals — Seasonal Allergic Rhinitis',
      notes: 'BP 120/80 mmHg, HR 72 bpm, Temp 98.4 F. All cardiopulmonary findings normal.',
      createdAt: now,
      updatedAt: now,
    },
    {
      _id: 'rec-4',
      patient: 'u-patient-1',
      doctor: 'doc-1',
      doctorName: 'Dr. Sarah Smith',
      title: 'Complete Blood Count (CBC)',
      type: 'Lab Report',
      recordDate: twoWeeksAgo,
      diagnosis: 'Normal Hematologic Parameters',
      notes: 'WBC 6.4 K/uL, Hemoglobin 14.6 g/dL, Platelets 245 K/uL. Verified by Central Diagnostic Laboratory.',
      createdAt: now,
      updatedAt: now,
    },
  ]

  const notifications = [
    {
      _id: 'notif-1',
      recipient: 'u-patient-1',
      type: 'AppointmentReminder',
      title: 'Appointment Reminder',
      message: `Reminder: You have an upcoming consultation with Dr. Sarah Smith on ${tomorrow} at 10:00 AM.`,
      isRead: false,
      link: '/appointments',
      createdAt: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
    },
    {
      _id: 'notif-2',
      recipient: 'u-patient-1',
      type: 'VisitCompleted',
      title: 'Visit Completed',
      message: 'Your session with Dr. Ralph Edwards is finished. You can now view your summary.',
      isRead: false,
      link: '/patient/medical-records',
      createdAt: new Date(Date.now() - 22 * 60 * 60 * 1000).toISOString(),
    },
    {
      _id: 'notif-3',
      recipient: 'u-patient-1',
      type: 'AppointmentConfirmed',
      title: 'Appointment Confirmed',
      message: `Your appointment with Dr. Sarah Smith on ${tomorrow} is confirmed.`,
      isRead: false,
      link: '/appointments',
      createdAt: new Date(Date.now() - 23 * 60 * 60 * 1000).toISOString(),
    },
    {
      _id: 'notif-4',
      recipient: 'u-patient-1',
      type: 'NewMedicalReport',
      title: 'New Medical Report Available',
      message: 'Dr. Sarah Smith has issued your Comprehensive Lipid & Cardiac Panel report.',
      isRead: false,
      link: '/patient/medical-records',
      createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      _id: 'notif-5',
      recipient: 'u-patient-1',
      type: 'DoctorApproval',
      title: 'Doctor Approval Received',
      message: 'Dr. Albert Boje has approved your dental consultation request.',
      isRead: false,
      link: '/appointments',
      createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      _id: 'notif-6',
      recipient: 'u-patient-1',
      type: 'AppointmentCancelled',
      title: 'Appointment Cancelled',
      message: 'Your previous appointment with Dr. Courtney Henry was cancelled due to emergency duty.',
      isRead: false,
      link: '/appointments',
      createdAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
    },
  ]

  const departments = [
    { _id: 'dept-1', name: 'Cardiology', description: 'Heart rhythms, echocardiography, and preventive cardiac care.', headDoctorName: 'Dr. Sarah Smith', contactPhone: '+1 (555) 012-3401', roomNumber: 'Wing A - 302', floor: '3rd Floor', operatingHours: '08:00 AM - 05:00 PM', isActive: true, doctorCount: 2, avgConsultationFee: 85 },
    { _id: 'dept-2', name: 'Neurology', description: 'Neurological evaluation, migraine therapy, and stroke rehabilitation.', headDoctorName: 'Dr. James Wilson', contactPhone: '+1 (555) 012-3402', roomNumber: 'Wing B - 405', floor: '4th Floor', operatingHours: '09:00 AM - 05:00 PM', isActive: true, doctorCount: 3, avgConsultationFee: 73 },
    { _id: 'dept-3', name: 'Pediatrics', description: 'Infant and adolescent medical care and immunizations.', headDoctorName: 'Dr. Emily Chen', contactPhone: '+1 (555) 012-3403', roomNumber: 'Children Pavilion 101', floor: '1st Floor', operatingHours: '08:30 AM - 06:00 PM', isActive: true, doctorCount: 1, avgConsultationFee: 100 },
    { _id: 'dept-4', name: 'Orthopedics', description: 'Musculoskeletal surgery, sports injuries, and joint recovery.', headDoctorName: 'Dr. Marcus Vance', contactPhone: '+1 (555) 012-3404', roomNumber: 'Surgical Wing 204', floor: '2nd Floor', operatingHours: '09:00 AM - 05:30 PM', isActive: true, doctorCount: 1, avgConsultationFee: 140 },
    { _id: 'dept-5', name: 'Dermatology', description: 'Clinical dermatology, allergen care, and skin consultations.', headDoctorName: 'Dr. Ralph Edwards', contactPhone: '+1 (555) 012-3405', roomNumber: 'Outpatient Clinic 110', floor: '1st Floor', operatingHours: '09:00 AM - 04:30 PM', isActive: true, doctorCount: 1, avgConsultationFee: 20 },
    { _id: 'dept-6', name: 'Dentistry', description: 'Preventative and restorative dental procedures.', headDoctorName: 'Dr. Albert Boje', contactPhone: '+1 (555) 012-3406', roomNumber: 'Dental Suite 120', floor: '1st Floor', operatingHours: '08:00 AM - 04:00 PM', isActive: true, doctorCount: 1, avgConsultationFee: 20 },
    { _id: 'dept-7', name: 'Psychiatry', description: 'Mental health assessment and behavioral care.', headDoctorName: 'Dr. Leslie Alexander', contactPhone: '+1 (555) 012-3407', roomNumber: 'Wellness Suite 501', floor: '5th Floor', operatingHours: '09:30 AM - 05:00 PM', isActive: true, doctorCount: 2, avgConsultationFee: 26 },
    { _id: 'dept-8', name: 'General Medicine', description: 'Primary care triage and preventive health checkups.', headDoctorName: 'Prof. Brooklyn Crean', contactPhone: '+1 (555) 012-3408', roomNumber: 'OPD Central 100', floor: 'Ground Floor', operatingHours: '24/7 Service', isActive: true, doctorCount: 1, avgConsultationFee: 30 },
  ]

  return { users, doctors, appointments, medicalRecords, notifications, departments }
}

function loadDB(): DemoDB {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as DemoDB
      if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.doctors)) {
        return parsed
      }
    }
  } catch {
    // Reset corrupted state below
  }
  const initial = createInitialDB()
  saveDB(initial)
  return initial
}

function saveDB(db: DemoDB) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db))
  } catch {
    // Ignore storage quota errors
  }
}

function makeResponse<T>(
  config: InternalAxiosRequestConfig,
  data: T,
  status = 200,
): AxiosResponse<T> {
  return {
    data,
    status,
    statusText: status === 200 || status === 201 ? 'OK' : 'Error',
    headers: {},
    config,
  }
}

function makeError(config: InternalAxiosRequestConfig, status: number, message: string) {
  const err = new Error(message) as Error & {
    response?: AxiosResponse
    config: InternalAxiosRequestConfig
    isAxiosError: boolean
  }
  err.isAxiosError = true
  err.config = config
  err.response = makeResponse(config, { success: false, message }, status)
  return Promise.reject(err)
}

function getAuthUser(config: InternalAxiosRequestConfig, db: DemoDB): DemoUser | null {
  const headers = config.headers as
    | (Record<string, unknown> & { get?: (name: string) => unknown })
    | undefined
  const rawAuth =
    typeof headers?.get === 'function'
      ? headers.get('Authorization') ?? headers.get('authorization')
      : headers?.Authorization ?? headers?.authorization
  const authHeader = String(rawAuth || '')
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
  if (!token.startsWith('demo-token:')) return null
  const userId = token.slice('demo-token:'.length)
  return db.users.find((u) => u.id === userId) || null
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type BodyPayload = Record<string, any>

function parseBody(data: unknown): BodyPayload {
  if (!data) return {}
  if (typeof data === 'string') {
    try {
      return JSON.parse(data) as BodyPayload
    } catch {
      return {}
    }
  }
  return data as BodyPayload
}

export const githubPagesMockAdapter: AxiosAdapter = async (config) => {
  const method = (config.method || 'get').toUpperCase()
  const rawUrl = config.url || '/'
  const [pathnameRaw, queryString = ''] = rawUrl.split('?')
  const pathname = pathnameRaw.replace(/^https?:\/\/[^/]+/, '').replace(/^\/api/, '') || '/'
  const query = new URLSearchParams(queryString)
  if (config.params && typeof config.params === 'object') {
    for (const [k, v] of Object.entries(config.params as Record<string, unknown>)) {
      if (v !== undefined && v !== null) query.set(k, String(v))
    }
  }
  const body = parseBody(config.data)
  const db = loadDB()

  // 1. Health Check
  if (method === 'GET' && pathname === '/health') {
    return makeResponse(config, {
      success: true,
      status: 'ok',
      message: 'MediCare Connect Demo Mode (GitHub Pages)',
      timestamp: new Date().toISOString(),
    })
  }

  // 2. Auth Endpoints
  if (method === 'POST' && pathname === '/auth/login') {
    const email = String(body.email || '').trim().toLowerCase()
    const password = String(body.password || '')
    const user = db.users.find((u) => u.email.toLowerCase() === email && u.password === password)
    if (!user) {
      return makeError(config, 401, 'Invalid email or password.')
    }
    if (!user.isActive) {
      return makeError(config, 403, 'This account has been deactivated.')
    }
    return makeResponse(config, {
      success: true,
      message: 'Login successful',
      data: { user: sanitizeUser(user), token: `demo-token:${user.id}` },
    })
  }

  if (method === 'POST' && pathname === '/auth/register') {
    const name = String(body.name || '').trim()
    const email = String(body.email || '').trim().toLowerCase()
    const password = String(body.password || '')
    if (!name || !email || !password) {
      return makeError(config, 400, 'Name, email, and password are required.')
    }
    if (db.users.some((u) => u.email.toLowerCase() === email)) {
      return makeError(config, 409, 'An account with this email already exists.')
    }
    const id = `u-${Date.now()}`
    const newUser: DemoUser = {
      _id: id,
      id,
      name,
      email,
      password,
      role: 'patient',
      isActive: true,
      createdAt: new Date().toISOString(),
    }
    db.users.unshift(newUser)
    saveDB(db)
    return makeResponse(
      config,
      {
        success: true,
        message: 'Registration successful',
        data: { user: sanitizeUser(newUser), token: `demo-token:${id}` },
      },
      201,
    )
  }

  if (method === 'POST' && pathname === '/auth/logout') {
    return makeResponse(config, { success: true, message: 'Logged out successfully' })
  }

  if (method === 'GET' && pathname === '/auth/me') {
    const user = getAuthUser(config, db)
    if (!user) return makeError(config, 401, 'Authentication token is required.')
    return makeResponse(config, { success: true, data: { user: sanitizeUser(user) } })
  }

  // 3. Public / Authenticated Doctors & Departments
  if (method === 'GET' && pathname === '/doctors/specializations') {
    const specs = Array.from(new Set(db.doctors.map((d) => d.specialization))).sort()
    return makeResponse(config, { success: true, data: { specializations: specs } })
  }

  if (method === 'GET' && pathname === '/doctors/me/profile') {
    const user = getAuthUser(config, db)
    const doc = db.doctors.find((d) => d.user?.id === user?.id) || db.doctors[0]
    return makeResponse(config, { success: true, data: { doctor: doc } })
  }

  if (method === 'PUT' && pathname === '/doctors/me/profile') {
    const user = getAuthUser(config, db)
    const idx = db.doctors.findIndex((d) => d.user?.id === user?.id)
    if (idx !== -1) {
      db.doctors[idx] = { ...db.doctors[idx], ...body }
      saveDB(db)
      return makeResponse(config, { success: true, data: { doctor: db.doctors[idx] } })
    }
    return makeError(config, 404, 'Doctor profile not found')
  }

  if (method === 'GET' && pathname === '/doctors') {
    const search = (query.get('search') || '').toLowerCase()
    const spec = (query.get('specialization') || '').toLowerCase()
    const status = query.get('status') || 'active'
    const page = Math.max(1, Number(query.get('page')) || 1)
    const limit = Math.max(1, Number(query.get('limit')) || 50)

    const filtered = db.doctors.filter((d) => {
      if (status === 'active' && !d.isActive) return false
      if (status === 'inactive' && d.isActive) return false
      if (spec && d.specialization.toLowerCase() !== spec) return false
      if (search && !d.name.toLowerCase().includes(search) && !d.specialization.toLowerCase().includes(search)) {
        return false
      }
      return true
    })

    const total = filtered.length
    const totalPages = Math.max(1, Math.ceil(total / limit))
    const doctors = filtered.slice((page - 1) * limit, page * limit)

    return makeResponse(config, {
      success: true,
      data: {
        doctors,
        pagination: {
          total,
          page,
          limit,
          totalPages,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1,
        },
      },
    })
  }

  if (method === 'POST' && pathname === '/doctors') {
    const id = `doc-${Date.now()}`
    const userId = `u-${Date.now()}`
    const newUser: DemoUser = {
      _id: userId,
      id: userId,
      name: body.name,
      email: String(body.email || '').toLowerCase(),
      password: body.password || 'DoctorPassword123!',
      role: 'doctor',
      isActive: true,
      createdAt: new Date().toISOString(),
    }
    const newDoc: DemoDoctor = {
      id,
      _id: id,
      name: body.name,
      user: { _id: userId, id: userId, name: body.name, email: newUser.email, role: 'doctor' },
      specialization: body.specialization || 'General Medicine',
      qualifications: body.qualifications || ['MBBS'],
      experience: Number(body.experience) || 5,
      consultationFee: Number(body.consultationFee) || 120,
      availability: {
        days: body.days || ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
        workingHours: body.workingHours || { start: '09:00', end: '17:00' },
      },
      bio: body.bio || 'Hospital specialist.',
      isActive: true,
      createdAt: new Date().toISOString(),
    }
    db.users.unshift(newUser)
    db.doctors.unshift(newDoc)
    saveDB(db)
    return makeResponse(config, { success: true, data: { doctor: newDoc } }, 201)
  }

  const doctorStatusMatch = pathname.match(/^\/doctors\/([^/]+)\/status$/)
  if (method === 'PATCH' && doctorStatusMatch) {
    const doc = db.doctors.find((d) => d.id === doctorStatusMatch[1])
    if (!doc) return makeError(config, 404, 'Doctor not found')
    doc.isActive = typeof body.isActive === 'boolean' ? body.isActive : !doc.isActive
    saveDB(db)
    return makeResponse(config, { success: true, data: { id: doc.id, isActive: doc.isActive } })
  }

  // 4. Departments
  if (method === 'GET' && pathname === '/departments') {
    return makeResponse(config, {
      success: true,
      data: { departments: db.departments, total: db.departments.length },
    })
  }

  if (method === 'POST' && pathname === '/departments') {
    const dept: DemoDepartment = {
      _id: `dept-${Date.now()}`,
      name: String(body.name || 'Department'),
      description: body.description ? String(body.description) : '',
      headDoctorName: body.headDoctorName ? String(body.headDoctorName) : 'Assigned Specialist',
      contactPhone: body.contactPhone ? String(body.contactPhone) : '+1 (555) 012-3400',
      roomNumber: body.roomNumber ? String(body.roomNumber) : 'Suite 101',
      floor: body.floor ? String(body.floor) : '1st Floor',
      operatingHours: body.operatingHours ? String(body.operatingHours) : '08:00 AM - 05:00 PM',
      isActive: true,
      doctorCount: 1,
      avgConsultationFee: 120,
    }
    db.departments.push(dept)
    saveDB(db)
    return makeResponse(config, { success: true, data: { department: dept } }, 201)
  }

  const deptIdMatch = pathname.match(/^\/departments\/([^/]+)$/)
  if (deptIdMatch && method === 'PATCH') {
    const idx = db.departments.findIndex((d) => d._id === deptIdMatch[1])
    if (idx === -1) return makeError(config, 404, 'Department not found')
    db.departments[idx] = { ...db.departments[idx], ...body }
    saveDB(db)
    return makeResponse(config, { success: true, data: { department: db.departments[idx] } })
  }
  if (deptIdMatch && method === 'DELETE') {
    db.departments = db.departments.filter((d) => d._id !== deptIdMatch[1])
    saveDB(db)
    return makeResponse(config, { success: true, data: { id: deptIdMatch[1] } })
  }

  // Require auth for remaining endpoints
  const currentUser = getAuthUser(config, db)
  if (!currentUser) {
    return makeError(config, 401, 'Authentication token is required.')
  }

  // 5. Appointments
  if (method === 'GET' && pathname === '/appointments/available-slots') {
    const doctorId = query.get('doctorId') || ''
    const dateStr = query.get('date') || addDaysYMD(0)
    const doctor = db.doctors.find((d) => d.id === doctorId || d._id === doctorId) || db.doctors[0]
    const parts = dateStr.split('-').map(Number)
    const dateObj = new Date(parts[0], parts[1] - 1, parts[2])
    const dayName = DAY_NAMES[dateObj.getDay()] || 'Monday'
    const isWorkingDay = doctor.availability.days.includes(dayName)

    const bookedSlots = new Set(
      db.appointments
        .filter(
          (a) =>
            (a.doctor?.id === doctor.id || a.doctor?._id === doctor.id) &&
            a.date === dateStr &&
            a.status !== 'Cancelled' &&
            a.status !== 'Rejected',
        )
        .map((a) => a.timeSlot),
    )

    const slots = ALL_SLOTS.map((timeSlot) => ({
      timeSlot,
      isAvailable: isWorkingDay && !bookedSlots.has(timeSlot),
      reasonUnavailable: !isWorkingDay
        ? `${doctor.name} is off on ${dayName}`
        : bookedSlots.has(timeSlot)
          ? 'Already booked'
          : null,
    }))

    return makeResponse(config, {
      success: true,
      data: {
        doctorId: doctor.id,
        doctorName: doctor.name,
        date: dateStr,
        dayName,
        isDoctorWorkingDay: isWorkingDay,
        workingHours: doctor.availability.workingHours,
        slots,
      },
    })
  }

  if (method === 'GET' && pathname === '/appointments/my') {
    const statusFilter = query.get('status') || ''
    const list = db.appointments.filter((a) => {
      const belongs =
        currentUser.role === 'doctor'
          ? a.doctor?.user?.id === currentUser.id || a.doctor?.id === 'doc-1'
          : a.patient?.id === currentUser.id || a.patient?._id === currentUser.id
      if (!belongs) return false
      if (statusFilter && a.status !== statusFilter) return false
      return true
    })
    return makeResponse(config, { success: true, data: { appointments: list } })
  }

  if (method === 'POST' && pathname === '/appointments') {
    const doctor = db.doctors.find((d) => d.id === body.doctorId || d._id === body.doctorId)
    if (!doctor) return makeError(config, 404, 'Doctor not found')

    const conflict = db.appointments.some(
      (a) =>
        (a.doctor?.id === doctor.id || a.doctor?._id === doctor.id) &&
        a.date === body.date &&
        a.timeSlot === body.timeSlot &&
        a.status !== 'Cancelled' &&
        a.status !== 'Rejected',
    )
    if (conflict) {
      return makeError(config, 409, 'This time slot is already booked. Please select another slot.')
    }

    const now = new Date().toISOString()
    const appointment = {
      _id: `apt-${Date.now()}`,
      patient: { _id: currentUser.id, id: currentUser.id, name: currentUser.name, email: currentUser.email },
      doctor,
      date: body.date,
      timeSlot: body.timeSlot,
      reason: body.reason,
      status: 'Pending',
      createdAt: now,
      updatedAt: now,
    }
    db.appointments.unshift(appointment)
    db.notifications.unshift({
      _id: `notif-${Date.now()}`,
      recipient: currentUser.id,
      type: 'AppointmentConfirmed',
      title: 'Appointment Scheduled',
      message: `Your appointment request with ${doctor.name} on ${body.date} at ${body.timeSlot} has been submitted.`,
      isRead: false,
      link: '/appointments',
      createdAt: now,
    })
    saveDB(db)
    return makeResponse(config, { success: true, data: { appointment } }, 201)
  }

  const apptStatusMatch = pathname.match(/^\/appointments\/([^/]+)\/status$/)
  if (method === 'PATCH' && apptStatusMatch) {
    const apt = db.appointments.find((a) => a._id === apptStatusMatch[1])
    if (!apt) return makeError(config, 404, 'Appointment not found')
    apt.status = body.status
    if (body.notes) apt.notes = body.notes
    apt.updatedAt = new Date().toISOString()

    const notifMap: Record<string, { type: string; title: string; message: string }> = {
      Confirmed: {
        type: 'DoctorApproval',
        title: 'Doctor Approval Received',
        message: `${apt.doctor?.name || 'Your doctor'} confirmed your appointment on ${apt.date} at ${apt.timeSlot}.`,
      },
      Cancelled: {
        type: 'AppointmentCancelled',
        title: 'Appointment Cancelled',
        message: `Your appointment with ${apt.doctor?.name || 'specialist'} on ${apt.date} was cancelled.`,
      },
      Completed: {
        type: 'VisitCompleted',
        title: 'Visit Completed',
        message: `Your session with ${apt.doctor?.name || 'specialist'} is finished.`,
      },
    }
    if (notifMap[body.status]) {
      db.notifications.unshift({
        _id: `notif-${Date.now()}`,
        recipient: apt.patient?.id || 'u-patient-1',
        ...notifMap[body.status],
        isRead: false,
        link: '/appointments',
        createdAt: new Date().toISOString(),
      })
    }
    saveDB(db)
    return makeResponse(config, { success: true, data: { appointment: apt } })
  }

  const apptReschedMatch = pathname.match(/^\/appointments\/([^/]+)\/reschedule$/)
  if (method === 'PATCH' && apptReschedMatch) {
    const apt = db.appointments.find((a) => a._id === apptReschedMatch[1])
    if (!apt) return makeError(config, 404, 'Appointment not found')
    apt.date = body.date
    apt.timeSlot = body.timeSlot
    if (body.reason) apt.reason = body.reason
    apt.updatedAt = new Date().toISOString()
    db.notifications.unshift({
      _id: `notif-${Date.now()}`,
      recipient: apt.patient?.id || currentUser.id,
      type: 'AppointmentRescheduled',
      title: 'Appointment Rescheduled',
      message: `Your consultation with ${apt.doctor?.name || 'specialist'} was rescheduled to ${body.date} at ${body.timeSlot}.`,
      isRead: false,
      link: '/appointments',
      createdAt: new Date().toISOString(),
    })
    saveDB(db)
    return makeResponse(config, { success: true, data: { appointment: apt } })
  }

  // 6. Patient Dashboard, Profile & Medical Records
  if (method === 'GET' && pathname === '/patient/dashboard') {
    const myRecords = db.medicalRecords.filter((r) => r.patient === currentUser.id || r.patient === 'u-patient-1')
    return makeResponse(config, {
      success: true,
      data: {
        patient: {
          id: currentUser.id,
          name: currentUser.name,
          email: currentUser.email,
          role: currentUser.role,
          bloodGroup: currentUser.bloodGroup || 'O+',
        },
        overview: {
          upcomingAppointments: db.appointments.filter((a) => a.status === 'Pending' || a.status === 'Confirmed').length,
          completedAppointments: db.appointments.filter((a) => a.status === 'Completed').length,
          activePrescriptions: myRecords.filter((r) => r.type === 'Prescription').length,
          recentLabReports: myRecords.filter((r) => r.type === 'Lab Report').length,
          vitalsSummary: {
            bloodPressure: '120/80 mmHg',
            heartRate: '72 bpm',
            temperature: '98.4 °F',
          },
        },
        announcements: [
          'Digital medical reports can now be downloaded directly as formatted PDFs.',
          'Remember to verify your emergency contact details under Personal Profile.',
          'Book follow-up appointments early using Smart Appointment Scheduling.',
        ],
      },
    })
  }

  if (method === 'GET' && pathname === '/patient/profile') {
    return makeResponse(config, {
      success: true,
      data: {
        profile: {
          id: currentUser.id,
          name: currentUser.name,
          email: currentUser.email,
          role: currentUser.role,
          phone: currentUser.phone || '+1 (555) 234-5678',
          dateOfBirth: currentUser.dateOfBirth || '1994-05-14',
          bloodGroup: currentUser.bloodGroup || 'O+',
          address: currentUser.address || '420 Oakwood Medical Ave, Austin, TX',
          emergencyContact: currentUser.emergencyContact || { name: 'Jordan Patient', phone: '+1 (555) 876-5432', relationship: 'Spouse' },
        },
      },
    })
  }

  if (method === 'PUT' && pathname === '/patient/profile') {
    Object.assign(currentUser, body)
    saveDB(db)
    return makeResponse(config, { success: true, data: { profile: currentUser } })
  }

  if (method === 'GET' && pathname === '/patient/medical-records') {
    const typeFilter = query.get('type') || ''
    const records = db.medicalRecords.filter((r) => !typeFilter || r.type === typeFilter)
    return makeResponse(config, { success: true, data: { records } })
  }

  if (method === 'POST' && pathname === '/patient/medical-records') {
    const now = new Date().toISOString()
    const record: DemoMedicalRecord = {
      _id: `rec-${Date.now()}`,
      patient: currentUser.id,
      doctorName: body.doctorName ? String(body.doctorName) : undefined,
      title: String(body.title || 'Health Record'),
      type: String(body.type || 'General Note'),
      diagnosis: body.diagnosis ? String(body.diagnosis) : undefined,
      notes: body.notes ? String(body.notes) : undefined,
      recordDate: body.recordDate ? String(body.recordDate) : addDaysYMD(0),
      createdAt: now,
      updatedAt: now,
    }
    db.medicalRecords.unshift(record)
    db.notifications.unshift({
      _id: `notif-${Date.now()}`,
      recipient: currentUser.id,
      type: 'NewMedicalReport',
      title: 'New Medical Record Saved',
      message: `${body.title || 'Your health record'} has been added to your digital medical archive.`,
      isRead: false,
      link: '/patient/medical-records',
      createdAt: now,
    })
    saveDB(db)
    return makeResponse(config, { success: true, data: { record } }, 201)
  }

  // 7. Doctor Workspace Endpoints
  if (method === 'GET' && pathname === '/doctor/dashboard') {
    const docAppts = db.appointments.filter((a) => a.doctor?.user?.id === currentUser.id || a.doctor?.id === 'doc-1')
    return makeResponse(config, {
      success: true,
      data: {
        doctor: { id: currentUser.id, name: currentUser.name, email: currentUser.email, role: currentUser.role },
        scheduleSummary: {
          patientsToday: docAppts.filter((a) => a.status === 'Confirmed').length,
          pendingConsultations: docAppts.filter((a) => a.status === 'Pending').length,
          criticalCases: 0,
          completedToday: docAppts.filter((a) => a.status === 'Completed').length,
        },
        upcomingConsultations: docAppts.slice(0, 5).map((a) => ({
          time: `${a.date} ${a.timeSlot}`,
          patientName: a.patient?.name || 'Patient',
          reason: a.reason,
        })),
        clinicalAlerts: [
          'Review pending appointment approvals in your consultation queue.',
          'Updated clinical guidelines available for cardiology follow-up visits.',
        ],
      },
    })
  }

  if (method === 'GET' && pathname === '/doctor/patients') {
    const patients = db.users.filter((u) => u.role === 'patient').map(sanitizeUser)
    return makeResponse(config, { success: true, data: { patients } })
  }

  const docPatientRecMatch = pathname.match(/^\/doctor\/patients\/([^/]+)\/records$/)
  if (docPatientRecMatch && method === 'GET') {
    return makeResponse(config, { success: true, data: { records: db.medicalRecords } })
  }
  if (docPatientRecMatch && method === 'POST') {
    const now = new Date().toISOString()
    const record: DemoMedicalRecord = {
      _id: `rec-${Date.now()}`,
      patient: docPatientRecMatch[1],
      doctor: currentUser.id,
      doctorName: currentUser.name,
      title: String(body.title || 'Clinical Visit Record'),
      type: String(body.type || 'Diagnosis'),
      diagnosis: body.diagnosis ? String(body.diagnosis) : undefined,
      notes: body.notes ? String(body.notes) : undefined,
      recordDate: body.recordDate ? String(body.recordDate) : addDaysYMD(0),
      createdAt: now,
      updatedAt: now,
    }
    db.medicalRecords.unshift(record)
    saveDB(db)
    return makeResponse(config, { success: true, data: { record } }, 201)
  }

  // 8. Notifications
  if (method === 'GET' && pathname === '/notifications') {
    const filter = query.get('filter') || 'all'
    const unreadCount = db.notifications.filter((n) => !n.isRead).length
    const list = db.notifications.filter((n) => {
      if (filter === 'unread') return !n.isRead
      if (filter === 'read') return n.isRead
      return true
    })
    return makeResponse(config, {
      success: true,
      data: { notifications: list, unreadCount, total: list.length },
    })
  }

  if (method === 'GET' && pathname === '/notifications/unread-count') {
    return makeResponse(config, {
      success: true,
      data: { unreadCount: db.notifications.filter((n) => !n.isRead).length },
    })
  }

  if (method === 'PATCH' && pathname === '/notifications/mark-all-read') {
    let modifiedCount = 0
    db.notifications.forEach((n) => {
      if (!n.isRead) {
        n.isRead = true
        modifiedCount++
      }
    })
    saveDB(db)
    return makeResponse(config, { success: true, data: { modifiedCount } })
  }

  const notifReadMatch = pathname.match(/^\/notifications\/([^/]+)\/read$/)
  if (method === 'PATCH' && notifReadMatch) {
    const notif = db.notifications.find((n) => n._id === notifReadMatch[1])
    if (!notif) return makeError(config, 404, 'Notification not found')
    notif.isRead = true
    saveDB(db)
    return makeResponse(config, { success: true, data: { notification: notif } })
  }

  if (method === 'DELETE' && pathname === '/notifications/clear-all') {
    const deletedCount = db.notifications.length
    db.notifications = []
    saveDB(db)
    return makeResponse(config, { success: true, data: { deletedCount } })
  }

  const notifDelMatch = pathname.match(/^\/notifications\/([^/]+)$/)
  if (method === 'DELETE' && notifDelMatch) {
    db.notifications = db.notifications.filter((n) => n._id !== notifDelMatch[1])
    saveDB(db)
    return makeResponse(config, { success: true, data: { id: notifDelMatch[1] } })
  }

  // 9. Admin Endpoints
  if (method === 'GET' && pathname === '/admin/dashboard') {
    const pending = db.appointments.filter((a) => a.status === 'Pending').length
    const confirmed = db.appointments.filter((a) => a.status === 'Confirmed').length
    const completed = db.appointments.filter((a) => a.status === 'Completed').length
    const cancelled = db.appointments.filter((a) => a.status === 'Cancelled').length

    return makeResponse(config, {
      success: true,
      data: {
        metrics: {
          totalUsers: db.users.length + 12,
          patients: db.users.filter((u) => u.role === 'patient').length,
          activeDoctors: db.doctors.filter((d) => d.isActive).length,
          totalDoctors: db.doctors.length,
          inactiveDoctors: db.doctors.filter((d) => !d.isActive).length,
          admins: db.users.filter((u) => u.role === 'admin').length,
          totalDepartments: db.departments.length,
          appointments: {
            total: db.appointments.length,
            pending,
            confirmed,
            completed,
            cancelled,
            rejected: 0,
            completionRate: db.appointments.length ? Math.round((completed / db.appointments.length) * 100) : 0,
          },
          revenue: {
            totalRevenue: 98000,
            onlineConsultationRevenue: 49000,
            overallPurchases: 11760,
            pendingInvoices: 5600,
            monthlyBilling: 34300,
            growthRate: '+40%',
            departmentBreakdown: db.departments.slice(0, 6).map((dept, i) => ({
              name: dept.name,
              revenue: 18000 - i * 2000,
              appointments: 24 - i * 2,
            })),
          },
          operations: {
            surgeries: 539,
            admitted: 372,
            discharged: 253,
            totalBeds: 120,
            availableBeds: 45,
            occupiedBeds: 75,
            opdPatients: 290,
            labTests: 810,
          },
        },
        systemStatus: {
          database: 'Demo Storage',
          authProvider: 'GitHub Pages Static Demo',
          uptime: 3600,
        },
        recentRegistrations: db.users.slice(0, 5).map(sanitizeUser),
        recentAppointments: db.appointments.slice(0, 5),
      },
    })
  }

  if (method === 'GET' && pathname === '/admin/revenue') {
    return makeResponse(config, {
      success: true,
      data: {
        totalRevenue: 98000,
        pendingRevenue: 5600,
        topDoctors: db.doctors.slice(0, 5).map((d, i) => ({ doctorName: d.name, earnings: 24000 - i * 3000 })),
        departmentReports: db.departments.map((dept, i) => ({ department: dept.name, revenue: 18000 - i * 1500 })),
        invoiceCount: db.appointments.length,
      },
    })
  }

  if (method === 'GET' && pathname === '/admin/users') {
    const roleFilter = query.get('role') || ''
    const search = (query.get('search') || '').toLowerCase()
    const filtered = db.users
      .filter((u) => {
        if (roleFilter && u.role !== roleFilter) return false
        if (search && !u.name.toLowerCase().includes(search) && !u.email.toLowerCase().includes(search)) return false
        return true
      })
      .map(sanitizeUser)
    return makeResponse(config, {
      success: true,
      data: {
        users: filtered,
        pagination: { total: filtered.length, page: 1, limit: 20, totalPages: 1 },
      },
    })
  }

  const userStatusMatch = pathname.match(/^\/admin\/users\/([^/]+)\/status$/)
  if (method === 'PATCH' && userStatusMatch) {
    const target = db.users.find((u) => u.id === userStatusMatch[1])
    if (!target) return makeError(config, 404, 'User not found')
    target.isActive = Boolean(body.isActive)
    saveDB(db)
    return makeResponse(config, { success: true, data: { user: sanitizeUser(target) } })
  }

  if (method === 'GET' && pathname === '/admin/appointments') {
    const statusFilter = query.get('status') || ''
    const search = (query.get('search') || '').toLowerCase()
    const filtered = db.appointments.filter((a) => {
      if (statusFilter && a.status !== statusFilter) return false
      if (
        search &&
        !String(a.patient?.name || '').toLowerCase().includes(search) &&
        !String(a.doctor?.name || '').toLowerCase().includes(search)
      ) {
        return false
      }
      return true
    })
    return makeResponse(config, {
      success: true,
      data: {
        appointments: filtered,
        pagination: { total: filtered.length, page: 1, limit: 20, totalPages: 1 },
      },
    })
  }

  const adminCancelMatch = pathname.match(/^\/admin\/appointments\/([^/]+)\/cancel$/)
  if (method === 'PATCH' && adminCancelMatch) {
    const apt = db.appointments.find((a) => a._id === adminCancelMatch[1])
    if (!apt) return makeError(config, 404, 'Appointment not found')
    apt.status = 'Cancelled'
    saveDB(db)
    return makeResponse(config, { success: true, data: { appointment: apt } })
  }

  return makeError(config, 404, `Demo endpoint not implemented: ${method} ${pathname}`)
}
