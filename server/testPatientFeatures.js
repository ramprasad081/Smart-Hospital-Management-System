import { env } from './config/env.js'
import { connectDB } from './config/db.js'
import { User } from './models/userModel.js'
import { MedicalRecord } from './models/medicalRecordModel.js'
import app from './server.js'

async function runPatientTests() {
  console.log('\n--- STARTING PATIENT DASHBOARD & MEDICAL RECORDS TEST SUITE ---\n')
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

  // 1. Authenticate Patient
  console.log('1. Authenticating test patient...')
  const patientLogin = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'patient@medicare.local', password: 'PatientPassword123!' }),
  })
  const patientData = await patientLogin.json()
  const patientToken = patientData.data.token
  const patientId = patientData.data.user.id

  // Create second patient to verify records isolation
  const secondPatientEmail = `secondpatient_${Date.now()}@medicare.test`
  const secondPatientReg = await fetch(`${BASE_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Independent Patient',
      email: secondPatientEmail,
      password: 'SecurePassword123!',
    }),
  })
  const secondPatientData = await secondPatientReg.json()
  const secondPatientToken = secondPatientData.data.token

  assert(!!patientToken && !!secondPatientToken, 'Retrieved tokens for primary and secondary patients')

  // 2. Patient Views Profile
  console.log('\n2. Testing Patient Profile Retrieval...')
  const profileRes = await fetch(`${BASE_URL}/patient/profile`, {
    headers: { Authorization: `Bearer ${patientToken}` },
  })
  const profileData = await profileRes.json()
  assert(profileRes.status === 200, 'Profile retrieval returns HTTP 200')
  assert(profileData.data.profile.email === 'patient@medicare.local', 'Patient profile email matches')
  assert(profileData.data.profile.role === 'patient', 'Patient profile role is "patient"')

  // 3. Patient Updates Permitted Profile Details
  console.log('\n3. Testing Patient Profile Update...')
  const updateRes = await fetch(`${BASE_URL}/patient/profile`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${patientToken}`,
    },
    body: JSON.stringify({
      name: 'Alex Patient Updated',
      phone: '+1 555-0199',
      bloodGroup: 'O+',
      emergencyContact: {
        name: 'Maria Patient',
        phone: '+1 555-0198',
        relationship: 'Spouse',
      },
      address: '742 Evergreen Terrace, Springfield',
      role: 'admin', // Malicious attempt to escalate role
    }),
  })
  const updateData = await updateRes.json()
  assert(updateRes.status === 200, 'Profile update returns HTTP 200')
  assert(updateData.data.profile.name === 'Alex Patient Updated', 'Name updated successfully')
  assert(updateData.data.profile.phone === '+1 555-0199', 'Phone number updated')
  assert(updateData.data.profile.bloodGroup === 'O+', 'Blood group updated')
  assert(updateData.data.profile.role === 'patient', 'Role remains protected as "patient" (escalation blocked)')

  // 4. Clean up any existing records for test isolation
  await MedicalRecord.deleteMany({ patient: patientId })

  // 5. Patient Adds a Medical Record
  console.log('\n4. Patient Adds a Medical Record...')
  const addRecordRes = await fetch(`${BASE_URL}/patient/medical-records`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${patientToken}`,
    },
    body: JSON.stringify({
      title: 'Comprehensive Metabolic Panel (CMP)',
      type: 'Lab Report',
      recordDate: '2026-10-15',
      doctorName: 'Dr. Sarah Smith',
      diagnosis: 'Normal glucose and electrolyte balance',
      notes: 'Values within healthy reference ranges.',
    }),
  })
  const addRecordData = await addRecordRes.json()
  assert(addRecordRes.status === 201, 'Medical record created with HTTP 201')
  const recordId = addRecordData.data.record._id

  // 6. Patient Views Their Medical Records
  console.log('\n5. Patient lists their own medical records...')
  const listRecordsRes = await fetch(`${BASE_URL}/patient/medical-records`, {
    headers: { Authorization: `Bearer ${patientToken}` },
  })
  const listRecordsData = await listRecordsRes.json()
  assert(listRecordsRes.status === 200, 'Medical records list returns HTTP 200')
  assert(listRecordsData.data.records.length === 1, 'Returns 1 record for primary patient')
  assert(listRecordsData.data.records[0]._id === recordId, 'Record ID matches')

  // 7. Privacy: Second Patient CANNOT access first patient's medical records
  console.log('\n6. Privacy verification: Second patient cannot view first patient records...')
  const secondPatientListRes = await fetch(`${BASE_URL}/patient/medical-records`, {
    headers: { Authorization: `Bearer ${secondPatientToken}` },
  })
  const secondPatientListData = await secondPatientListRes.json()
  assert(secondPatientListData.data.records.length === 0, 'Second patient list is empty (0 records from other patients)')

  const directAccessRes = await fetch(`${BASE_URL}/patient/medical-records/${recordId}`, {
    headers: { Authorization: `Bearer ${secondPatientToken}` },
  })
  assert(
    directAccessRes.status === 403,
    'Direct access to another patient record returns HTTP 403 Forbidden',
  )

  // 8. Clean up
  await MedicalRecord.deleteMany({ patient: patientId })
  await User.deleteOne({ email: secondPatientEmail })

  console.log(`\n--- TEST RESULTS: ${testsPassed} PASSED, ${testsFailed} FAILED ---\n`)
  process.exit(testsFailed > 0 ? 1 : 0)
}

runPatientTests().catch((err) => {
  console.error('[Patient Test Error]', err)
  process.exit(1)
})
