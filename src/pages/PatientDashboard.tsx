import { useState } from 'react'
import {
  Calendar,
  Clock,
  PlusCircle,
  AlertCircle,
  RefreshCw,
  XCircle,
  DollarSign,
  HeartPulse,
  Activity,
  FileText,
  TrendingUp,
  Stethoscope,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { authService } from '../services/authService'
import { useMyAppointments, useUpdateAppointmentStatus } from '../hooks/useAppointments'
import { useMedicalRecords } from '../hooks/usePatient'
import { Link } from 'react-router'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/card'
import { Badge } from '../components/ui/badge'
import { Button, buttonVariants } from '../components/ui/button'
import { Skeleton } from '../components/ui/skeleton'
import { getErrorMessage } from '../lib/errorHandler'
import { BookAppointmentDialog } from '../components/appointments/BookAppointmentDialog'
import { RescheduleAppointmentDialog } from '../components/appointments/RescheduleAppointmentDialog'
import { CancelAppointmentDialog } from '../components/appointments/CancelAppointmentDialog'
import { PatientProfileCard } from '../components/patient/PatientProfileCard'
import { PatientAnalyticsSection } from '../components/patient/PatientAnalyticsSection'
import { UpcomingAppointmentSpotlight } from '../components/patient/UpcomingAppointmentSpotlight'
import { RecentMedicalHistorySection } from '../components/patient/RecentMedicalHistorySection'
import { AddMedicalRecordDialog } from '../components/patient/AddMedicalRecordDialog'
import type { Appointment, AppointmentStatus } from '../types/appointment'

// Visual Images & Illustrations
import heroMedical from '../assets/illustrations/hero-medical.svg'

export function PatientDashboard() {
  const [isBookModalOpen, setIsBookModalOpen] = useState(false)
  const [isAddRecordModalOpen, setIsAddRecordModalOpen] = useState(false)
  const [statusFilter, setStatusFilter] = useState<AppointmentStatus | ''>('')
  const [actionError, setActionError] = useState<string | null>(null)
  const [cancellingId, setCancellingId] = useState<string | null>(null)

  // Reschedule & Cancel Dialog States
  const [rescheduleTarget, setRescheduleTarget] = useState<Appointment | null>(null)
  const [isRescheduleOpen, setIsRescheduleOpen] = useState(false)
  const [cancelTarget, setCancelTarget] = useState<Appointment | null>(null)
  const [isCancelOpen, setIsCancelOpen] = useState(false)

  // 1. Fetch overview metrics
  const {
    data: overviewData,
    isLoading: isOverviewLoading,
    isError: isOverviewError,
    error: overviewError,
    refetch: refetchOverview,
    isFetching: isOverviewFetching,
  } = useQuery({
    queryKey: ['patientDashboard'],
    queryFn: () => authService.getPatientDashboard(),
  })

  // 2. Fetch real patient appointments from MongoDB
  const {
    data: appointments = [],
    isLoading: isAppointmentsLoading,
    isError: isAppointmentsError,
    error: appointmentsError,
    refetch: refetchAppointments,
    isFetching: isAppointmentsFetching,
  } = useMyAppointments()

  // 3. Fetch real patient medical records from MongoDB
  const {
    data: medicalRecords = [],
    isLoading: isMedicalRecordsLoading,
    isError: isMedicalRecordsError,
    error: medicalRecordsError,
    refetch: refetchMedicalRecords,
    isFetching: isMedicalRecordsFetching,
  } = useMedicalRecords()

  const updateStatusMutation = useUpdateAppointmentStatus()

  const handleCancelAppointment = async (appointmentId: string) => {
    setActionError(null)
    setCancellingId(appointmentId)

    try {
      await updateStatusMutation.mutateAsync({
        id: appointmentId,
        payload: {
          status: 'Cancelled',
          notes: 'Cancelled by patient',
        },
      })
      void refetchOverview()
    } catch (err: unknown) {
      setActionError(getErrorMessage(err, 'Failed to cancel appointment.'))
    } finally {
      setCancellingId(null)
    }
  }

  const getStatusBadge = (status: AppointmentStatus) => {
    switch (status) {
      case 'Confirmed':
        return 'border-teal-300 bg-teal-50 text-teal-800'
      case 'Pending':
        return 'border-amber-300 bg-amber-50 text-amber-800'
      case 'Rejected':
        return 'border-destructive/30 bg-destructive/10 text-destructive'
      case 'Completed':
        return 'border-blue-300 bg-blue-50 text-blue-800'
      case 'Cancelled':
      default:
        return 'border-slate-300 bg-slate-100 text-slate-700'
    }
  }

  const today = new Date()
  const todayString = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`

  const upcomingAppointmentsList = appointments.filter(
    (appointment) =>
      (appointment.status === 'Confirmed' || appointment.status === 'Pending') &&
      appointment.date >= todayString,
  )

  const totalAppointmentsCount = appointments.length
  const upcomingCount = upcomingAppointmentsList.length
  const completedCount = appointments.filter((appointment) => appointment.status === 'Completed').length
  const cancelledCount = appointments.filter((appointment) => appointment.status === 'Cancelled').length
  const upcomingPendingCount = upcomingAppointmentsList.filter((appointment) => appointment.status === 'Pending').length
  const upcomingConfirmedCount = upcomingAppointmentsList.filter((appointment) => appointment.status === 'Confirmed').length

  const completionRate =
    totalAppointmentsCount > 0
      ? Math.round((completedCount / (totalAppointmentsCount - cancelledCount || 1)) * 100)
      : 0

  const visibleAppointments = statusFilter
    ? appointments.filter((appointment) => appointment.status === statusFilter)
    : appointments

  const patientName = overviewData?.patient?.name || 'Patient'

  if (isOverviewLoading && isAppointmentsLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-44 w-full rounded-2xl" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
        </div>
        <Skeleton className="h-64 rounded-xl" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
    )
  }

  if (isOverviewError) {
    return (
      <Card className="border-destructive/40 bg-destructive/5">
        <CardContent className="flex flex-col items-center justify-center p-6 text-center space-y-3">
          <AlertCircle className="size-8 text-destructive" />
          <p className="font-medium text-destructive">
            {getErrorMessage(overviewError, 'Failed to load patient portal')}
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void refetchOverview()}
            disabled={isOverviewFetching}
          >
            <RefreshCw className={`size-4 ${isOverviewFetching ? 'animate-spin' : ''}`} /> Try Again
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* 1. Hero Welcome & Healthcare Overview Banner with Illustration */}
      <div className="relative overflow-hidden rounded-2xl border border-teal-200/70 bg-gradient-to-br from-teal-500/10 via-background to-teal-50/40 p-6 shadow-xs">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-3 max-w-xl z-10">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline" className="border-teal-400 bg-teal-100/70 text-teal-800 font-semibold text-xs py-0.5">
                <ShieldCheck className="mr-1 size-3.5 text-teal-700" />
                Verified Patient Portal
              </Badge>
              {overviewData?.patient?.bloodGroup && (
                <Badge variant="secondary" className="text-xs">
                  Blood Group: <strong>{overviewData.patient.bloodGroup}</strong>
                </Badge>
              )}
            </div>

            <div>
              <h1 className="text-2xl font-black tracking-tight sm:text-3xl text-foreground">
                Welcome back, {patientName}
              </h1>
              <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
                Track your consultation schedules, health vitals, clinical diagnoses, and care records all in one place.
              </p>
            </div>

            {/* Quick Health Vitals Snapshot */}
            <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
              <div className="flex items-center gap-1.5 rounded-lg border border-border bg-background/80 px-3 py-1.5 shadow-2xs">
                <Activity className="size-3.5 text-rose-500" />
                <span className="text-muted-foreground">Blood Pressure:</span>
                <span className="font-bold text-foreground">
                  {overviewData?.overview?.vitalsSummary?.bloodPressure || '120/80 mmHg'}
                </span>
              </div>
              <div className="flex items-center gap-1.5 rounded-lg border border-border bg-background/80 px-3 py-1.5 shadow-2xs">
                <HeartPulse className="size-3.5 text-teal-600" />
                <span className="text-muted-foreground">Heart Rate:</span>
                <span className="font-bold text-foreground">
                  {overviewData?.overview?.vitalsSummary?.heartRate || '72 bpm'}
                </span>
              </div>
              <div className="flex items-center gap-1.5 rounded-lg border border-border bg-background/80 px-3 py-1.5 shadow-2xs">
                <CheckCircle2 className="size-3.5 text-emerald-600" />
                <span className="text-emerald-700 font-medium">Care Status: Active</span>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <Link
                to="/appointments"
                className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold shadow-xs bg-indigo-600 hover:bg-indigo-700 text-white transition-colors"
              >
                <Calendar className="size-4" />
                Smart Appointment Scheduling
              </Link>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsBookModalOpen(true)}
                className="gap-1.5 shadow-xs"
              >
                <PlusCircle className="size-4" />
                Quick Booking
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsAddRecordModalOpen(true)}
                className="gap-1.5 text-xs"
              >
                <FileText className="size-3.5 text-teal-700" />
                Add Health Record
              </Button>
              <Link
                to="/patient/medical-records"
                className={buttonVariants({ variant: 'ghost', size: 'sm' })}
              >
                Full Medical Archive
              </Link>
            </div>
          </div>

          {/* Hero Illustration Graphic */}
          <div className="hidden lg:flex shrink-0 items-center justify-center max-w-[280px]">
            <img
              src={heroMedical}
              alt="Healthcare Portal Overview"
              className="w-full h-auto max-h-48 drop-shadow-sm select-none"
            />
          </div>
        </div>
      </div>

      {/* 2. Core KPI Cards: Total, Upcoming, Completed Appointments & Medical History */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Total Appointments */}
        <Card
          onClick={() => setStatusFilter('')}
          className={`cursor-pointer transition-all hover:border-teal-300 hover:shadow-xs ${
            statusFilter === '' ? 'ring-2 ring-teal-600/20 border-teal-500' : ''
          }`}
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Total Appointments
            </CardTitle>
            <div className="flex size-8 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
              <Calendar className="size-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black text-teal-800">{totalAppointmentsCount}</div>
            <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground mt-1">
              <span>{completedCount} completed</span>
              <span>•</span>
              <span>{upcomingCount} upcoming</span>
            </div>
          </CardContent>
        </Card>

        {/* Upcoming Appointments */}
        <Card
          onClick={() => setStatusFilter('Confirmed')}
          className={`cursor-pointer transition-all hover:border-amber-300 hover:shadow-xs ${
            statusFilter === 'Confirmed' || statusFilter === 'Pending'
              ? 'ring-2 ring-amber-500/20 border-amber-500'
              : ''
          }`}
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Upcoming Appointments
            </CardTitle>
            <div className="flex size-8 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
              <Clock className="size-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black text-amber-700">{upcomingCount}</div>
            <p className="text-[11px] text-muted-foreground mt-1">
              {upcomingPendingCount > 0
                ? `${upcomingPendingCount} awaiting approval • ${upcomingConfirmedCount} confirmed`
                : 'Scheduled for today or future'}
            </p>
          </CardContent>
        </Card>

        {/* Completed Appointments */}
        <Card
          onClick={() => setStatusFilter('Completed')}
          className={`cursor-pointer transition-all hover:border-blue-300 hover:shadow-xs ${
            statusFilter === 'Completed' ? 'ring-2 ring-blue-500/20 border-blue-500' : ''
          }`}
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Completed Appointments
            </CardTitle>
            <div className="flex size-8 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
              <Activity className="size-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black text-blue-700">{completedCount}</div>
            <div className="flex items-center gap-1 text-[11px] text-muted-foreground mt-1">
              <TrendingUp className="size-3 text-emerald-600" />
              <span>{completionRate}% completion rate</span>
            </div>
          </CardContent>
        </Card>

        {/* Recent Medical History */}
        <Link to="/patient/medical-records" className="block">
          <Card className="h-full transition-all hover:border-teal-300 hover:shadow-xs">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Recent Medical History
              </CardTitle>
              <div className="flex size-8 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
                <HeartPulse className="size-4" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-black text-teal-800">{medicalRecords.length}</div>
              <p className="text-[11px] text-muted-foreground mt-1">
                {overviewData?.overview?.activePrescriptions || 0} active prescriptions on file
              </p>
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* 3. Action Error Callout */}
      {actionError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-2 rounded-xl border border-destructive/30 bg-destructive/10 p-3.5 text-xs text-destructive"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="size-4 shrink-0" />
            <span>{actionError}</span>
          </div>
          <Button variant="ghost" size="xs" onClick={() => setActionError(null)}>
            Dismiss
          </Button>
        </div>
      )}

      {/* 4. Upcoming Appointment Spotlight (Featured Next Visit Card with Doctor Avatar) */}
      <UpcomingAppointmentSpotlight
        upcomingAppointments={upcomingAppointmentsList}
        onBookClick={() => setIsBookModalOpen(true)}
        onCancelAppointment={handleCancelAppointment}
        cancellingId={cancellingId}
        isCancelling={updateStatusMutation.isPending}
      />

      {/* 5. Patient Dashboard Analytics Visual Section (Charts & Insights) */}
      <PatientAnalyticsSection
        appointments={appointments}
        medicalRecords={medicalRecords}
        onFilterStatus={(st) => setStatusFilter(st)}
        activeStatusFilter={statusFilter}
      />

      {/* 6. Recent Medical History Section with Category Illustrations & Detail Modals */}
      <RecentMedicalHistorySection
        records={medicalRecords}
        isLoading={isMedicalRecordsLoading}
        isError={isMedicalRecordsError}
        error={medicalRecordsError}
        onRefetch={() => void refetchMedicalRecords()}
        isFetching={isMedicalRecordsFetching}
      />

      {/* 7. Appointments & Consultations Management Section */}
      <Card className="shadow-xs border-border/80">
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle className="text-lg flex items-center gap-2 font-bold">
                <Calendar className="size-5 text-teal-700" />
                All Consultations & Bookings
              </CardTitle>
              <CardDescription className="text-xs">
                Track approval status, view specialist consultation fees, notes, and manage cancellations
              </CardDescription>
            </div>

            {/* Status Filter Tabs */}
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="text-muted-foreground font-medium mr-1 text-xs">Filter:</span>
              {(['', 'Pending', 'Confirmed', 'Completed', 'Cancelled'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`rounded-full px-3 py-1 text-xs transition-colors ${
                    statusFilter === st
                      ? 'bg-teal-700 text-white font-medium shadow-xs'
                      : 'bg-muted hover:bg-muted/80 text-foreground'
                  }`}
                >
                  {st === '' ? 'All Status' : st}
                </button>
              ))}
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {isAppointmentsLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-16 w-full rounded-xl" />
              <Skeleton className="h-16 w-full rounded-xl" />
              <Skeleton className="h-16 w-full rounded-xl" />
            </div>
          ) : isAppointmentsError ? (
            <div className="p-6 text-center space-y-2">
              <p className="text-xs text-destructive">
                {getErrorMessage(appointmentsError, 'Failed to retrieve appointments')}
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void refetchAppointments()}
                disabled={isAppointmentsFetching}
              >
                <RefreshCw className={`size-3.5 ${isAppointmentsFetching ? 'animate-spin' : ''}`} />
                Retry Loading
              </Button>
            </div>
          ) : visibleAppointments.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border p-8 text-center space-y-3">
              <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-muted">
                <Calendar className="size-6 text-muted-foreground" />
              </div>
              <p className="text-sm font-semibold">No appointments found</p>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                {statusFilter
                  ? `You have no appointments with status '${statusFilter}'.`
                  : "You haven't scheduled any clinical appointments yet."}
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsBookModalOpen(true)}
                className="gap-1.5 text-xs"
              >
                <PlusCircle className="size-3.5" /> Book an Appointment
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {visibleAppointments.map((appointment) => {
                const canCancel =
                  appointment.status === 'Pending' || appointment.status === 'Confirmed'

                const doctorName =
                  appointment.doctor?.user?.name ||
                  appointment.doctor?.name ||
                  'Assigned Specialist'

                return (
                  <div
                    key={appointment._id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-border/80 bg-card p-4 text-xs transition-colors hover:border-teal-200 hover:shadow-xs"
                  >
                    <div className="space-y-1.5 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm text-foreground">{doctorName}</span>
                        <Badge
                          variant="outline"
                          className={`text-[10px] capitalize font-medium ${getStatusBadge(
                            appointment.status,
                          )}`}
                        >
                          {appointment.status}
                        </Badge>
                        <span className="text-muted-foreground font-medium">
                          • {appointment.doctor?.specialization || 'Clinical Specialist'}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-muted-foreground text-[11px]">
                        <span className="flex items-center gap-1 text-foreground font-medium">
                          <Calendar className="size-3 text-teal-700" />
                          {appointment.date}
                        </span>
                        <span className="flex items-center gap-1 text-foreground font-medium">
                          <Clock className="size-3 text-teal-700" />
                          {appointment.timeSlot}
                        </span>
                        {appointment.doctor?.consultationFee && (
                          <span className="flex items-center gap-0.5">
                            <DollarSign className="size-3 text-muted-foreground" />
                            ${appointment.doctor.consultationFee}
                          </span>
                        )}
                      </div>

                      <p className="text-muted-foreground line-clamp-2 pt-0.5">
                        <span className="font-medium text-foreground">Reason:</span>{' '}
                        {appointment.reason}
                      </p>

                      {appointment.notes && (
                        <p className="rounded-md bg-muted/60 p-2 text-[11px] text-foreground font-medium">
                          Clinical Note: {appointment.notes}
                        </p>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 self-end sm:self-center">
                      {canCancel && (
                        <>
                          <Button
                            variant="outline"
                            size="xs"
                            onClick={() => {
                              setRescheduleTarget(appointment)
                              setIsRescheduleOpen(true)
                            }}
                            className="border-indigo-200 text-indigo-700 hover:bg-indigo-50 font-medium"
                          >
                            <RefreshCw className="size-3 mr-1 text-indigo-600" />
                            Reschedule
                          </Button>
                          <Button
                            variant="outline"
                            size="xs"
                            onClick={() => {
                              setCancelTarget(appointment)
                              setIsCancelOpen(true)
                            }}
                            className="text-destructive hover:bg-destructive/10 hover:text-destructive font-medium"
                          >
                            <XCircle className="size-3 mr-1" />
                            Cancel
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* 8. Patient Profile & Medical Contact Details */}
      <PatientProfileCard />

      {/* 9. Clinic Announcements & Care Guidance */}
      <Card className="shadow-xs border-border/80">
        <CardHeader>
          <div className="flex items-center gap-2">
            <span className="flex size-7 items-center justify-center rounded-lg bg-teal-100 text-teal-800">
              <Stethoscope className="size-4" />
            </span>
            <CardTitle className="text-base font-bold">Hospital Announcements & Care Advisory</CardTitle>
          </div>
          <CardDescription className="text-xs">Latest notices and healthcare guidance from medical staff</CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2">
            {overviewData?.announcements?.map((item, index) => (
              <li
                key={index}
                className="rounded-lg border border-border bg-muted/20 p-3 text-xs text-foreground flex items-start gap-2.5"
              >
                <div className="size-1.5 rounded-full bg-teal-600 mt-1.5 shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      {/* Book Appointment Dialog */}
      <BookAppointmentDialog
        open={isBookModalOpen}
        onOpenChange={setIsBookModalOpen}
        onSuccess={() => {
          void refetchAppointments()
          void refetchOverview()
        }}
      />

      {/* Add Record Dialog */}
      <AddMedicalRecordDialog
        open={isAddRecordModalOpen}
        onOpenChange={setIsAddRecordModalOpen}
        onSuccess={() => {
          void refetchMedicalRecords()
          void refetchOverview()
        }}
      />

      {/* Reschedule Appointment Dialog */}
      <RescheduleAppointmentDialog
        open={isRescheduleOpen}
        onOpenChange={setIsRescheduleOpen}
        appointment={rescheduleTarget}
        onSuccess={() => {
          void refetchAppointments()
          void refetchOverview()
        }}
      />

      {/* Cancel Appointment Dialog */}
      <CancelAppointmentDialog
        open={isCancelOpen}
        onOpenChange={setIsCancelOpen}
        appointment={cancelTarget}
        onSuccess={() => {
          void refetchAppointments()
          void refetchOverview()
        }}
      />
    </div>
  )
}

export default PatientDashboard
