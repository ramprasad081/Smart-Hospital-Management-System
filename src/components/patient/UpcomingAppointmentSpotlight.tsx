import { Card, CardContent } from '../ui/card'
import { Badge } from '../ui/badge'
import { Button } from '../ui/button'
import type { Appointment } from '../../types/appointment'
import { Calendar, Clock, DollarSign, Stethoscope, XCircle, ArrowRight } from 'lucide-react'

// Illustrations
import doctorAvatar from '../../assets/illustrations/doctor-avatar.svg'
import emptyCalendar from '../../assets/illustrations/empty-calendar.svg'

interface UpcomingAppointmentSpotlightProps {
  upcomingAppointments: Appointment[]
  onBookClick: () => void
  onCancelAppointment: (id: string) => void
  cancellingId?: string | null
  isCancelling?: boolean
}

export function UpcomingAppointmentSpotlight({
  upcomingAppointments,
  onBookClick,
  onCancelAppointment,
  cancellingId,
  isCancelling,
}: UpcomingAppointmentSpotlightProps) {
  // Sort upcoming appointments by date and time
  const nextAppointment = [...upcomingAppointments].sort((a, b) => {
    const dateComp = a.date.localeCompare(b.date)
    if (dateComp !== 0) return dateComp
    return a.timeSlot.localeCompare(b.timeSlot)
  })[0]

  if (!nextAppointment) {
    return (
      <Card className="overflow-hidden border-dashed border-teal-200 bg-gradient-to-r from-teal-50/50 via-background to-background">
        <CardContent className="flex flex-col items-center justify-between gap-4 p-5 sm:flex-row">
          <div className="flex items-center gap-4">
            <img
              src={emptyCalendar}
              alt="No Upcoming Visits"
              className="size-16 shrink-0 rounded-xl"
            />
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-foreground">No Upcoming Appointments</h3>
              <p className="text-xs text-muted-foreground max-w-md">
                You have no consultations scheduled. Regular health checkups help ensure preventative care and early diagnosis.
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={onBookClick}
            className="shrink-0 gap-1.5 shadow-xs border-teal-600 bg-teal-600 hover:bg-teal-700 text-white font-medium"
          >
            <Calendar className="size-4" /> Book Consultation <ArrowRight className="size-3.5" />
          </Button>
        </CardContent>
      </Card>
    )
  }

  const doctorName =
    nextAppointment.doctor?.user?.name ||
    nextAppointment.doctor?.name ||
    'Assigned Hospital Specialist'
  const specialization =
    nextAppointment.doctor?.specialization || 'General Consultation'
  const fee = nextAppointment.doctor?.consultationFee

  // Calculate day difference
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const apptDate = new Date(`${nextAppointment.date}T00:00:00`)
  const diffTime = apptDate.getTime() - today.getTime()
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

  const countdownText =
    diffDays === 0
      ? 'Today'
      : diffDays === 1
        ? 'Tomorrow'
        : diffDays > 1
          ? `In ${diffDays} days`
          : 'Scheduled'

  return (
    <Card className="overflow-hidden border-teal-200/80 bg-gradient-to-r from-teal-500/5 via-teal-50/40 to-background shadow-xs">
      <CardContent className="p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          {/* Doctor Avatar and Details */}
          <div className="flex items-start gap-3.5">
            <img
              src={doctorAvatar}
              alt={doctorName}
              className="size-14 shrink-0 rounded-2xl border-2 border-teal-200 bg-white p-0.5 shadow-xs"
            />
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-teal-800">
                  Next Upcoming Consultation
                </span>
                <Badge
                  variant="outline"
                  className="border-teal-400 bg-teal-100 text-teal-900 font-bold text-[10px]"
                >
                  {countdownText}
                </Badge>
                <Badge
                  variant="outline"
                  className={
                    nextAppointment.status === 'Confirmed'
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-800 text-[10px]'
                      : 'border-amber-300 bg-amber-50 text-amber-800 text-[10px]'
                  }
                >
                  {nextAppointment.status}
                </Badge>
              </div>

              <h3 className="text-base font-bold text-foreground sm:text-lg">{doctorName}</h3>

              <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-1 font-medium text-foreground">
                  <Stethoscope className="size-3.5 text-teal-700" />
                  {specialization}
                </span>
                <span className="flex items-center gap-1 font-medium text-foreground">
                  <Calendar className="size-3.5 text-teal-700" />
                  {nextAppointment.date}
                </span>
                <span className="flex items-center gap-1 font-medium text-foreground">
                  <Clock className="size-3.5 text-teal-700" />
                  {nextAppointment.timeSlot}
                </span>
                {fee && (
                  <span className="flex items-center gap-0.5 font-medium text-foreground">
                    <DollarSign className="size-3.5 text-teal-700" />
                    ${fee}
                  </span>
                )}
              </div>

              {nextAppointment.reason && (
                <p className="pt-1 text-xs text-muted-foreground line-clamp-1">
                  <strong className="text-foreground">Visit Reason:</strong> {nextAppointment.reason}
                </p>
              )}
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex items-center gap-2 self-end sm:self-center">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onCancelAppointment(nextAppointment._id)}
              disabled={isCancelling && cancellingId === nextAppointment._id}
              className="text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
            >
              <XCircle className="size-3.5" />
              {cancellingId === nextAppointment._id ? 'Cancelling...' : 'Cancel Appointment'}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
