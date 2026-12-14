import mongoose from 'mongoose'

const doctorSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Doctor user account reference is required'],
      unique: true,
      index: true,
    },
    specialization: {
      type: String,
      required: [true, 'Specialization is required'],
      trim: true,
      index: true,
    },
    qualifications: {
      type: [String],
      required: [true, 'At least one qualification is required'],
      validate: {
        validator: (v) => Array.isArray(v) && v.length > 0 && v.every((q) => typeof q === 'string' && q.trim().length > 0),
        message: 'Qualifications must contain at least one valid degree or credential',
      },
    },
    experience: {
      type: Number,
      required: [true, 'Years of clinical experience is required'],
      min: [0, 'Experience cannot be negative'],
    },
    consultationFee: {
      type: Number,
      required: [true, 'Consultation fee is required'],
      min: [0, 'Consultation fee cannot be negative'],
    },
    availability: {
      days: {
        type: [String],
        enum: {
          values: [
            'Monday',
            'Tuesday',
            'Wednesday',
            'Thursday',
            'Friday',
            'Saturday',
            'Sunday',
          ],
          message: '{VALUE} is not a valid weekday',
        },
        default: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
      },
      workingHours: {
        start: {
          type: String,
          default: '09:00',
          match: [/^([01]\d|2[0-3]):([0-5]\d)$/, 'Start time must be in HH:mm format (e.g., 09:00)'],
        },
        end: {
          type: String,
          default: '17:00',
          match: [/^([01]\d|2[0-3]):([0-5]\d)$/, 'End time must be in HH:mm format (e.g., 17:00)'],
        },
      },
    },
    bio: {
      type: String,
      trim: true,
      maxlength: [1500, 'Biography cannot exceed 1500 characters'],
      default: '',
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v
        return ret
      },
    },
    toObject: {
      transform(_doc, ret) {
        delete ret.__v
        return ret
      },
    },
  },
)

export const Doctor = mongoose.model('Doctor', doctorSchema)
export default Doctor
