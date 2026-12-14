import React, { useState, useEffect } from 'react'
import {
  Calendar,
  Clock,
  UserRound,
  AlertCircle,
  CheckCircle2,
  Stethoscope,
  DollarSign,
} from 'lucide-react'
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
import { Skeleton } from '../ui/skeleton'
import { useDoctors } from '../../hooks/useDoctors'
import { useAvailableSlots, useCreateAppointment } from '../../hooks/useAppointments'
import { getErrorMessage } from '../../lib/errorHandler'

interface BookAppointmentDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialDoctorId?: string
  initialDoctorName?: string
  initialSpecialization?: string
  initialConsultationFee?: number
  onSuccess?: () => void
}

/**
 * Returns YYYY-MM-DD for today in local time
 */
function getTodayDateString(): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function BookAppointmentDialog({
  open,
  onOpenChange,
  initialDoctorId,
  initialDoctorName,
  initialSpecialization,
  initialConsultationFee,
  onSuccess,
}: BookAppointmentDialogProps) {
  const todayStr = getTodayDateString()

  const [selectedDoctorId, setSelectedDoctorId] = useState<string>(initialDoctorId || '')
  const [selectedDate, setSelectedDate] = useState<string>(todayStr)
  const [selectedSlot, setSelectedSlot] = useState<string>('')
  const [reason, setReason] = useState<string>('')

  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  // Fetch active doctors list for selection dropdown
  const { data: doctorsData, isLoading: isDoctorsLoading } = useDoctors({
    status: 'active',
    limit: 50,
  })

  // Synchronize when initialDoctorId changes
  useEffect(() => {
    if (initialDoctorId) {
      setSelectedDoctorId(initialDoctorId)
    } else if (doctorsData?.doctors && doctorsData.doctors.length > 0 && !selectedDoctorId) {
      setSelectedDoctorId(doctorsData.doctors[0].id)
    }
  }, [initialDoctorId, doctorsData, selectedDoctorId])

  // Reset selected slot when doctor or date changes
  useEffect(() => {
    setSelectedSlot('')
    setErrorMessage(null)
  }, [selectedDoctorId, selectedDate])

  // Reset form on dialog open/close
  useEffect(() => {
    if (!open) {
      setErrorMessage(null)
      setSuccessMessage(null)
      setSelectedSlot('')
      setReason('')
    }
  }, [open])

  // Fetch slots for the chosen doctor & date
  const {
    data: slotsData,
    isLoading: isSlotsLoading,
    isError: isSlotsError,
    error: slotsError,
  } = useAvailableSlots(selectedDoctorId, selectedDate)

  const createAppointmentMutation = useCreateAppointment()

  // Selected doctor object for summary
  const selectedDoctor = doctorsData?.doctors.find((d) => d.id === selectedDoctorId)
  const doctorDisplayName =
    selectedDoctor?.name || initialDoctorName || 'Selected Specialist'
  const doctorSpecialization =
    selectedDoctor?.specialization || initialSpecialization || ''
  const consultationFee =
    selectedDoctor?.consultationFee ?? initialConsultationFee ?? 0

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage(null)

    if (!selectedDoctorId) {
      setErrorMessage('Please select a doctor.')
      return
    }

    if (!selectedDate || selectedDate < todayStr) {
      setErrorMessage('Please select a valid date in the present or future.')
      return
    }

    if (!selectedSlot) {
      setErrorMessage('Please select an available time slot.')
      return
    }

    if (!reason.trim() || reason.trim().length < 3) {
      setErrorMessage('Please enter an appointment reason (at least 3 characters).')
      return
    }

    try {
      await createAppointmentMutation.mutateAsync({
        doctorId: selectedDoctorId,
        date: selectedDate,
        timeSlot: selectedSlot,
        reason: reason.trim(),
      })

      setSuccessMessage('Appointment booked successfully! Status is Pending.')
      if (onSuccess) {
        onSuccess()
      }

      // Auto close after brief pause
      setTimeout(() => {
        onOpenChange(false)
      }, 1500)
    } catch (err: unknown) {
      setErrorMessage(
        getErrorMessage(
          err,
          'Failed to book appointment. This slot may have already been reserved.',
        ),
      )
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg sm:max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <Calendar className="size-5 text-teal-700" />
            <DialogTitle className="text-xl">Schedule Clinical Appointment</DialogTitle>
          </div>
          <DialogDescription>
            Choose your specialist, preferred appointment date, and available consultation slot.
          </DialogDescription>
        </DialogHeader>

        {successMessage ? (
          <div className="py-8 text-center space-y-3">
            <CheckCircle2 className="mx-auto size-12 text-teal-700 animate-bounce" />
            <p className="text-lg font-semibold text-foreground">{successMessage}</p>
            <p className="text-sm text-muted-foreground">
              Your appointment request has been submitted to {doctorDisplayName}.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 pt-1">
            {errorMessage && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive"
              >
                <AlertCircle className="size-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Doctor Selection */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold flex items-center gap-1.5">
                <Stethoscope className="size-3.5 text-teal-700" />
                Select Doctor & Specialist
              </label>
              {isDoctorsLoading ? (
                <Skeleton className="h-9 w-full" />
              ) : (
                <select
                  value={selectedDoctorId}
                  onChange={(e) => setSelectedDoctorId(e.target.value)}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  disabled={createAppointmentMutation.isPending}
                >
                  {doctorsData?.doctors.map((doc) => (
                    <option key={doc.id} value={doc.id}>
                      {doc.name} — {doc.specialization} (${doc.consultationFee})
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Doctor Summary Banner */}
            {selectedDoctorId && (
              <div className="flex items-center justify-between rounded-lg border border-teal-200 bg-teal-50/60 p-2.5 text-xs text-teal-900">
                <div className="flex items-center gap-2">
                  <UserRound className="size-4 text-teal-700" />
                  <div>
                    <span className="font-semibold">{doctorDisplayName}</span>
                    <span className="text-muted-foreground ml-1.5">({doctorSpecialization})</span>
                  </div>
                </div>
                <div className="flex items-center gap-1 font-semibold text-teal-800">
                  <DollarSign className="size-3.5" />
                  <span>Fee: ${consultationFee}</span>
                </div>
              </div>
            )}

            {/* Date Picker */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold flex items-center gap-1.5">
                <Calendar className="size-3.5 text-teal-700" />
                Appointment Date
              </label>
              <Input
                type="date"
                min={todayStr}
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                disabled={createAppointmentMutation.isPending}
                required
              />
            </div>

            {/* Time Slot Selection */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold flex items-center gap-1.5">
                  <Clock className="size-3.5 text-teal-700" />
                  Available Time Slots
                </label>
                {slotsData?.dayName && (
                  <Badge variant="outline" className="text-[10px]">
                    {slotsData.dayName}
                  </Badge>
                )}
              </div>

              {isSlotsLoading ? (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <Skeleton key={i} className="h-9 w-full" />
                  ))}
                </div>
              ) : isSlotsError ? (
                <p className="text-xs text-destructive">
                  {getErrorMessage(slotsError, 'Could not load time slots')}
                </p>
              ) : !slotsData?.isDoctorWorkingDay ? (
                <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                  The doctor is not scheduled for clinical consultations on {slotsData?.dayName}s. Please pick another date.
                </div>
              ) : slotsData?.slots.length === 0 ? (
                <p className="text-xs text-muted-foreground">No slots configured for this date.</p>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {slotsData.slots.map((slot) => {
                    const isSelected = selectedSlot === slot.timeSlot
                    return (
                      <button
                        key={slot.timeSlot}
                        type="button"
                        onClick={() => slot.isAvailable && setSelectedSlot(slot.timeSlot)}
                        disabled={!slot.isAvailable || createAppointmentMutation.isPending}
                        title={slot.reasonUnavailable || 'Available'}
                        className={`flex flex-col items-center justify-center rounded-md border p-2 text-xs transition-colors ${
                          !slot.isAvailable
                            ? 'opacity-40 cursor-not-allowed bg-muted/60 border-border text-muted-foreground line-through'
                            : isSelected
                              ? 'bg-teal-700 text-white border-teal-800 font-semibold shadow-xs'
                              : 'bg-background hover:border-teal-400 text-foreground cursor-pointer'
                        }`}
                      >
                        <span className="font-mono text-sm">{slot.timeSlot}</span>
                        {!slot.isAvailable && (
                          <span className="text-[9px] uppercase tracking-wider text-muted-foreground no-underline mt-0.5">
                            Booked
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Appointment Reason */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold">
                Reason for Appointment / Symptoms
              </label>
              <textarea
                rows={3}
                placeholder="Describe your symptoms, reason for consultation, or required medical follow-up..."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                maxLength={500}
                required
                disabled={createAppointmentMutation.isPending}
                className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-xs shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
              <p className="text-right text-[10px] text-muted-foreground">
                {reason.length}/500 characters
              </p>
            </div>

            <DialogFooter className="gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onOpenChange(false)}
                disabled={createAppointmentMutation.isPending}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={
                  !selectedDoctorId ||
                  !selectedDate ||
                  !selectedSlot ||
                  !reason.trim() ||
                  createAppointmentMutation.isPending
                }
              >
                {createAppointmentMutation.isPending ? (
                  <span className="flex items-center gap-1.5">
                    <span className="size-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
                    Confirming Slot...
                  </span>
                ) : (
                  'Confirm Appointment Request'
                )}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}

export default BookAppointmentDialog
