import { env } from './config/env.js'
import { connectDB } from './config/db.js'
import { User } from './models/userModel.js'
import { Doctor } from './models/doctorModel.js'
import app from './server.js'

async function runDoctorTests() {
  console.log('\n--- STARTING DOCTOR MANAGEMENT TEST SUITE ---\n')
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

  // 1. Obtain Tokens for Admin, Doctor, and Patient
  console.log('1. Authenticating test roles...')

  const adminLogin = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@medicare.local', password: 'AdminPassword123!' }),
  })
  const adminData = await adminLogin.json()
  const adminToken = adminData.data.token

  const doctorLogin = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'doctor@medicare.local', password: 'DoctorPassword123!' }),
  })
  const doctorData = await doctorLogin.json()
  const doctorToken = doctorData.data.token

  const patientLogin = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'patient@medicare.local', password: 'PatientPassword123!' }),
  })
  const patientData = await patientLogin.json()
  const patientToken = patientData.data.token

  assert(!!adminToken && !!doctorToken && !!patientToken, 'Successfully retrieved tokens for all three roles')

  // 2. Patient Views Active Doctors (Without private info)
  console.log('\n2. Patient views doctor directory...')
  const dirRes = await fetch(`${BASE_URL}/doctors?page=1&limit=6`, {
    headers: { Authorization: `Bearer ${patientToken}` },
  })
  const dirData = await dirRes.json()
  assert(dirRes.status === 200, 'Patient can list doctors (HTTP 200)')
  assert(Array.isArray(dirData.data.doctors), 'Returns array of doctors')
  assert(dirData.data.pagination.page === 1, 'Pagination page matches 1')
  assert(dirData.data.doctors.length > 0, 'Active doctors returned')

  const sampleDoc = dirData.data.doctors[0]
  assert(sampleDoc.user === undefined, 'Doctor user private object is NOT exposed to patient')
  assert(sampleDoc.name !== undefined, 'Doctor display name is available to patient')
  assert(sampleDoc.specialization !== undefined, 'Specialization is visible')
  assert(sampleDoc.consultationFee !== undefined, 'Consultation fee is visible')

  // 3. Search Doctors by Name
  console.log('\n3. Searching doctor by name...')
  const searchRes = await fetch(`${BASE_URL}/doctors?search=Sarah`, {
    headers: { Authorization: `Bearer ${patientToken}` },
  })
  const searchData = await searchRes.json()
  assert(searchRes.status === 200, 'Search request successful')
  assert(
    searchData.data.doctors.some((d) => d.name.toLowerCase().includes('sarah')),
    'Search returned Dr. Sarah Smith',
  )

  // 4. Filter Doctors by Specialization
  console.log('\n4. Filtering doctors by specialization...')
  const filterRes = await fetch(`${BASE_URL}/doctors?specialization=Neurology`, {
    headers: { Authorization: `Bearer ${patientToken}` },
  })
  const filterData = await filterRes.json()
  assert(filterRes.status === 200, 'Filter request successful')
  assert(
    filterData.data.doctors.every((d) => d.specialization.toLowerCase() === 'neurology'),
    'All returned doctors match Neurology specialization',
  )

  // 5. Admin Creates New Doctor with Validation Checks
  console.log('\n5. Admin creates a new doctor profile...')
  const testDocEmail = `testdoc_${Date.now()}@medicare.test`
  const createDocRes = await fetch(`${BASE_URL}/doctors`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({
      name: 'Dr. Gregory House',
      email: testDocEmail,
      password: 'HousePassword123!',
      specialization: 'Diagnostic Medicine',
      qualifications: ['MBBS', 'MD - Internal Medicine'],
      experience: 20,
      consultationFee: 250,
      bio: 'Department Head of Diagnostic Medicine.',
    }),
  })
  const createDocData = await createDocRes.json()
  assert(createDocRes.status === 201, 'Admin can create doctor profile (HTTP 201)')
  assert(createDocData.data.doctor.specialization === 'Diagnostic Medicine', 'Doctor specialization saved')
  const newDoctorId = createDocData.data.doctor._id

  // 6. Validation: Patient tries to create doctor (RBAC check)
  console.log('\n6. Patient tries to create doctor (RBAC rejection)...')
  const patientCreateRes = await fetch(`${BASE_URL}/doctors`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${patientToken}`,
    },
    body: JSON.stringify({
      name: 'Fake Doctor',
      email: 'fake@medicare.test',
      password: 'Password123!',
      specialization: 'General',
    }),
  })
  assert(patientCreateRes.status === 403, 'Patient is FORBIDDEN (HTTP 403) from creating doctor profile')

  // 7. Validation: Server-side validation for negative fee / missing specialization
  console.log('\n7. Server-side validation tests...')
  const badFeeRes = await fetch(`${BASE_URL}/doctors`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({
      name: 'Dr. Invalid',
      email: `invalid_${Date.now()}@medicare.test`,
      password: 'Password123!',
      specialization: 'Surgery',
      qualifications: ['MBBS'],
      experience: 5,
      consultationFee: -50, // Negative fee!
    }),
  })
  assert(badFeeRes.status === 400, 'Negative consultation fee rejected with HTTP 400')

  // 8. Admin Deactivates and Activates Doctor Profile
  console.log('\n8. Admin deactivates doctor profile...')
  const deactivateRes = await fetch(`${BASE_URL}/doctors/${newDoctorId}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({ isActive: false }),
  })
  const deactivateData = await deactivateRes.json()
  assert(deactivateRes.status === 200, 'Admin can toggle doctor status')
  assert(deactivateData.data.isActive === false, 'Doctor status is now inactive')

  // 9. Deactivated Doctor is Hidden from Patients
  console.log('\n9. Verifying deactivated doctor is hidden from patients...')
  const patientCheckRes = await fetch(`${BASE_URL}/doctors/${newDoctorId}`, {
    headers: { Authorization: `Bearer ${patientToken}` },
  })
  assert(patientCheckRes.status === 404, 'Deactivated doctor returns 404 to patient')

  // 10. Admin Re-activates Doctor
  console.log('\n10. Admin re-activates doctor...')
  const reactivateRes = await fetch(`${BASE_URL}/doctors/${newDoctorId}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({ isActive: true }),
  })
  assert(reactivateRes.status === 200, 'Doctor successfully re-activated')

  // 11. Doctor Views & Updates Their Own Profile
  console.log('\n11. Doctor views and updates their own profile...')
  const meProfileRes = await fetch(`${BASE_URL}/doctors/me/profile`, {
    headers: { Authorization: `Bearer ${doctorToken}` },
  })
  const meProfileData = await meProfileRes.json()
  assert(meProfileRes.status === 200, 'Doctor can view self profile (HTTP 200)')

  const updateSelfRes = await fetch(`${BASE_URL}/doctors/me/profile`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${doctorToken}`,
    },
    body: JSON.stringify({
      bio: 'Updated bio by the physician directly.',
      consultationFee: 160,
      experience: 13,
      isActive: false, // Attempt to alter isActive should be ignored!
    }),
  })
  const updateSelfData = await updateSelfRes.json()
  assert(updateSelfRes.status === 200, 'Doctor can update permitted profile fields')
  assert(updateSelfData.data.doctor.bio === 'Updated bio by the physician directly.', 'Bio updated')
  assert(updateSelfData.data.doctor.consultationFee === 160, 'Consultation fee updated')
  assert(updateSelfData.data.doctor.isActive === true, 'isActive was protected and remained true')

  // Clean up test doctor
  await Doctor.findByIdAndDelete(newDoctorId)
  await User.deleteOne({ email: testDocEmail })

  console.log(`\n--- TEST RESULTS: ${testsPassed} PASSED, ${testsFailed} FAILED ---\n`)
  process.exit(testsFailed > 0 ? 1 : 0)
}

runDoctorTests().catch((err) => {
  console.error('[Doctor Test Error]', err)
  process.exit(1)
})
