import React, { useState } from 'react'
import {
  AlertTriangle,
  Calendar,
  Clock,
  Stethoscope,
  RefreshCw,
  CheckCircle2,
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
import { useCancelAppointment } from '../../hooks/useAppointments'
import { getErrorMessage } from '../../lib/errorHandler'
import type { Appointment } from '../../types/appointment'

interface CancelAppointmentDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  appointment: Appointment | null
  onSuccess?: () => void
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

export function CancelAppointmentDialog({
  open,
  onOpenChange,
  appointment,
  onSuccess,
}: CancelAppointmentDialogProps) {
  const [cancelReason, setCancelReason] = useState('')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const cancelMutation = useCancelAppointment()

  const handleCancel = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!appointment) return
    setErrorMessage(null)

    try {
      await cancelMutation.mutateAsync({
        id: appointment._id || appointment.id || '',
        notes: cancelReason.trim() ? `Cancelled by patient: ${cancelReason.trim()}` : 'Cancelled by patient',
      })

      setSuccessMessage('Appointment has been cancelled. The time slot is now open.')
      setTimeout(() => {
        onOpenChange(false)
        if (onSuccess) onSuccess()
      }, 1200)
    } catch (err: unknown) {
      setErrorMessage(getErrorMessage(err, 'Failed to cancel appointment.'))
    }
  }

  if (!appointment) return null

  const doctorName = appointment.doctor?.user?.name || appointment.doctor?.name || 'Physician'
  const specialization = appointment.doctor?.specialization || 'Specialist'

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="size-5" />
            <DialogTitle className="text-xl font-bold">Cancel Appointment</DialogTitle>
          </div>
          <DialogDescription>
            Are you sure you want to cancel this appointment? This action will immediately free the time slot for other patients.
          </DialogDescription>
        </DialogHeader>

        {/* Appointment Summary Box */}
        <div className="rounded-xl border border-destructive/20 bg-destructive/5 p-3.5 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Stethoscope className="size-4 text-destructive" />
              <span className="font-semibold text-sm">{doctorName}</span>
            </div>
            <Badge variant="outline" className="text-xs border-destructive/30 text-destructive">
              {specialization}
            </Badge>
          </div>
          <div className="flex items-center gap-4 text-xs text-muted-foreground font-medium pt-1 border-t border-destructive/10">
            <span className="flex items-center gap-1">
              <Calendar className="size-3.5" /> {appointment.date}
            </span>
            <span className="flex items-center gap-1">
              <Clock className="size-3.5" /> {formatSlotDisplay(appointment.timeSlot)}
            </span>
          </div>
        </div>

        {errorMessage && (
          <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-2.5 text-xs text-destructive">
            {errorMessage}
          </div>
        )}
        {successMessage && (
          <div className="rounded-lg border border-emerald-300 bg-emerald-50 p-2.5 text-xs text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="size-4 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        <form onSubmit={handleCancel} className="space-y-3 pt-1">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-muted-foreground">
              Reason for Cancellation (Optional)
            </label>
            <input
              type="text"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="e.g. Sudden travel, resolved symptoms, need later date"
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs focus-visible:outline-2 focus-visible:outline-destructive"
            />
          </div>

          <DialogFooter className="gap-2 sm:gap-0 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={cancelMutation.isPending}
            >
              Keep Appointment
            </Button>
            <Button
              type="submit"
              variant="destructive"
              disabled={cancelMutation.isPending}
              className="font-medium"
            >
              {cancelMutation.isPending ? (
                <>
                  <RefreshCw className="size-4 animate-spin mr-1.5" />
                  Cancelling...
                </>
              ) : (
                'Confirm Cancellation'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
