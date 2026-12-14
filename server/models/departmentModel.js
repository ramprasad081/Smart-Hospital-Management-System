import mongoose from 'mongoose'

const departmentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Department name is required'],
      unique: true,
      trim: true,
    },
    description: {
      type: String,
      default: '',
      trim: true,
    },
    headDoctorName: {
      type: String,
      default: 'Assigned Senior Consultant',
      trim: true,
    },
    contactPhone: {
      type: String,
      default: '+1 (555) 019-2834',
      trim: true,
    },
    roomNumber: {
      type: String,
      default: 'Suite 200',
      trim: true,
    },
    floor: {
      type: String,
      default: '2nd Floor',
      trim: true,
    },
    operatingHours: {
      type: String,
      default: '08:00 AM - 06:00 PM',
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
)

export const Department =
  mongoose.models.Department || mongoose.model('Department', departmentSchema)
