import { env } from './config/env.js'
import { connectDB } from './config/db.js'
import { User } from './models/userModel.js'
import { Doctor } from './models/doctorModel.js'
import { Appointment } from './models/appointmentModel.js'
import { MedicalRecord } from './models/medicalRecordModel.js'

async function runMedicalRecordsTests() {
  console.log('\n--- STARTING PROMPT 9 SECURE MEDICAL RECORDS TEST SUITE ---\n')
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

  // 1. Establish User Personas
  console.log('1. Authenticating Doctor, Patient A, Patient B, and Admin...')
  const docLogin = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'doctor@medicare.local', password: 'DoctorPassword123!' }),
  })
  const docData = await docLogin.json()
  const doctorToken = docData.data?.token
  const doctorUserId = docData.data?.user?.id
  const doctorProfile = await Doctor.findOne({ user: doctorUserId })
  assert(!!doctorToken && !!doctorProfile, 'Attending doctor authenticated')

  const patientALogin = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'patient@medicare.local', password: 'PatientPassword123!' }),
  })
  const patientAData = await patientALogin.json()
  const patientAToken = patientAData.data?.token
  const patientAId = patientAData.data?.user?.id
  assert(!!patientAToken && !!patientAId, 'Patient A authenticated')

  // Patient B (Unrelated second patient)
  const patientBEmail = `patient_b_${Date.now()}@medicare.test`
  const patientBReg = await fetch(`${BASE_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Patient B (Cross-Patient Test)',
      email: patientBEmail,
      password: 'PatientBPassword123!',
    }),
  })
  const patientBData = await patientBReg.json()
  const patientBToken = patientBData.data?.token
  const patientBId = patientBData.data?.user?.id
  assert(!!patientBToken && !!patientBId, 'Patient B registered and authenticated')

  const adminLogin = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@medicare.local', password: 'AdminPassword123!' }),
  })
  const adminData = await adminLogin.json()
  const adminToken = adminData.data?.token
  assert(!!adminToken, 'Admin authenticated')

  // 2. Establish Appointment Relationship between Doctor and Patient A
  console.log('\n2. Establishing clinical consultation relationship for Patient A...')
  const testDate = '2026-12-20'
  await Appointment.deleteMany({ doctor: doctorProfile._id, patient: patientAId })

  const consultationAppt = await Appointment.create({
    patient: patientAId,
    doctor: doctorProfile._id,
    date: testDate,
    timeSlot: '15:00',
    reason: 'Asthma and respiratory allergy evaluation',
    status: 'Confirmed',
  })
  assert(!!consultationAppt, 'Consultation relationship established for Patient A')

  // 3. Security Check: Doctor CANNOT create record for Patient B (no consultation)
  console.log('\n3. Relationship check: Doctor attempts to file record for Patient B without appointment...')
  const unauthorizedCreateRes = await fetch(`${BASE_URL}/medical-records`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${doctorToken}`,
    },
    body: JSON.stringify({
      patientId: patientBId,
      title: 'Unlawful Consultation Chart',
      visitDate: testDate,
      diagnosis: 'Unauthorized diagnosis',
    }),
  })
  assert(
    unauthorizedCreateRes.status === 403,
    'Filing record for patient without consultation relationship rejected with HTTP 403 Forbidden',
  )

  // 4. Authorized Doctor creates clinical record for Patient A (Requirement 1, 2, 3)
  console.log('\n4. Doctor creates clinical visit record for Patient A with diagnosis, medications, follow-up...')
  const createRecordRes = await fetch(`${BASE_URL}/medical-records`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${doctorToken}`,
    },
    body: JSON.stringify({
      patientId: patientAId,
      title: 'Pulmonary Function Assessment',
      type: 'Diagnosis',
      visitDate: testDate,
      diagnosis: 'Mild Persistent Bronchial Asthma with Seasonal Allergic Rhinitis',
      prescribedMedications: [
        {
          name: 'Albuterol Sulfate Inhaler',
          dosage: '90 mcg/actuation',
          frequency: '2 puffs every 4-6 hours as needed',
          duration: '30 days',
          instructions: 'Rinse mouth with water after inhalation',
        },
        {
          name: 'Fluticasone Propionate',
          dosage: '50 mcg/spray',
          frequency: '1 spray in each nostril daily',
          duration: '60 days',
          instructions: 'Administer every morning',
        },
      ],
      clinicalNotes:
        'Spirometry demonstrated mild obstruction reversible with bronchodilator. Trigger avoidance advised.',
      followUp: {
        required: true,
        date: '2027-01-20',
        instructions: 'Repeat spirometry and peak flow meter review in 4 weeks',
      },
    }),
  })

  const createRecordData = await createRecordRes.json()
  assert(createRecordRes.status === 201, 'Clinical record created with HTTP 201 Created')
  const recordId = createRecordData.data?.record?._id
  assert(!!recordId, 'Record ID assigned')

  // Verify Educational Disclaimer Header
  assert(
    createRecordRes.headers.get('x-educational-disclaimer') !== null,
    'Educational disclaimer header present on response',
  )

  // Verify Audit Trail on Creation (Requirement 9)
  const createdRecord = createRecordData.data?.record
  assert(
    Array.isArray(createdRecord.auditTrail) && createdRecord.auditTrail.length === 1,
    'Audit trail initialized with creation entry',
  )
  assert(
    createdRecord.auditTrail[0].action === 'Created',
    'Audit action is "Created"',
  )
  assert(
    createdRecord.auditTrail[0].performedBy.toString() === doctorUserId.toString(),
    'Audit actor matches attending doctor ID',
  )

  // Verify Model Fields (Requirement 2)
  assert(createdRecord.visitDate === testDate, 'visitDate stored accurately')
  assert(
    createdRecord.diagnosis ===
      'Mild Persistent Bronchial Asthma with Seasonal Allergic Rhinitis',
    'Diagnosis stored accurately',
  )
  assert(
    createdRecord.prescribedMedications.length === 2,
    'Prescribed medication details stored with dosage, frequency, and duration',
  )
  assert(
    createdRecord.followUp.required === true && createdRecord.followUp.date === '2027-01-20',
    'Follow-up schedule stored',
  )

  // 5. Patient A Reads Their Own Record (Requirement 4)
  console.log('\n5. Patient A retrieves their medical records...')
  const patientAReadListRes = await fetch(`${BASE_URL}/medical-records`, {
    headers: { Authorization: `Bearer ${patientAToken}` },
  })
  const patientAReadListData = await patientAReadListRes.json()
  assert(patientAReadListRes.status === 200, 'Patient A can query /api/medical-records')
  assert(
    patientAReadListData.data.records.some((r) => r._id === recordId),
    'Patient A sees their newly created pulmonary assessment record',
  )

  const patientAReadSingleRes = await fetch(`${BASE_URL}/medical-records/${recordId}`, {
    headers: { Authorization: `Bearer ${patientAToken}` },
  })
  assert(patientAReadSingleRes.status === 200, 'Patient A can fetch individual record by ID')

  // 6. Cross-Patient Security: Patient B CANNOT Read Patient A's Record (Requirement 4, 5, 12)
  console.log('\n6. Cross-patient isolation check: Patient B attempts to access Patient A’s records...')
  const patientBListRes = await fetch(`${BASE_URL}/medical-records`, {
    headers: { Authorization: `Bearer ${patientBToken}` },
  })
  const patientBListData = await patientBListRes.json()
  assert(
    !patientBListData.data.records.some((r) => r._id === recordId),
    'Patient B list does NOT contain Patient A’s confidential record',
  )

  const patientBDirectReadRes = await fetch(`${BASE_URL}/medical-records/${recordId}`, {
    headers: { Authorization: `Bearer ${patientBToken}` },
  })
  assert(
    patientBDirectReadRes.status === 403,
    'Direct unauthorized access by Patient B rejected with HTTP 403 Forbidden',
  )

  // 7. Security Check: Admin CANNOT view or modify clinical records (Requirement 5 & HIPAA Privacy)
  console.log('\n7. Privacy check: Administrator attempts to view Patient A’s clinical records...')
  const adminListRes = await fetch(`${BASE_URL}/medical-records`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  })
  assert(adminListRes.status === 403, 'Admin access to /medical-records denied with HTTP 403 Forbidden')

  const adminDirectReadRes = await fetch(`${BASE_URL}/medical-records/${recordId}`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  })
  assert(
    adminDirectReadRes.status === 403,
    'Admin access to single medical record denied with HTTP 403 Forbidden',
  )

  // 8. Public & Unauthenticated Security Checks (Requirement 6)
  console.log('\n8. Public API and Unauthenticated check...')
  const unauthRes = await fetch(`${BASE_URL}/medical-records`)
  assert(unauthRes.status === 401, 'Unauthenticated request rejected with HTTP 401')

  const publicDocRes = await fetch(`${BASE_URL}/doctors/${doctorProfile._id}`, {
    headers: { Authorization: `Bearer ${patientAToken}` },
  })
  const publicDocData = await publicDocRes.json()
  assert(
    publicDocData.data.doctor.records === undefined &&
      publicDocData.data.doctor.medicalRecords === undefined,
    'Doctor profile directory never exposes patient medical records',
  )

  // 9. Doctor Updates Record & Audit Trail Appended (Requirement 7 & 9)
  console.log('\n9. Doctor updates clinical record and verifies audit trail...')
  const updateRes = await fetch(`${BASE_URL}/medical-records/${recordId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${doctorToken}`,
    },
    body: JSON.stringify({
      diagnosis: 'Mild Persistent Bronchial Asthma (Stable on Inhaled Steroid)',
      clinicalNotes: 'Patient reports symptom relief with no nocturnal awakenings.',
      followUp: {
        required: true,
        date: '2027-02-20',
        instructions: 'Routine follow-up in 8 weeks',
      },
      patient: doctorUserId, // Tampering attempt: should NOT modify patient owner
    }),
  })

  const updateData = await updateRes.json()
  assert(updateRes.status === 200, 'Record updated successfully with HTTP 200')
  const updatedRecord = updateData.data.record
  assert(
    updatedRecord.diagnosis === 'Mild Persistent Bronchial Asthma (Stable on Inhaled Steroid)',
    'Diagnosis updated',
  )
  assert(
    updatedRecord.patient.toString() === patientAId.toString(),
    'Patient owner ID remains untampered and immutable',
  )
  assert(
    updatedRecord.auditTrail.length === 2,
    'Audit trail has 2 entries (Created and Updated)',
  )
  assert(
    updatedRecord.auditTrail[1].action === 'Updated',
    'Second audit entry action is "Updated"',
  )

  // 10. Patient attempts to modify clinical record -> MUST FAIL
  console.log('\n10. Permission check: Patient attempts to modify clinical diagnosis...')
  const patientModifyRes = await fetch(`${BASE_URL}/medical-records/${recordId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${patientAToken}`,
    },
    body: JSON.stringify({ diagnosis: 'Tampered Diagnosis' }),
  })
  assert(
    patientModifyRes.status === 403,
    'Patient attempt to modify clinical record rejected with HTTP 403 Forbidden',
  )

  // Clean up
  await MedicalRecord.findByIdAndDelete(recordId)
  await Appointment.findByIdAndDelete(consultationAppt._id)
  await User.findByIdAndDelete(patientBId)

  console.log(`\n--- PROMPT 9 TEST RESULTS: ${testsPassed} PASSED, ${testsFailed} FAILED ---\n`)
  process.exit(testsFailed > 0 ? 1 : 0)
}

runMedicalRecordsTests().catch((err) => {
  console.error('[Medical Records Test Error]', err)
  process.exit(1)
})
