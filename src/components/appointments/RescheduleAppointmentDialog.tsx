import React, { useState, useEffect } from 'react'
import {
  Calendar as CalendarIcon,
  Clock,
  AlertCircle,
  CheckCircle2,
  Stethoscope,
  RefreshCw,
  ArrowRight,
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
import { Badge } from '../ui/badge'
import { Skeleton } from '../ui/skeleton'
import { useAvailableSlots, useRescheduleAppointment } from '../../hooks/useAppointments'
import { getErrorMessage } from '../../lib/errorHandler'
import type { Appointment } from '../../types/appointment'

interface RescheduleAppointmentDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  appointment: Appointment | null
  onSuccess?: () => void
}

function getTodayDateString(): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function formatSlotDisplay(slot: string): string {
  const match = slot.match(/^(\d{1,2}):(\d{2})$/)
  if (!match) return slot
  const h = parseInt(match[1], 10)
  const m = match[2]
  const meridiem = h >= 12 ? 'PM' : 'AM'
  const hour12 = h % 12 === 0 ? 12 : h % 12
  return `${String(hour12).padStart(2, '0')}:${m} ${meridiem}`
}

export function RescheduleAppointmentDialog({
  open,
  onOpenChange,
  appointment,
  onSuccess,
}: RescheduleAppointmentDialogProps) {
  const todayStr = getTodayDateString()
  const [selectedDate, setSelectedDate] = useState<string>(todayStr)
  const [selectedSlot, setSelectedSlot] = useState<string>('')
  const [reason, setReason] = useState<string>('')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  // Initialize with appointment's doctor & date
  useEffect(() => {
    if (appointment) {
      // If appointment date is future, can default to that or tomorrow
      setSelectedDate(appointment.date >= todayStr ? appointment.date : todayStr)
      setSelectedSlot('')
      setReason(appointment.reason || '')
      setErrorMessage(null)
      setSuccessMessage(null)
    }
  }, [appointment, open, todayStr])

  // Reset slot when date changes
  useEffect(() => {
    setSelectedSlot('')
    setErrorMessage(null)
  }, [selectedDate])

  const doctorId = appointment?.doctor?._id || appointment?.doctor?.id || ''
  const doctorName = appointment?.doctor?.user?.name || appointment?.doctor?.name || 'Assigned Specialist'
  const specialization = appointment?.doctor?.specialization || 'General Healthcare'

  // Real-time slot availability for selected doctor and date
  const {
    data: slotsData,
    isLoading: isSlotsLoading,
    isError: isSlotsError,
    error: slotsError,
    refetch: refetchSlots,
  } = useAvailableSlots(doctorId, selectedDate)

  const rescheduleMutation = useRescheduleAppointment()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage(null)

    if (!appointment) {
      setErrorMessage('No appointment selected for rescheduling.')
      return
    }

    if (!selectedDate || selectedDate < todayStr) {
      setErrorMessage('Please select a valid present or future date.')
      return
    }

    if (!selectedSlot) {
      setErrorMessage('Please select an available real-time time slot.')
      return
    }

    if (selectedDate === appointment.date && selectedSlot === appointment.timeSlot) {
      setErrorMessage('Please select a different date or time slot than the current one.')
      return
    }

    try {
      await rescheduleMutation.mutateAsync({
        id: appointment._id || appointment.id || '',
        payload: {
          date: selectedDate,
          timeSlot: selectedSlot,
          reason: reason.trim() || appointment.reason,
        },
      })

      setSuccessMessage('Appointment rescheduled successfully! Slot confirmed.')
      setTimeout(() => {
        onOpenChange(false)
        if (onSuccess) onSuccess()
      }, 1200)
    } catch (err: unknown) {
      setErrorMessage(getErrorMessage(err, 'Failed to reschedule appointment. Slot may be occupied.'))
    }
  }

  if (!appointment) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-2 text-indigo-600">
            <RefreshCw className="size-5" />
            <DialogTitle className="text-xl font-bold">Reschedule Appointment</DialogTitle>
          </div>
          <DialogDescription>
            Select a new date and real-time available time slot. Double booking is automatically prevented.
          </DialogDescription>
        </DialogHeader>

        {/* Current Schedule Summary */}
        <div className="rounded-xl border border-border bg-muted/40 p-3.5 space-y-2">
          <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            Current Booking Details
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Stethoscope className="size-4 text-indigo-600" />
              <span className="font-semibold text-sm">{doctorName}</span>
              <Badge variant="outline" className="text-xs bg-indigo-50 text-indigo-700 border-indigo-200">
                {specialization}
              </Badge>
            </div>
            <div className="flex items-center gap-3 text-xs text-muted-foreground font-medium">
              <span className="flex items-center gap-1">
                <CalendarIcon className="size-3.5" /> {appointment.date}
              </span>
              <span className="flex items-center gap-1">
                <Clock className="size-3.5" /> {formatSlotDisplay(appointment.timeSlot)}
              </span>
            </div>
          </div>
        </div>

        {/* Error / Success Alerts */}
        {errorMessage && (
          <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 flex items-start gap-2.5 text-sm text-destructive">
            <AlertCircle className="size-4 shrink-0 mt-0.5" />
            <div className="flex-1">{errorMessage}</div>
          </div>
        )}
        {successMessage && (
          <div className="rounded-lg border border-emerald-300 bg-emerald-50 p-3 flex items-start gap-2.5 text-sm text-emerald-800">
            <CheckCircle2 className="size-4 shrink-0 mt-0.5" />
            <div className="flex-1 font-medium">{successMessage}</div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 pt-1">
          {/* New Date Picker */}
          <div className="space-y-1.5">
            <label className="text-sm font-semibold flex items-center justify-between">
              <span>Select New Date</span>
              <span className="text-xs text-muted-foreground font-normal">YYYY-MM-DD</span>
            </label>
            <div className="relative">
              <CalendarIcon className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <input
                type="date"
                min={todayStr}
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full rounded-md border border-input bg-background pl-9 pr-3 py-2 text-sm shadow-xs focus-visible:outline-2 focus-visible:outline-indigo-600"
                required
              />
            </div>
          </div>

          {/* Real-time Time Slots Grid */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-sm font-semibold flex items-center gap-1.5">
                <Clock className="size-4 text-indigo-600" />
                <span>Real-Time Available Slots</span>
              </label>
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span className="inline-block size-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>Live availability sync</span>
              </div>
            </div>

            {isSlotsLoading ? (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {Array.from({ length: 8 }).map((_, i) => (
                  <Skeleton key={i} className="h-9 rounded-lg" />
                ))}
              </div>
            ) : isSlotsError ? (
              <div className="rounded-lg border border-destructive/20 bg-destructive/5 p-3 text-xs text-destructive flex items-center justify-between">
                <span>{getErrorMessage(slotsError, 'Could not retrieve slot availability.')}</span>
                <Button type="button" variant="ghost" size="sm" onClick={() => void refetchSlots()}>
                  Retry
                </Button>
              </div>
            ) : !slotsData?.isDoctorWorkingDay ? (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                Dr. {doctorName} does not practice on this day ({slotsData?.dayName || 'selected weekday'}). Please choose another date.
              </div>
            ) : (slotsData?.slots || []).length === 0 ? (
              <div className="rounded-lg border border-muted bg-muted/30 p-3 text-xs text-muted-foreground text-center">
                No slots configured for this date.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                {slotsData.slots.map((slot) => {
                  const isSelected = selectedSlot === slot.timeSlot
                  const isCurrentSlot =
                    appointment.date === selectedDate && appointment.timeSlot === slot.timeSlot

                  return (
                    <button
                      key={slot.timeSlot}
                      type="button"
                      disabled={!slot.isAvailable && !isCurrentSlot}
                      onClick={() => setSelectedSlot(slot.timeSlot)}
                      className={`relative flex flex-col items-center justify-center py-2 px-2.5 rounded-lg border text-xs font-medium transition-all ${
                        isSelected
                          ? 'border-indigo-600 bg-indigo-600 text-white shadow-xs font-semibold'
                          : slot.isAvailable
                            ? 'border-border bg-card hover:border-indigo-400 hover:bg-indigo-50/50 text-foreground'
                            : 'border-border/40 bg-muted/40 text-muted-foreground/60 cursor-not-allowed line-through'
                      }`}
                    >
                      <span>{formatSlotDisplay(slot.timeSlot)}</span>
                      {!slot.isAvailable && (
                        <span className="text-[10px] uppercase font-bold tracking-tight text-destructive">
                          {slot.reasonUnavailable?.includes('booked') ? 'Booked' : 'Passed'}
                        </span>
                      )}
                      {isCurrentSlot && !isSelected && (
                        <span className="text-[10px] text-indigo-600 font-semibold">(Current)</span>
                      )}
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          {/* Reason for rescheduling */}
          <div className="space-y-1.5">
            <label className="text-sm font-semibold">Reason for Rescheduling (Optional)</label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Schedule conflict, feeling better, need morning slot"
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs focus-visible:outline-2 focus-visible:outline-indigo-600"
            />
          </div>

          <DialogFooter className="gap-2 sm:gap-0 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={rescheduleMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium flex items-center gap-1.5"
              disabled={
                !selectedSlot ||
                rescheduleMutation.isPending ||
                (selectedDate === appointment.date && selectedSlot === appointment.timeSlot)
              }
            >
              {rescheduleMutation.isPending ? (
                <>
                  <RefreshCw className="size-4 animate-spin" />
                  Rescheduling...
                </>
              ) : (
                <>
                  Confirm Reschedule
                  <ArrowRight className="size-4" />
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
