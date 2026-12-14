/**
 * MediCare Connect Models Registry
 */
export { User } from './userModel.js'
export { Doctor } from './doctorModel.js'
export { Appointment } from './appointmentModel.js'
export { MedicalRecord } from './medicalRecordModel.js'
export { Notification } from './notificationModel.js'
export { Department } from './departmentModel.js'

import { User } from './userModel.js'
import { Doctor } from './doctorModel.js'
import { Appointment } from './appointmentModel.js'
import { MedicalRecord } from './medicalRecordModel.js'
import { Notification } from './notificationModel.js'
import { Department } from './departmentModel.js'

export const models = {
  User,
  Doctor,
  Appointment,
  MedicalRecord,
  Notification,
  Department,
}

export default models
