import React, { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '../ui/dialog'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { Badge } from '../ui/badge'
import { useCreateMedicalRecord } from '../../hooks/usePatient'
import { getErrorMessage } from '../../lib/errorHandler'
import type { MedicalRecordType, MedicalRecordMedication } from '../../types/patient'
import { Plus, Trash2, FileText, Pill, Stethoscope, AlertCircle } from 'lucide-react'

interface AddMedicalRecordDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess?: () => void
}

const RECORD_TYPES: MedicalRecordType[] = [
  'Lab Report',
  'Prescription',
  'Diagnosis',
  'Vaccination',
  'Imaging',
  'General Note',
]

export function AddMedicalRecordDialog({
  open,
  onOpenChange,
  onSuccess,
}: AddMedicalRecordDialogProps) {
  const createMutation = useCreateMedicalRecord()

  const [title, setTitle] = useState('')
  const [type, setType] = useState<MedicalRecordType>('Diagnosis')
  const [recordDate, setRecordDate] = useState(() => new Date().toISOString().split('T')[0])
  const [doctorName, setDoctorName] = useState('')
  const [diagnosis, setDiagnosis] = useState('')
  const [notes, setNotes] = useState('')
  
  // Medications list
  const [medications, setMedications] = useState<MedicalRecordMedication[]>([])
  const [currentMedName, setCurrentMedName] = useState('')
  const [currentMedDosage, setCurrentMedDosage] = useState('')
  const [currentMedFreq, setCurrentMedFreq] = useState('')

  const [followUpDate, setFollowUpDate] = useState('')
  const [followUpNotes, setFollowUpNotes] = useState('')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const handleAddMedication = () => {
    if (!currentMedName.trim()) return
    setMedications((prev) => [
      ...prev,
      {
        name: currentMedName.trim(),
        dosage: currentMedDosage.trim() || 'Standard dosage',
        frequency: currentMedFreq.trim() || 'As prescribed',
      },
    ])
    setCurrentMedName('')
    setCurrentMedDosage('')
    setCurrentMedFreq('')
  }

  const handleRemoveMedication = (index: number) => {
    setMedications((prev) => prev.filter((_, i) => i !== index))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage(null)

    if (!title.trim()) {
      setErrorMessage('Please provide a title for this medical record.')
      return
    }

    if (!recordDate) {
      setErrorMessage('Record date is required.')
      return
    }

    try {
      await createMutation.mutateAsync({
        title: title.trim(),
        type,
        recordDate,
        doctorName: doctorName.trim() || undefined,
        diagnosis: diagnosis.trim() || undefined,
        notes: notes.trim() || undefined,
        medications: medications.length > 0 ? medications : undefined,
        followUp: followUpDate
          ? {
              required: true,
              date: followUpDate,
              instructions: followUpNotes.trim() || undefined,
            }
          : undefined,
      })

      // Reset form
      setTitle('')
      setType('Diagnosis')
      setRecordDate(new Date().toISOString().split('T')[0])
      setDoctorName('')
      setDiagnosis('')
      setNotes('')
      setMedications([])
      setFollowUpDate('')
      setFollowUpNotes('')
      onOpenChange(false)
      onSuccess?.()
    } catch (err: unknown) {
      setErrorMessage(getErrorMessage(err, 'Failed to add medical record.'))
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <div className="flex size-9 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
              <FileText className="size-5" />
            </div>
            <div>
              <DialogTitle className="text-lg">Add Medical Record</DialogTitle>
              <DialogDescription>
                Record personal health logs, doctor diagnoses, or prescription summaries
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {errorMessage && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive"
          >
            <AlertCircle className="size-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* Record Title & Type */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="record-title" className="font-medium text-foreground">
                Record Title <span className="text-destructive">*</span>
              </label>
              <Input
                id="record-title"
                placeholder="e.g. Annual Blood Panel, Dermatology Visit"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="record-type" className="font-medium text-foreground">
                Record Category
              </label>
              <select
                id="record-type"
                value={type}
                onChange={(e) => setType(e.target.value as MedicalRecordType)}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-xs shadow-xs focus-visible:outline-teal-600"
              >
                {RECORD_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Date & Doctor */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="record-date" className="font-medium text-foreground">
                Record Date <span className="text-destructive">*</span>
              </label>
              <Input
                id="record-date"
                type="date"
                value={recordDate}
                onChange={(e) => setRecordDate(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="record-doctor" className="font-medium text-foreground">
                Physician / Clinic Name
              </label>
              <Input
                id="record-doctor"
                placeholder="e.g. Dr. Sarah Smith"
                value={doctorName}
                onChange={(e) => setDoctorName(e.target.value)}
              />
            </div>
          </div>

          {/* Diagnosis / Primary Finding */}
          <div className="space-y-1.5">
            <label htmlFor="record-diagnosis" className="font-medium text-foreground">
              Diagnosis or Main Finding
            </label>
            <Input
              id="record-diagnosis"
              placeholder="e.g. Mild Hypertension, seasonal allergic rhinitis"
              value={diagnosis}
              onChange={(e) => setDiagnosis(e.target.value)}
            />
          </div>

          {/* Medications Section (especially for Prescriptions) */}
          <div className="rounded-lg border border-border bg-muted/20 p-3 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-foreground flex items-center gap-1.5">
                <Pill className="size-3.5 text-teal-700" /> Prescribed Medications (Optional)
              </span>
              <span className="text-[10px] text-muted-foreground">Add medicines and dosages</span>
            </div>

            <div className="grid gap-2 sm:grid-cols-3">
              <Input
                placeholder="Medicine (e.g. Amoxicillin)"
                value={currentMedName}
                onChange={(e) => setCurrentMedName(e.target.value)}
              />
              <Input
                placeholder="Dosage (e.g. 500mg)"
                value={currentMedDosage}
                onChange={(e) => setCurrentMedDosage(e.target.value)}
              />
              <div className="flex gap-1.5">
                <Input
                  placeholder="Freq (e.g. Twice daily)"
                  value={currentMedFreq}
                  onChange={(e) => setCurrentMedFreq(e.target.value)}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleAddMedication}
                  disabled={!currentMedName.trim()}
                  className="shrink-0"
                >
                  <Plus className="size-3.5" />
                </Button>
              </div>
            </div>

            {medications.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {medications.map((med, idx) => (
                  <Badge
                    key={idx}
                    variant="secondary"
                    className="flex items-center gap-1.5 py-1 px-2 text-[11px]"
                  >
                    <span>
                      <strong>{med.name}</strong> - {med.dosage} ({med.frequency})
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveMedication(idx)}
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="size-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}
          </div>

          {/* Clinical Notes */}
          <div className="space-y-1.5">
            <label htmlFor="record-notes" className="font-medium text-foreground">
              Clinical Notes & Recommendations
            </label>
            <textarea
              id="record-notes"
              rows={3}
              placeholder="Enter dietary suggestions, lifestyle guidance, or specific doctor instructions..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-md border border-input bg-background p-2.5 text-xs shadow-xs focus-visible:outline-teal-600"
            />
          </div>

          {/* Follow-up info */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="record-followup-date" className="font-medium text-foreground">
                Follow-up Date (if advised)
              </label>
              <Input
                id="record-followup-date"
                type="date"
                value={followUpDate}
                onChange={(e) => setFollowUpDate(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="record-followup-notes" className="font-medium text-foreground">
                Follow-up Instructions
              </label>
              <Input
                id="record-followup-notes"
                placeholder="e.g. Fasting blood sugar re-test"
                value={followUpNotes}
                onChange={(e) => setFollowUpNotes(e.target.value)}
              />
            </div>
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={createMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="default"
              size="sm"
              disabled={createMutation.isPending}
              className="gap-1.5"
            >
              <Stethoscope className="size-3.5" />
              {createMutation.isPending ? 'Saving...' : 'Save Medical Record'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
