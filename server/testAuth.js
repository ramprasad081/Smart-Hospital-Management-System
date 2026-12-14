import jwt from 'jsonwebtoken'
import { env } from './config/env.js'
import { connectDB } from './config/db.js'
import { User } from './models/userModel.js'
import app from './server.js'

async function runTests() {
  console.log('\n--- STARTING AUTHENTICATION & RBAC TEST SUITE ---\n')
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

  // Cleanup test users before running
  const testEmail = `testpatient_${Date.now()}@medicare.test`
  await User.deleteMany({ email: /@medicare\.test$/ })

  // 1. Patient Registration - Success
  console.log('\n1. Testing Patient Registration (Success)...')
  const regRes = await fetch(`${BASE_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Test Patient',
      email: testEmail,
      password: 'StrongPassword123!',
    }),
  })
  const regData = await regRes.json()
  assert(regRes.status === 201, 'Registration returns HTTP 201')
  assert(regData.success === true, 'Response has success=true')
  assert(!!regData.data?.token, 'Response returns a JWT token')
  assert(regData.data?.user?.role === 'patient', 'Registered role is "patient"')
  assert(regData.data?.user?.password === undefined, 'Password hash is NOT exposed in response')
  assert(JSON.stringify(regData).includes(env.JWT_SECRET) === false, 'JWT secret is NOT exposed in response')

  const patientToken = regData.data?.token

  // 2. Prevent Admin Self-Assignment during Public Registration
  console.log('\n2. Testing Admin Role Self-Assignment Prevention...')
  const adminSpoofRes = await fetch(`${BASE_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Hacker User',
      email: `hacker_${Date.now()}@medicare.test`,
      password: 'HackerPassword123!',
      role: 'admin',
    }),
  })
  const adminSpoofData = await adminSpoofRes.json()
  assert(adminSpoofRes.status === 400, 'Admin self-assignment returns HTTP 400')
  assert(adminSpoofData.success === false, 'Admin self-assignment request rejected')

  // 3. Duplicate Email Prevention
  console.log('\n3. Testing Duplicate Email Handling...')
  const dupRes = await fetch(`${BASE_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Duplicate Patient',
      email: testEmail,
      password: 'AnotherPassword123!',
    }),
  })
  const dupData = await dupRes.json()
  assert(dupRes.status === 409, 'Duplicate registration returns HTTP 409 Conflict')
  assert(dupData.success === false, 'Duplicate registration denied')

  // 4. Input Validation (Short password & invalid email)
  console.log('\n4. Testing Input Validation...')
  const shortPassRes = await fetch(`${BASE_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Invalid User',
      email: 'invalid-email',
      password: '123',
    }),
  })
  assert(shortPassRes.status === 400, 'Invalid inputs return HTTP 400 Bad Request')

  // 5. Login - Successful
  console.log('\n5. Testing Login (Success)...')
  const loginRes = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: testEmail,
      password: 'StrongPassword123!',
    }),
  })
  const loginData = await loginRes.json()
  assert(loginRes.status === 200, 'Valid login returns HTTP 200')
  assert(!!loginData.data?.token, 'Login returns JWT token')
  assert(loginData.data?.user?.email === testEmail, 'User email matches')
  assert(loginData.data?.user?.password === undefined, 'Login response does not expose password hash')

  // 6. Login - Incorrect Password
  console.log('\n6. Testing Login (Incorrect Password)...')
  const badLoginRes = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: testEmail,
      password: 'WrongPassword999!',
    }),
  })
  const badLoginData = await badLoginRes.json()
  assert(badLoginRes.status === 401, 'Incorrect password returns HTTP 401 Unauthorized')
  assert(badLoginData.success === false, 'Incorrect password denied')

  // 7. Protected Route - No Token (Unauthorized Access)
  console.log('\n7. Testing Protected Route Without Token...')
  const noTokenRes = await fetch(`${BASE_URL}/auth/me`)
  assert(noTokenRes.status === 401, 'Accessing protected route without token returns HTTP 401')

  // 8. Protected Route - Invalid & Expired Token
  console.log('\n8. Testing Expired and Tampered Tokens...')
  const expiredToken = jwt.sign(
    { userId: regData.data.user.id, role: 'patient' },
    env.JWT_SECRET,
    { expiresIn: '0s' },
  )
  const expiredRes = await fetch(`${BASE_URL}/auth/me`, {
    headers: { Authorization: `Bearer ${expiredToken}` },
  })
  const expiredData = await expiredRes.json()
  assert(expiredRes.status === 401, 'Expired token returns HTTP 401')
  assert(expiredData.message.toLowerCase().includes('expired'), 'Response message specifies expiration')

  const tamperedRes = await fetch(`${BASE_URL}/auth/me`, {
    headers: { Authorization: 'Bearer this.is.a.tampered.token' },
  })
  assert(tamperedRes.status === 401, 'Tampered token returns HTTP 401')

  // 9. Role-Based Access Control (Patient -> Doctor and Admin areas)
  console.log('\n9. Testing Role-Based Authorization Restrictions...')
  const patientToPatientArea = await fetch(`${BASE_URL}/patient/dashboard`, {
    headers: { Authorization: `Bearer ${patientToken}` },
  })
  assert(patientToPatientArea.status === 200, 'Patient can access Patient dashboard')

  const patientToDoctorArea = await fetch(`${BASE_URL}/doctor/dashboard`, {
    headers: { Authorization: `Bearer ${patientToken}` },
  })
  assert(patientToDoctorArea.status === 403, 'Patient is FORBIDDEN (HTTP 403) from Doctor dashboard')

  const patientToAdminArea = await fetch(`${BASE_URL}/admin/dashboard`, {
    headers: { Authorization: `Bearer ${patientToken}` },
  })
  assert(patientToAdminArea.status === 403, 'Patient is FORBIDDEN (HTTP 403) from Admin dashboard')

  // 10. Role-Based Access Control - Doctor and Admin Access
  console.log('\n10. Testing Doctor and Admin Role Access...')
  // Login as Doctor
  const docLoginRes = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'doctor@medicare.local',
      password: 'DoctorPassword123!',
    }),
  })
  const docLoginData = await docLoginRes.json()
  const docToken = docLoginData.data?.token

  const docToDocArea = await fetch(`${BASE_URL}/doctor/dashboard`, {
    headers: { Authorization: `Bearer ${docToken}` },
  })
  assert(docToDocArea.status === 200, 'Doctor can access Doctor dashboard')

  const docToAdminArea = await fetch(`${BASE_URL}/admin/dashboard`, {
    headers: { Authorization: `Bearer ${docToken}` },
  })
  assert(docToAdminArea.status === 403, 'Doctor is FORBIDDEN (HTTP 403) from Admin dashboard')

  // Login as Admin
  const adminLoginRes = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'admin@medicare.local',
      password: 'AdminPassword123!',
    }),
  })
  const adminLoginData = await adminLoginRes.json()
  const adminToken = adminLoginData.data?.token

  const adminToAdminArea = await fetch(`${BASE_URL}/admin/dashboard`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  })
  assert(adminToAdminArea.status === 200, 'Admin can access Admin dashboard')

  // Clean up
  await User.deleteMany({ email: /@medicare\.test$/ })

  console.log(`\n--- TEST RESULTS: ${testsPassed} PASSED, ${testsFailed} FAILED ---\n`)
  process.exit(testsFailed > 0 ? 1 : 0)
}

runTests().catch((err) => {
  console.error('[Test Suite Error]', err)
  process.exit(1)
})
