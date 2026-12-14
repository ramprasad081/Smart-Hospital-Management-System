import { env } from './config/env.js'
import { connectDB } from './config/db.js'
import { User } from './models/userModel.js'
import { Doctor } from './models/doctorModel.js'
import { Appointment } from './models/appointmentModel.js'

async function runAdminDashboardTests() {
  console.log('\n--- STARTING PROMPT 8 ADMIN DASHBOARD TEST SUITE ---\n')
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

  // 1. Authenticate Personas: Admin, Doctor, Patient
  console.log('1. Setting up authentication for Admin, Doctor, and Patient personas...')
  const adminLogin = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@medicare.local', password: 'AdminPassword123!' }),
  })
  const adminData = await adminLogin.json()
  const adminToken = adminData.data?.token
  const adminUserId = adminData.data?.user?.id
  assert(adminLogin.status === 200 && !!adminToken, 'Admin logged in successfully')

  const doctorLogin = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'doctor@medicare.local', password: 'DoctorPassword123!' }),
  })
  const doctorData = await doctorLogin.json()
  const doctorToken = doctorData.data?.token
  assert(doctorLogin.status === 200 && !!doctorToken, 'Doctor logged in successfully')

  const patientLogin = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'patient@medicare.local', password: 'PatientPassword123!' }),
  })
  const patientData = await patientLogin.json()
  const patientToken = patientData.data?.token
  const patientUserId = patientData.data?.user?.id
  assert(patientLogin.status === 200 && !!patientToken, 'Patient logged in successfully')

  // 2. Role-Based Access Control on Admin Endpoints
  console.log('\n2. Testing RBAC restrictions on admin endpoints...')
  const unauthRes = await fetch(`${BASE_URL}/admin/dashboard`)
  assert(unauthRes.status === 401, 'Unauthenticated access to /admin/dashboard rejected with HTTP 401')

  const patientForbidden = await fetch(`${BASE_URL}/admin/dashboard`, {
    headers: { Authorization: `Bearer ${patientToken}` },
  })
  assert(patientForbidden.status === 403, 'Patient access to /admin/dashboard forbidden with HTTP 403')

  const docForbidden = await fetch(`${BASE_URL}/admin/dashboard`, {
    headers: { Authorization: `Bearer ${doctorToken}` },
  })
  assert(docForbidden.status === 403, 'Doctor access to /admin/dashboard forbidden with HTTP 403')

  // 3. Dashboard KPI Metrics from real MongoDB data
  console.log('\n3. Testing GET /api/admin/dashboard metrics...')
  const dashRes = await fetch(`${BASE_URL}/admin/dashboard`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  })
  const dashData = await dashRes.json()
  assert(dashRes.status === 200, 'Admin dashboard returns HTTP 200')
  assert(typeof dashData.data.metrics.patients === 'number', 'Registered patient count returned')
  assert(typeof dashData.data.metrics.activeDoctors === 'number', 'Active doctor count returned')
  assert(typeof dashData.data.metrics.appointments.total === 'number', 'Total appointments count returned')
  assert(
    dashData.data.metrics.appointments.pending !== undefined,
    'Appointment status breakdown included (pending, confirmed, completed)',
  )
  assert(Array.isArray(dashData.data.recentRegistrations), 'Recent user registrations array provided')

  // 4. User Directory, Search, Role Filtering & Pagination
  console.log('\n4. Testing GET /api/admin/users (filtering, search, pagination)...')
  const usersRes = await fetch(`${BASE_URL}/admin/users?page=1&limit=5`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  })
  const usersData = await usersRes.json()
  assert(usersRes.status === 200, 'Admin users list returned with HTTP 200')
  assert(Array.isArray(usersData.data.users), 'Users array returned')
  assert(usersData.data.pagination.page === 1, 'Pagination page matches 1')
  assert(usersData.data.pagination.limit === 5, 'Pagination limit matches 5')
  assert(
    usersData.data.users.every((u) => u.password === undefined),
    'Security check: Password hashes strictly excluded from all user records',
  )

  // Search by email
  const searchRes = await fetch(`${BASE_URL}/admin/users?search=patient@medicare.local`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  })
  const searchData = await searchRes.json()
  assert(
    searchData.data.users.some((u) => u.email === 'patient@medicare.local'),
    'Search by email successfully returns targeted user',
  )

  // Filter by role
  const roleFilterRes = await fetch(`${BASE_URL}/admin/users?role=doctor`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  })
  const roleFilterData = await roleFilterRes.json()
  assert(
    roleFilterData.data.users.every((u) => u.role === 'doctor'),
    'Role filter returns strictly doctor accounts',
  )

  // 5. Account Provisioning
  console.log('\n5. Testing admin user provisioning (POST /api/admin/users)...')
  const tempEmail = `test_staff_${Date.now()}@medicare.test`
  const provRes = await fetch(`${BASE_URL}/admin/users`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({
      name: 'Provisioned Nurse',
      email: tempEmail,
      password: 'StaffPassword123!',
      role: 'admin',
    }),
  })
  const provData = await provRes.json()
  assert(provRes.status === 201, 'Admin can provision new administrative staff account')
  const provUserId = provData.data.user.id
  assert(provData.data.user.password === undefined, 'Provisioned response excludes password')

  // Duplicate email check
  const dupRes = await fetch(`${BASE_URL}/admin/users`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({
      name: 'Duplicate Staff',
      email: tempEmail,
      password: 'StaffPassword123!',
      role: 'admin',
    }),
  })
  assert(dupRes.status === 409, 'Duplicate account provisioning rejected with HTTP 409')

  // 6. Account Activation / Deactivation & Protection Against Self-Deactivation
  console.log('\n6. Testing account deactivation, re-activation, and self-deactivation guard...')
  // Attempt to deactivate own logged-in admin account -> MUST FAIL
  const selfDeactRes = await fetch(`${BASE_URL}/admin/users/${adminUserId}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({ isActive: false }),
  })
  assert(selfDeactRes.status === 400, 'Self-deactivation of admin account prohibited with HTTP 400')

  // Deactivate the provisioned staff user
  const deactRes = await fetch(`${BASE_URL}/admin/users/${provUserId}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({ isActive: false }),
  })
  assert(deactRes.status === 200, 'Admin can deactivate eligible user account')

  // Verify deactivated user cannot log in
  const blockedLoginRes = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: tempEmail, password: 'StaffPassword123!' }),
  })
  assert(blockedLoginRes.status === 403, 'Deactivated user login rejected with HTTP 403 Forbidden')

  // Re-activate the staff user
  const reactRes = await fetch(`${BASE_URL}/admin/users/${provUserId}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({ isActive: true }),
  })
  assert(reactRes.status === 200, 'Admin can re-activate account successfully')

  // Verify re-activated user can log in
  const restoreLoginRes = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: tempEmail, password: 'StaffPassword123!' }),
  })
  assert(restoreLoginRes.status === 200, 'Re-activated user can log in successfully')

  // 7. Appointments Query, Multi-criteria Filtering & Cancellation
  console.log('\n7. Testing GET /api/admin/appointments and cancellation...')
  const docProfile = await Doctor.findOne({ isActive: true })

  // Create a test appointment
  const testAppt = await Appointment.create({
    patient: patientUserId,
    doctor: docProfile._id,
    date: '2026-12-15',
    timeSlot: '14:30',
    reason: 'Routine quarterly checkup',
    status: 'Pending',
  })

  // Query appointments as admin
  const apptsRes = await fetch(`${BASE_URL}/admin/appointments?status=Pending&date=2026-12-15`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  })
  const apptsData = await apptsRes.json()
  assert(apptsRes.status === 200, 'Admin appointments endpoint returns HTTP 200')
  assert(
    apptsData.data.appointments.some((a) => a._id === testAppt._id.toString()),
    'Created test appointment appears in filtered admin query',
  )
  assert(
    apptsData.data.appointments[0].patient.name !== undefined,
    'Patient object populated on appointment record',
  )
  assert(
    apptsData.data.appointments[0].doctor.specialization !== undefined,
    'Doctor object populated on appointment record',
  )

  // Admin cancel appointment
  const cancelRes = await fetch(`${BASE_URL}/admin/appointments/${testAppt._id}/cancel`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({ reason: 'Admin test cancellation' }),
  })
  const cancelData = await cancelRes.json()
  assert(cancelRes.status === 200, 'Admin can cancel appointment')
  assert(cancelData.data.appointment.status === 'Cancelled', 'Appointment status is Cancelled')

  // 8. Privacy & Confidentiality (Requirement 9)
  console.log('\n8. Privacy verification: Admin prohibited from viewing clinical medical records...')
  const adminMedRecordsRes = await fetch(
    `${BASE_URL}/doctor/patients/${patientUserId}/records`,
    {
      headers: { Authorization: `Bearer ${adminToken}` },
    },
  )
  assert(
    adminMedRecordsRes.status === 403,
    'Admin access to clinical patient records strictly denied with HTTP 403 Forbidden',
  )

  const adminPostRecordRes = await fetch(
    `${BASE_URL}/doctor/patients/${patientUserId}/records`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        title: 'Unauthorized Admin Chart',
        diagnosis: 'Violation',
      }),
    },
  )
  assert(
    adminPostRecordRes.status === 403,
    'Admin filing of clinical medical record strictly denied with HTTP 403 Forbidden',
  )

  // Clean up
  await Appointment.findByIdAndDelete(testAppt._id)
  await User.findByIdAndDelete(provUserId)

  console.log(`\n--- PROMPT 8 TEST RESULTS: ${testsPassed} PASSED, ${testsFailed} FAILED ---\n`)
  process.exit(testsFailed > 0 ? 1 : 0)
}

runAdminDashboardTests().catch((err) => {
  console.error('[Admin Dashboard Test Error]', err)
  process.exit(1)
})
