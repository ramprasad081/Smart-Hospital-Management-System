import { env } from './config/env.js'
import { connectDB } from './config/db.js'
import { User } from './models/userModel.js'
import { Doctor } from './models/doctorModel.js'
import { Appointment } from './models/appointmentModel.js'
import { MedicalRecord } from './models/medicalRecordModel.js'
import app from './server.js'

async function runDoctorClinicalTests() {
  console.log('\n--- STARTING DOCTOR DASHBOARD & CLINICAL RECORDS TEST SUITE ---\n')
  await connectDB()

  const BASE_URL = `http://localhost:${env.PORT}/api`
  let testsPassed = 0
  let testsFailed = 0

  function assert(condition, message) {
    if (condition) {
      console.log(`[PASS] ${message}`)
      testsPassed++
    } else {
      console.error(`[FAIL] ${message}`)
      testsFailed++
    }
  }

  // 1. Authenticate Doctor and Patients
  console.log('1. Authenticating test doctor and patients...')
  const docLogin = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'doctor@medicare.local', password: 'DoctorPassword123!' }),
  })
  const docData = await docLogin.json()
  const doctorToken = docData.data.token
  const doctorUserId = docData.data.user.id

  const doctorProfile = await Doctor.findOne({ user: doctorUserId })
  assert(!!doctorProfile, `Doctor profile active: ${doctorProfile.specialization}`)

  const patientLogin = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'patient@medicare.local', password: 'PatientPassword123!' }),
  })
  const patientData = await patientLogin.json()
  const patientId = patientData.data.user.id
  const patientToken = patientData.data.token

  // Create an unrelated patient who has NEVER booked this doctor
  const strangerEmail = `stranger_${Date.now()}@medicare.test`
  const strangerReg = await fetch(`${BASE_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Stranger Patient',
      email: strangerEmail,
      password: 'StrangerPassword123!',
    }),
  })
  const strangerData = await strangerReg.json()
  const strangerPatientId = strangerData.data.user.id

  assert(!!doctorToken && !!patientId && !!strangerPatientId, 'All user identities established')

  // 2. Doctor Dashboard Overview
  console.log('\n2. Testing Doctor Dashboard overview endpoint...')
  const dashRes = await fetch(`${BASE_URL}/doctor/dashboard`, {
    headers: { Authorization: `Bearer ${doctorToken}` },
  })
  const dashData = await dashRes.json()
  assert(dashRes.status === 200, 'Doctor dashboard returns HTTP 200')
  assert(dashData.data.doctor.role === 'doctor', 'Doctor role is doctor')
  assert(dashData.data.doctor.specialization === doctorProfile.specialization, 'Specialization displayed')

  // 3. Establish consultation appointment for authorized patient
  const testDate = '2026-12-01'
  const testSlot = '11:00'
  await Appointment.deleteMany({ doctor: doctorProfile._id, patient: patientId })

  const appt = await Appointment.create({
    patient: patientId,
    doctor: doctorProfile._id,
    date: testDate,
    timeSlot: testSlot,
    reason: 'Hypertension and cardiac stress assessment',
    status: 'Pending',
  })

  // 4. Doctor Confirms then Completes Appointment
  console.log('\n3. Testing doctor status transitions (Confirm & Complete)...')
  const confirmRes = await fetch(`${BASE_URL}/appointments/${appt._id}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${doctorToken}`,
    },
    body: JSON.stringify({ status: 'Confirmed', notes: 'Confirmed by Dr. Sarah Smith' }),
  })
  const confirmData = await confirmRes.json()
  assert(confirmRes.status === 200, 'Doctor can confirm appointment')
  assert(confirmData.data.appointment.status === 'Confirmed', 'Status is Confirmed')

  const completeRes = await fetch(`${BASE_URL}/appointments/${appt._id}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${doctorToken}`,
    },
    body: JSON.stringify({ status: 'Completed', notes: 'Consultation conducted; charts updated' }),
  })
  const completeData = await completeRes.json()
  assert(completeRes.status === 200, 'Doctor can complete appointment')
  assert(completeData.data.appointment.status === 'Completed', 'Status is Completed')

  // 5. Doctor views authorized patients registry
  console.log('\n4. Doctor queries authorized patient registry...')
  const patientsRes = await fetch(`${BASE_URL}/doctor/patients`, {
    headers: { Authorization: `Bearer ${doctorToken}` },
  })
  const patientsData = await patientsRes.json()
  assert(patientsRes.status === 200, 'Authorized patients endpoint returns HTTP 200')
  assert(
    patientsData.data.patients.some((p) => p.id === patientId),
    'Authorized patient appears in doctor’s patient registry',
  )
  assert(
    !patientsData.data.patients.some((p) => p.id === strangerPatientId),
    'Stranger patient does NOT appear in doctor’s patient registry',
  )

  // 6. Security Check: Doctor CANNOT access unrelated patient records (Requirement 5)
  console.log('\n5. Privacy check: Doctor attempts to access unrelated patient records...')
  const strangerRecordsRes = await fetch(
    `${BASE_URL}/doctor/patients/${strangerPatientId}/records`,
    {
      headers: { Authorization: `Bearer ${doctorToken}` },
    },
  )
  assert(
    strangerRecordsRes.status === 403,
    'Access to unrelated patient records denied with HTTP 403 Forbidden',
  )

  // 7. Security Check: Doctor CANNOT create medical record for unrelated patient
  console.log('\n6. Permission check: Doctor attempts to file record for unrelated patient...')
  const strangerPostRes = await fetch(`${BASE_URL}/doctor/patients/${strangerPatientId}/records`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${doctorToken}`,
    },
    body: JSON.stringify({
      title: 'Illegitimate Diagnosis',
      recordDate: '2026-11-20',
      diagnosis: 'Unauthorized entry',
    }),
  })
  assert(
    strangerPostRes.status === 403,
    'Filing medical record for unrelated patient rejected with HTTP 403 Forbidden',
  )

  // 8. Doctor creates medical visit record for authorized patient (Requirement 7)
  console.log('\n7. Doctor creates clinical visit record for authorized patient...')
  const createRecordRes = await fetch(`${BASE_URL}/doctor/patients/${patientId}/records`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${doctorToken}`,
    },
    body: JSON.stringify({
      title: 'Post-Consultation Cardiology Evaluation',
      type: 'Diagnosis',
      recordDate: testDate,
      diagnosis: 'Stage 1 Essential Hypertension with sinus rhythm',
      medications: [
        { name: 'Lisinopril', dosage: '10mg', frequency: 'Once daily in morning' },
        { name: 'Amlodipine', dosage: '5mg', frequency: 'Once daily in evening' },
      ],
      notes: 'Advised sodium restriction and 30-minute daily aerobic walking.',
    }),
  })
  const createRecordData = await createRecordRes.json()
  assert(createRecordRes.status === 201, 'Clinical record created with HTTP 201')
  const newRecordId = createRecordData.data.record._id

  // 9. Doctor updates their own clinical visit record
  console.log('\n8. Doctor updates authored clinical record...')
  const updateRecordRes = await fetch(`${BASE_URL}/doctor/records/${newRecordId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${doctorToken}`,
    },
    body: JSON.stringify({
      diagnosis: 'Stage 1 Essential Hypertension (Well-Controlled)',
      notes: 'Follow-up in 8 weeks with blood pressure log.',
    }),
  })
  const updateRecordData = await updateRecordRes.json()
  assert(updateRecordRes.status === 200, 'Clinical record update returns HTTP 200')
  assert(
    updateRecordData.data.record.diagnosis ===
      'Stage 1 Essential Hypertension (Well-Controlled)',
    'Diagnosis updated successfully',
  )

  // 10. Doctor Availability Settings (Requirement 6)
  console.log('\n9. Doctor updates permitted availability settings...')
  const updateAvailRes = await fetch(`${BASE_URL}/doctors/me/profile`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${doctorToken}`,
    },
    body: JSON.stringify({
      availability: {
        days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday'],
        workingHours: { start: '08:30', end: '16:30' },
      },
      role: 'admin', // Escalation attempt
    }),
  })
  const updateAvailData = await updateAvailRes.json()
  assert(updateAvailRes.status === 200, 'Availability settings updated successfully')
  assert(
    updateAvailData.data.doctor.availability.workingHours.start === '08:30',
    'Working hours start updated',
  )
  assert(
    updateAvailData.data.doctor.user.role === 'doctor',
    'Doctor role remains "doctor" (escalation blocked)',
  )

  // Clean up
  await Appointment.deleteMany({ doctor: doctorProfile._id, date: testDate })
  await MedicalRecord.findByIdAndDelete(newRecordId)
  await User.deleteOne({ email: strangerEmail })

  console.log(`\n--- TEST RESULTS: ${testsPassed} PASSED, ${testsFailed} FAILED ---\n`)
  process.exit(testsFailed > 0 ? 1 : 0)
}

runDoctorClinicalTests().catch((err) => {
  console.error('[Doctor Clinical Test Error]', err)
  process.exit(1)
})
