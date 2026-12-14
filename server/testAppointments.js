import { env } from './config/env.js'
import { connectDB } from './config/db.js'
import { User } from './models/userModel.js'
import { Doctor } from './models/doctorModel.js'
import { Appointment } from './models/appointmentModel.js'
import app from './server.js'

async function runAppointmentTests() {
  console.log('\n--- STARTING APPOINTMENT BOOKING & STATUS TRACKING TEST SUITE ---\n')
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

  // 1. Authenticate roles
  console.log('1. Authenticating test users...')
  const patientLogin = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'patient@medicare.local', password: 'PatientPassword123!' }),
  })
  const patientData = await patientLogin.json()
  const patientToken = patientData.data.token
  const patientId = patientData.data.user.id

  const docLogin = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'doctor@medicare.local', password: 'DoctorPassword123!' }),
  })
  const docData = await docLogin.json()
  const doctorToken = docData.data.token

  // Create an unrelated second patient to test unauthorized appointment access
  const secondPatientEmail = `otherpatient_${Date.now()}@medicare.test`
  const secondPatientReg = await fetch(`${BASE_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Unrelated Patient',
      email: secondPatientEmail,
      password: 'SecurePassword123!',
    }),
  })
  const secondPatientData = await secondPatientReg.json()
  const secondPatientToken = secondPatientData.data.token

  assert(!!patientToken && !!doctorToken && !!secondPatientToken, 'Tokens generated for patient, doctor, and second patient')

  // Find target doctor profile
  const doctorProfile = await Doctor.findOne({ isActive: true }).populate('user')
  assert(!!doctorProfile, `Active doctor located: Dr. ${doctorProfile.user.name}`)

  // Calculate guaranteed working day for this specific doctor
  const availableDays = doctorProfile.availability?.days || ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']
  const DAY_LIST = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  const futureDate = new Date()
  futureDate.setDate(futureDate.getDate() + 1)
  while (!availableDays.includes(DAY_LIST[futureDate.getDay()])) {
    futureDate.setDate(futureDate.getDate() + 1)
  }
  const year = futureDate.getFullYear()
  const month = String(futureDate.getMonth() + 1).padStart(2, '0')
  const day = String(futureDate.getDate()).padStart(2, '0')
  const dateStr = `${year}-${month}-${day}`
  const testSlot = '10:00'

  // Clean existing test appointments for this doctor and date
  await Appointment.deleteMany({ doctor: doctorProfile._id, date: dateStr })

  // 2. Query available slots
  console.log('\n2. Querying available slots for future date...')
  const slotsRes = await fetch(
    `${BASE_URL}/appointments/available-slots?doctorId=${doctorProfile._id}&date=${dateStr}`,
    {
      headers: { Authorization: `Bearer ${patientToken}` },
    },
  )
  const slotsData = await slotsRes.json()
  assert(slotsRes.status === 200, 'Available slots endpoint returns HTTP 200')
  assert(slotsData.data.isDoctorWorkingDay === true, 'Date identified as doctor working day')
  assert(
    slotsData.data.slots.some((s) => s.timeSlot === testSlot && s.isAvailable === true),
    `Slot ${testSlot} is initially available`,
  )

  // 3. Prevent booking in the past
  console.log('\n3. Testing past date rejection...')
  const pastRes = await fetch(`${BASE_URL}/appointments`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${patientToken}`,
    },
    body: JSON.stringify({
      doctorId: doctorProfile._id,
      date: '2020-01-01',
      timeSlot: '10:00',
      reason: 'Past booking test',
    }),
  })
  assert(pastRes.status === 400, 'Past appointment date is rejected with HTTP 400 Bad Request')

  // 4. Patient Books Appointment (Success)
  console.log('\n4. Patient books appointment...')
  const bookRes = await fetch(`${BASE_URL}/appointments`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${patientToken}`,
    },
    body: JSON.stringify({
      doctorId: doctorProfile._id,
      date: dateStr,
      timeSlot: testSlot,
      reason: 'Follow-up consultation on cardiovascular test reports',
    }),
  })
  const bookData = await bookRes.json()
  assert(bookRes.status === 201, 'Booking returns HTTP 201 Created')
  assert(bookData.data.appointment.status === 'Pending', 'Initial status is "Pending"')
  assert(bookData.data.appointment.timeSlot === testSlot, `Time slot matches ${testSlot}`)
  const appointmentId = bookData.data.appointment._id

  // 5. Concurrency / Duplicate slot prevention
  console.log('\n5. Testing double-booking prevention for same slot...')
  const duplicateRes = await fetch(`${BASE_URL}/appointments`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${secondPatientToken}`,
    },
    body: JSON.stringify({
      doctorId: doctorProfile._id,
      date: dateStr,
      timeSlot: testSlot,
      reason: 'Attempted concurrent booking',
    }),
  })
  const duplicateData = await duplicateRes.json()
  assert(duplicateRes.status === 409, 'Duplicate booking returns HTTP 409 Conflict')
  assert(duplicateData.success === false, 'Duplicate booking rejected by server')

  // 6. Patient views own appointments
  console.log('\n6. Patient views appointment list...')
  const patientApptsRes = await fetch(`${BASE_URL}/appointments/my`, {
    headers: { Authorization: `Bearer ${patientToken}` },
  })
  const patientApptsData = await patientApptsRes.json()
  assert(patientApptsRes.status === 200, 'Patient can list appointments')
  assert(
    patientApptsData.data.appointments.some((a) => a._id === appointmentId),
    'Booked appointment is present in patient history',
  )

  // 7. Doctor views own schedule
  console.log('\n7. Doctor views incoming appointments...')
  const docApptsRes = await fetch(`${BASE_URL}/appointments/my`, {
    headers: { Authorization: `Bearer ${doctorToken}` },
  })
  const docApptsData = await docApptsRes.json()
  assert(docApptsRes.status === 200, 'Doctor can list appointments')
  assert(
    docApptsData.data.appointments.some((a) => a._id === appointmentId),
    'Pending appointment appears on doctor schedule',
  )

  // 8. Privacy: Unrelated user cannot access appointment details (Requirement 13)
  console.log('\n8. Privacy verification: Unrelated user cannot view appointment...')
  const unauthorizedViewRes = await fetch(`${BASE_URL}/appointments/${appointmentId}`, {
    headers: { Authorization: `Bearer ${secondPatientToken}` },
  })
  assert(
    unauthorizedViewRes.status === 403,
    'Unrelated user receives HTTP 403 Forbidden when accessing appointment',
  )

  // 9. Patient cannot confirm/reject (RBAC transition check)
  console.log('\n9. Patient attempts to confirm appointment (RBAC check)...')
  const patientConfirmRes = await fetch(`${BASE_URL}/appointments/${appointmentId}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${patientToken}`,
    },
    body: JSON.stringify({ status: 'Confirmed' }),
  })
  assert(
    patientConfirmRes.status === 403,
    'Patient cannot confirm appointment (HTTP 403 Forbidden)',
  )

  // 10. Doctor confirms the appointment
  console.log('\n10. Doctor confirms appointment...')
  const docConfirmRes = await fetch(`${BASE_URL}/appointments/${appointmentId}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${doctorToken}`,
    },
    body: JSON.stringify({ status: 'Confirmed', notes: 'Consultation confirmed in Room 204' }),
  })
  const docConfirmData = await docConfirmRes.json()
  assert(docConfirmRes.status === 200, 'Doctor confirmation returns HTTP 200')
  assert(docConfirmData.data.appointment.status === 'Confirmed', 'Status successfully changed to Confirmed')

  // 11. Patient cancels appointment
  console.log('\n11. Patient cancels booking...')
  const cancelRes = await fetch(`${BASE_URL}/appointments/${appointmentId}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${patientToken}`,
    },
    body: JSON.stringify({ status: 'Cancelled', notes: 'Need to reschedule due to conflict' }),
  })
  const cancelData = await cancelRes.json()
  assert(cancelRes.status === 200, 'Patient cancellation returns HTTP 200')
  assert(cancelData.data.appointment.status === 'Cancelled', 'Status changed to Cancelled')

  // 12. Slot becomes available again after cancellation
  console.log('\n12. Slot availability re-opened after cancellation...')
  const rebookRes = await fetch(`${BASE_URL}/appointments`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${secondPatientToken}`,
    },
    body: JSON.stringify({
      doctorId: doctorProfile._id,
      date: dateStr,
      timeSlot: testSlot,
      reason: 'Booking slot that was previously cancelled',
    }),
  })
  const rebookData = await rebookRes.json()
  assert(rebookRes.status === 201, 'Slot can now be booked again after cancellation (HTTP 201)')
  const secondAppointmentId = rebookData.data.appointment._id

  // 13. Doctor rejects second appointment
  console.log('\n13. Doctor rejects second appointment...')
  const rejectRes = await fetch(`${BASE_URL}/appointments/${secondAppointmentId}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${doctorToken}`,
    },
    body: JSON.stringify({ status: 'Rejected', notes: 'Doctor unavailable for emergency surgery' }),
  })
  assert(rejectRes.status === 200, 'Doctor can reject appointment (HTTP 200)')

  // 14. Terminal status check: Cannot transition rejected appointment
  console.log('\n14. Terminal status validation...')
  const invalidTransitionRes = await fetch(`${BASE_URL}/appointments/${secondAppointmentId}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${doctorToken}`,
    },
    body: JSON.stringify({ status: 'Confirmed' }),
  })
  assert(
    invalidTransitionRes.status === 400,
    'Attempt to transition rejected appointment returns HTTP 400 Bad Request',
  )

  // 15. Testing Reschedule Appointment Endpoint & Double Booking Prevention
  console.log('\n15. Testing Reschedule Appointment functionality...')
  // Create an active appointment to reschedule
  const testSlotA = '11:00'
  const testSlotB = '14:00'
  const aptToRescheduleRes = await fetch(`${BASE_URL}/appointments`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${patientToken}`,
    },
    body: JSON.stringify({
      doctorId: doctorProfile._id,
      date: dateStr,
      timeSlot: testSlotA,
      reason: 'Initial consultation to be rescheduled',
    }),
  })
  const aptToRescheduleData = await aptToRescheduleRes.json()
  assert(aptToRescheduleRes.status === 201, 'Created active appointment to test rescheduling')
  const reschedTargetId = aptToRescheduleData.data.appointment._id

  // Create another appointment occupying testSlotB
  const blockerRes = await fetch(`${BASE_URL}/appointments`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${patientToken}`,
    },
    body: JSON.stringify({
      doctorId: doctorProfile._id,
      date: dateStr,
      timeSlot: testSlotB,
      reason: 'Blocker appointment for testSlotB',
    }),
  })
  assert(blockerRes.status === 201, 'Created blocker appointment occupying slot B')

  // 16. Attempt to reschedule to testSlotB (must be rejected with HTTP 409 Conflict)
  console.log('\n16. Testing double-booking prevention during reschedule...')
  const doubleBookReschedRes = await fetch(`${BASE_URL}/appointments/${reschedTargetId}/reschedule`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${patientToken}`,
    },
    body: JSON.stringify({
      date: dateStr,
      timeSlot: testSlotB,
      reason: 'Conflict attempt',
    }),
  })
  assert(
    doubleBookReschedRes.status === 409,
    'Attempt to reschedule into an already booked slot is blocked with HTTP 409 Conflict',
  )

  // 17. Successful reschedule to an available slot
  console.log('\n17. Testing successful appointment reschedule...')
  const testSlotC = '15:00'
  const successfulReschedRes = await fetch(`${BASE_URL}/appointments/${reschedTargetId}/reschedule`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${patientToken}`,
    },
    body: JSON.stringify({
      date: dateStr,
      timeSlot: testSlotC,
      reason: 'Rescheduled to 3 PM slot',
    }),
  })
  const successfulReschedData = await successfulReschedRes.json()
  assert(successfulReschedRes.status === 200, 'Rescheduling to available slot returns HTTP 200')
  assert(
    successfulReschedData.data.appointment.timeSlot === testSlotC,
    `Appointment slot successfully updated to ${testSlotC}`,
  )
  assert(
    successfulReschedData.data.appointment.notes.includes('Rescheduled from'),
    'Reschedule history note recorded on appointment',
  )

  // Clean up
  await Appointment.deleteMany({ doctor: doctorProfile._id, date: dateStr })
  await User.deleteOne({ email: secondPatientEmail })

  console.log(`\n--- TEST RESULTS: ${testsPassed} PASSED, ${testsFailed} FAILED ---\n`)
  process.exit(testsFailed > 0 ? 1 : 0)
}

runAppointmentTests().catch((err) => {
  console.error('[Appointment Test Error]', err)
  process.exit(1)
})
