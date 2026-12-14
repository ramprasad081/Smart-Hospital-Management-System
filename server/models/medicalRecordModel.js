import mongoose from 'mongoose'

const auditEntrySchema = new mongoose.Schema(
  {
    action: {
      type: String,
      enum: ['Created', 'Updated', 'FollowUpScheduled', 'MedicationChanged'],
      default: 'Created',
    },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    performedByName: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: ['doctor', 'patient', 'admin'],
      required: true,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
    details: {
      type: String,
      default: '',
    },
  },
  { _id: true },
)

const medicationItemSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, required: true },
    dosage: { type: String, trim: true, default: '' },
    frequency: { type: String, trim: true, default: '' },
    duration: { type: String, trim: true, default: '' },
    instructions: { type: String, trim: true, default: '' },
  },
  { _id: false },
)

const followUpSchema = new mongoose.Schema(
  {
    required: { type: Boolean, default: false },
    date: {
      type: String,
      trim: true,
      default: '',
      match: [/^(\d{4}-\d{2}-\d{2})?$/, 'Follow-up date must be in YYYY-MM-DD format'],
    },
    instructions: { type: String, trim: true, default: '' },
  },
  { _id: false },
)

const medicalRecordSchema = new mongoose.Schema(
  {
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Patient reference is required'],
      index: true,
    },
    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Doctor',
      index: true,
    },
    doctorName: {
      type: String,
      trim: true,
      default: '',
    },
    title: {
      type: String,
      required: [true, 'Record title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    type: {
      type: String,
      enum: {
        values: [
          'Lab Report',
          'Prescription',
          'Diagnosis',
          'Vaccination',
          'Imaging',
          'General Note',
          'Follow-up',
        ],
        message: '{VALUE} is not a valid medical record category',
      },
      default: 'General Note',
      index: true,
    },
    recordDate: {
      type: String,
      required: [true, 'Record date is required (YYYY-MM-DD)'],
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Date must be formatted as YYYY-MM-DD'],
      index: true,
    },
    visitDate: {
      type: String,
      trim: true,
      match: [/^(\d{4}-\d{2}-\d{2})?$/, 'Visit date must be formatted as YYYY-MM-DD'],
    },
    diagnosis: {
      type: String,
      trim: true,
      default: '',
    },
    medications: [medicationItemSchema],
    prescribedMedications: [medicationItemSchema],
    notes: {
      type: String,
      trim: true,
      default: '',
    },
    clinicalNotes: {
      type: String,
      trim: true,
      default: '',
    },
    followUp: {
      type: followUpSchema,
      default: () => ({ required: false, date: '', instructions: '' }),
    },
    auditTrail: [auditEntrySchema],
    attachments: [
      {
        name: { type: String, trim: true },
        fileUrl: { type: String, trim: true },
        uploadedAt: { type: Date, default: Date.now },
      },
    ],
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

// Pre-save synchronization hook: Keep visitDate/recordDate, notes/clinicalNotes, medications/prescribedMedications in sync
medicalRecordSchema.pre('validate', function (next) {
  if (this.visitDate && !this.recordDate) {
    this.recordDate = this.visitDate
  }
  if (this.recordDate && !this.visitDate) {
    this.visitDate = this.recordDate
  }

  if (this.clinicalNotes && !this.notes) {
    this.notes = this.clinicalNotes
  }
  if (this.notes && !this.clinicalNotes) {
    this.clinicalNotes = this.notes
  }

  if (
    this.prescribedMedications &&
    this.prescribedMedications.length > 0 &&
    (!this.medications || this.medications.length === 0)
  ) {
    this.medications = this.prescribedMedications
  }
  if (
    this.medications &&
    this.medications.length > 0 &&
    (!this.prescribedMedications || this.prescribedMedications.length === 0)
  ) {
    this.prescribedMedications = this.medications
  }

  next()
})

export const MedicalRecord = mongoose.model('MedicalRecord', medicalRecordSchema)
export default MedicalRecord
