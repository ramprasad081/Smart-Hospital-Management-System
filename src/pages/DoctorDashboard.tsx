import React, { useState, useEffect } from 'react'
import {
  Stethoscope,
  Users,
  Clock,
  AlertTriangle,
  RefreshCw,
  CheckCircle,
  UserCheck,
  Save,
  AlertCircle,
  Calendar,
  Check,
  X,
  FileText,
  Pill,
} from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { authService } from '../services/authService'
import {
  useMyDoctorProfile,
  useUpdateMyDoctorProfile,
  useDoctorPatients,
  useCreatePatientRecord,
} from '../hooks/useDoctors'
import { useMyAppointments, useUpdateAppointmentStatus } from '../hooks/useAppointments'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/card'
import { Badge } from '../components/ui/badge'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { Skeleton } from '../components/ui/skeleton'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '../components/ui/dialog'
import { getErrorMessage } from '../lib/errorHandler'
import type { AppointmentStatus } from '../types/appointment'
import type { MedicalRecordType } from '../types/patient'

const ALL_WEEKDAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
]

export function DoctorDashboard() {
  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['doctorDashboard'],
    queryFn: () => authService.getDoctorDashboard(),
  })

  // Doctor Self Profile hooks
  const {
    data: myProfile,
    isLoading: isProfileLoading,
    refetch: refetchProfile,
  } = useMyDoctorProfile()
  const updateProfileMutation = useUpdateMyDoctorProfile()

  // Real Appointments from MongoDB
  const [appointmentFilter, setAppointmentFilter] = useState<AppointmentStatus | ''>('')
  const {
    data: appointments = [],
    isLoading: isAppointmentsLoading,
    isError: isAppointmentsError,
    error: appointmentsError,
    refetch: refetchAppointments,
    isFetching: isAppointmentsFetching,
  } = useMyAppointments({ status: appointmentFilter })

  const updateStatusMutation = useUpdateAppointmentStatus()
  const [actionError, setActionError] = useState<string | null>(null)
  const [processingId, setProcessingId] = useState<string | null>(null)

  // Authorized Patients & Clinical Charting hooks
  const {
    data: authorizedPatients = [],
    isLoading: isPatientsLoading,
  } = useDoctorPatients()
  const createRecordMutation = useCreatePatientRecord()

  // Charting Dialog State
  const [chartingPatient, setChartingPatient] = useState<{ id: string; name: string } | null>(null)
  const [chartTitle, setChartTitle] = useState('')
  const [chartType, setChartType] = useState<MedicalRecordType>('Diagnosis')
  const [chartDate, setChartDate] = useState(() => new Date().toISOString().split('T')[0])
  const [chartDiagnosis, setChartDiagnosis] = useState('')
  const [chartMedName, setChartMedName] = useState('')
  const [chartMedDosage, setChartMedDosage] = useState('')
  const [chartMedFreq, setChartMedFreq] = useState('')
  const [chartNotes, setChartNotes] = useState('')
  const [chartError, setChartError] = useState<string | null>(null)

  // Profile Form State
  const [specialization, setSpecialization] = useState('')
  const [qualifications, setQualifications] = useState('')
  const [experience, setExperience] = useState<number | string>('')
  const [fee, setFee] = useState<number | string>('')
  const [bio, setBio] = useState('')
  const [startTime, setStartTime] = useState('09:00')
  const [endTime, setEndTime] = useState('17:00')
  const [selectedDays, setSelectedDays] = useState<string[]>([
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
  ])
  const [profileSuccessMsg, setProfileSuccessMsg] = useState<string | null>(null)
  const [profileErrorMsg, setProfileErrorMsg] = useState<string | null>(null)

  // Populate form with fetched profile
  useEffect(() => {
    if (myProfile) {
      setSpecialization(myProfile.specialization || '')
      setQualifications(myProfile.qualifications ? myProfile.qualifications.join(', ') : '')
      setExperience(myProfile.experience ?? '')
      setFee(myProfile.consultationFee ?? '')
      setBio(myProfile.bio || '')
      if (myProfile.availability?.workingHours) {
        setStartTime(myProfile.availability.workingHours.start || '09:00')
        setEndTime(myProfile.availability.workingHours.end || '17:00')
      }
      if (myProfile.availability?.days && Array.isArray(myProfile.availability.days)) {
        setSelectedDays(myProfile.availability.days)
      }
    }
  }, [myProfile])

  const toggleDay = (day: string) => {
    setSelectedDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day],
    )
  }

  const handleStatusChange = async (appointmentId: string, targetStatus: AppointmentStatus) => {
    setActionError(null)
    setProcessingId(appointmentId)

    try {
      await updateStatusMutation.mutateAsync({
        id: appointmentId,
        payload: {
          status: targetStatus,
          notes: `Updated to ${targetStatus} by attending physician`,
        },
      })
      void refetchAppointments()
    } catch (err: unknown) {
      setActionError(getErrorMessage(err, `Failed to update status to ${targetStatus}.`))
    } finally {
      setProcessingId(null)
    }
  }

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    setProfileSuccessMsg(null)
    setProfileErrorMsg(null)

    if (selectedDays.length === 0) {
      setProfileErrorMsg('Please select at least one practicing weekday for your availability.')
      return
    }

    const qualsArray = qualifications
      .split(',')
      .map((q) => q.trim())
      .filter(Boolean)

    if (qualsArray.length === 0) {
      setProfileErrorMsg('At least one degree or qualification is required.')
      return
    }

    if (Number(experience) < 0 || Number(fee) < 0) {
      setProfileErrorMsg('Experience and fee must be non-negative.')
      return
    }

    try {
      await updateProfileMutation.mutateAsync({
        specialization: specialization.trim(),
        qualifications: qualsArray,
        experience: Number(experience),
        consultationFee: Number(fee),
        bio: bio.trim(),
        availability: {
          days: selectedDays,
          workingHours: {
            start: startTime,
            end: endTime,
          },
        },
      })
      setProfileSuccessMsg('Your clinical profile and availability settings have been updated!')
      void refetchProfile()
    } catch (err: unknown) {
      setProfileErrorMsg(getErrorMessage(err, 'Failed to update profile.'))
    }
  }

  const handleSaveChart = async (e: React.FormEvent) => {
    e.preventDefault()
    setChartError(null)

    if (!chartingPatient) return

    if (!chartTitle.trim()) {
      setChartError('Record title is required.')
      return
    }

    const meds = chartMedName.trim()
      ? [
          {
            name: chartMedName.trim(),
            dosage: chartMedDosage.trim() || 'As directed',
            frequency: chartMedFreq.trim() || 'Daily',
          },
        ]
      : []

    try {
      await createRecordMutation.mutateAsync({
        patientId: chartingPatient.id,
        payload: {
          title: chartTitle.trim(),
          type: chartType,
          recordDate: chartDate,
          diagnosis: chartDiagnosis.trim(),
          medications: meds,
          notes: chartNotes.trim(),
        },
      })

      setChartingPatient(null)
      setChartTitle('')
      setChartDiagnosis('')
      setChartMedName('')
      setChartMedDosage('')
      setChartMedFreq('')
      setChartNotes('')
    } catch (err: unknown) {
      setChartError(getErrorMessage(err, 'Failed to save clinical record.'))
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

  const pendingCount = appointments.filter((a) => a.status === 'Pending').length
  const completedCount = appointments.filter((a) => a.status === 'Completed').length
  const confirmedCount = appointments.filter((a) => a.status === 'Confirmed').length

  if (isLoading && isProfileLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <div className="grid gap-4 sm:grid-cols-4">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
        <Skeleton className="h-48" />
      </div>
    )
  }

  if (isError) {
    return (
      <Card className="border-destructive/40 bg-destructive/5">
        <CardContent className="flex flex-col items-center justify-center p-6 text-center space-y-3">
          <AlertTriangle className="size-8 text-destructive" />
          <p className="font-medium text-destructive">
            {getErrorMessage(error, 'Failed to load doctor dashboard')}
          </p>
          <Button variant="outline" size="sm" onClick={() => void refetch()} disabled={isFetching}>
            <RefreshCw className={`size-4 ${isFetching ? 'animate-spin' : ''}`} /> Try Again
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl flex items-center gap-2">
            <Stethoscope className="size-7 text-teal-700" />
            Doctor Clinical Workspace
          </h1>
          <p className="text-sm text-muted-foreground">
            Physician: {data?.doctor?.name} • Specialization:{' '}
            <strong className="text-foreground">{myProfile?.specialization || 'Physician'}</strong>
          </p>
        </div>
        <Badge variant="outline" className="w-fit text-blue-700 border-blue-200 bg-blue-50">
          Doctor Authorization Verified
        </Badge>
      </div>

      {/* KPI Cards (Derived from real MongoDB appointments) */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Bookings</CardTitle>
            <Users className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{appointments.length}</div>
            <p className="text-xs text-muted-foreground mt-1">Appointments on schedule</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Requests</CardTitle>
            <Clock className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-600">{pendingCount}</div>
            <p className="text-xs text-muted-foreground mt-1">Requires confirmation</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Confirmed Visits</CardTitle>
            <CheckCircle className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-teal-700">{confirmedCount}</div>
            <p className="text-xs text-muted-foreground mt-1">Ready for consultation</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completed</CardTitle>
            <CheckCircle className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-700">{completedCount}</div>
            <p className="text-xs text-muted-foreground mt-1">Consultations finalized</p>
          </CardContent>
        </Card>
      </div>

      {/* Action Error Callout */}
      {actionError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive"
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

      {/* Main Grid: Consultations & Profile Self-Editor */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Left Column: Real Appointments from MongoDB */}
        <div className="space-y-6">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Calendar className="size-4 text-teal-700" />
                    Patient Appointments
                  </CardTitle>
                  <CardDescription>
                    Review patient bookings, confirm requests, or complete visits
                  </CardDescription>
                </div>

                {/* Filter Pills */}
                <div className="flex flex-wrap items-center gap-1 text-[11px]">
                  {(['', 'Pending', 'Confirmed', 'Completed', 'Cancelled'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setAppointmentFilter(st)}
                      className={`rounded-full px-2 py-0.5 transition-colors ${
                        appointmentFilter === st
                          ? 'bg-teal-700 text-white font-medium'
                          : 'bg-muted hover:bg-muted/80 text-foreground'
                      }`}
                    >
                      {st === '' ? 'All' : st}
                    </button>
                  ))}
                </div>
              </div>
            </CardHeader>

            <CardContent>
              {isAppointmentsLoading ? (
                <div className="space-y-3">
                  <Skeleton className="h-16 w-full" />
                  <Skeleton className="h-16 w-full" />
                </div>
              ) : isAppointmentsError ? (
                <div className="p-4 text-center space-y-2">
                  <p className="text-xs text-destructive">
                    {getErrorMessage(appointmentsError, 'Failed to load appointments')}
                  </p>
                  <Button
                    variant="outline"
                    size="xs"
                    onClick={() => void refetchAppointments()}
                    disabled={isAppointmentsFetching}
                  >
                    Retry
                  </Button>
                </div>
              ) : appointments.length === 0 ? (
                <div className="rounded-md border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
                  {appointmentFilter
                    ? `No appointments with status '${appointmentFilter}'.`
                    : 'No appointments currently booked for your schedule.'}
                </div>
              ) : (
                <div className="space-y-3">
                  {appointments.map((appointment) => {
                    const isProcessing = processingId === appointment._id
                    const isPending = appointment.status === 'Pending'
                    const isConfirmed = appointment.status === 'Confirmed'

                    return (
                      <div
                        key={appointment._id}
                        className="rounded-lg border border-border p-3 text-xs space-y-2 hover:border-teal-200 transition-colors"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-bold text-sm text-foreground">
                              {appointment.patient?.name || 'Patient'}
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                              {appointment.patient?.email}
                            </p>
                          </div>
                          <Badge
                            variant="outline"
                            className={`text-[10px] capitalize font-medium ${getStatusBadge(
                              appointment.status,
                            )}`}
                          >
                            {appointment.status}
                          </Badge>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 text-muted-foreground text-[11px]">
                          <span className="flex items-center gap-1 font-medium text-foreground">
                            <Calendar className="size-3 text-teal-700" />
                            {appointment.date}
                          </span>
                          <span className="flex items-center gap-1 font-medium text-foreground">
                            <Clock className="size-3 text-teal-700" />
                            {appointment.timeSlot}
                          </span>
                        </div>

                        <p className="text-muted-foreground text-xs">
                          <span className="font-semibold text-foreground">Reason:</span>{' '}
                          {appointment.reason}
                        </p>

                        {/* Action buttons based on status */}
                        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-border/50">
                          {isPending && (
                            <>
                              <Button
                                size="xs"
                                variant="default"
                                onClick={() => handleStatusChange(appointment._id, 'Confirmed')}
                                disabled={isProcessing || updateStatusMutation.isPending}
                                className="gap-1 bg-teal-700 hover:bg-teal-800 text-white"
                              >
                                <Check className="size-3" />
                                Confirm Request
                              </Button>
                              <Button
                                size="xs"
                                variant="outline"
                                onClick={() => handleStatusChange(appointment._id, 'Rejected')}
                                disabled={isProcessing || updateStatusMutation.isPending}
                                className="gap-1 text-destructive hover:bg-destructive/10"
                              >
                                <X className="size-3" />
                                Reject
                              </Button>
                            </>
                          )}

                          {isConfirmed && (
                            <>
                              <Button
                                size="xs"
                                variant="default"
                                onClick={() => handleStatusChange(appointment._id, 'Completed')}
                                disabled={isProcessing || updateStatusMutation.isPending}
                                className="gap-1 bg-blue-700 hover:bg-blue-800 text-white"
                              >
                                <CheckCircle className="size-3" />
                                Mark Completed
                              </Button>
                              <Button
                                size="xs"
                                variant="outline"
                                onClick={() => handleStatusChange(appointment._id, 'Cancelled')}
                                disabled={isProcessing || updateStatusMutation.isPending}
                                className="gap-1 text-destructive hover:bg-destructive/10"
                              >
                                <X className="size-3" />
                                Cancel Visit
                              </Button>
                            </>
                          )}

                          {!isPending && !isConfirmed && (
                            <span className="text-[11px] text-muted-foreground italic">
                              Status finalized ({appointment.status})
                            </span>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Authorized Patients & Charting Section (Requirement 5 & 7) */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base flex items-center gap-2">
                    <UserCheck className="size-4 text-teal-700" />
                    Authorized Patient Registry & Charting
                  </CardTitle>
                  <CardDescription>
                    Direct care patients eligible for clinical record updates
                  </CardDescription>
                </div>
                <Badge variant="secondary" className="text-xs">
                  {authorizedPatients.length} Patients
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              {isPatientsLoading ? (
                <div className="space-y-2">
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-12 w-full" />
                </div>
              ) : authorizedPatients.length === 0 ? (
                <div className="rounded-md border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
                  No active patients on file yet. Once patients book appointments with you, they will appear here for charting.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {authorizedPatients.map((patient: any) => (
                    <div
                      key={patient.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-lg border border-border p-3 text-xs hover:border-teal-200 transition-colors"
                    >
                      <div className="space-y-0.5">
                        <p className="font-bold text-sm text-foreground">{patient.name}</p>
                        <p className="text-muted-foreground text-[11px]">
                          {patient.email} {patient.phone ? `• ${patient.phone}` : ''}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          Total Visits: <strong>{patient.totalAppointments}</strong>
                          {patient.lastAppointment && (
                            <span> • Last: {patient.lastAppointment.date} ({patient.lastAppointment.status})</span>
                          )}
                        </p>
                      </div>

                      <Button
                        size="xs"
                        variant="outline"
                        onClick={() =>
                          setChartingPatient({
                            id: patient.id,
                            name: patient.name,
                          })
                        }
                        className="gap-1.5 self-start sm:self-auto text-teal-700 border-teal-200 hover:bg-teal-50"
                      >
                        <FileText className="size-3.5" />
                        Chart Medical Visit
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Doctor Self-Profile & Availability Manager (Requirement 6) */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <UserCheck className="size-5 text-teal-700" />
              <CardTitle className="text-base">Physician Profile & Availability Settings</CardTitle>
            </div>
            <CardDescription>
              Configure your clinical focus, fee, working hours, and weekly practice schedule
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isProfileLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-9 w-full" />
                <Skeleton className="h-9 w-full" />
                <Skeleton className="h-20 w-full" />
              </div>
            ) : (
              <form onSubmit={handleUpdateProfile} className="space-y-3.5">
                {profileSuccessMsg && (
                  <div className="flex items-center gap-2 rounded-md border border-teal-200 bg-teal-50 p-2.5 text-xs text-teal-800">
                    <CheckCircle className="size-4 shrink-0" />
                    <span>{profileSuccessMsg}</span>
                  </div>
                )}

                {profileErrorMsg && (
                  <div className="flex items-center gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-2.5 text-xs text-destructive">
                    <AlertCircle className="size-4 shrink-0" />
                    <span>{profileErrorMsg}</span>
                  </div>
                )}

                <div className="space-y-1">
                  <label className="text-xs font-medium">Specialization</label>
                  <Input
                    value={specialization}
                    onChange={(e) => setSpecialization(e.target.value)}
                    placeholder="e.g. Cardiology"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium">
                    Degrees & Qualifications (comma separated)
                  </label>
                  <Input
                    value={qualifications}
                    onChange={(e) => setQualifications(e.target.value)}
                    placeholder="MBBS, MD - Cardiology, FACC"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-medium">Experience (Years)</label>
                    <Input
                      type="number"
                      min="0"
                      value={experience}
                      onChange={(e) => setExperience(e.target.value)}
                      required
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-medium">Consultation Fee ($ USD)</label>
                    <Input
                      type="number"
                      min="0"
                      value={fee}
                      onChange={(e) => setFee(e.target.value)}
                      required
                    />
                  </div>
                </div>

                {/* Availability: Working Hours */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-medium">Shift Start Time</label>
                    <Input
                      type="time"
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium">Shift End Time</label>
                    <Input
                      type="time"
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                    />
                  </div>
                </div>

                {/* Availability: Weekday Practice Days (Requirement 6) */}
                <div className="space-y-1.5 pt-1">
                  <label className="text-xs font-medium block">
                    Practicing Weekdays (Available for Patient Appointments)
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {ALL_WEEKDAYS.map((day) => {
                      const isSelected = selectedDays.includes(day)
                      return (
                        <button
                          key={day}
                          type="button"
                          onClick={() => toggleDay(day)}
                          className={`rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
                            isSelected
                              ? 'bg-teal-700 text-white shadow-xs'
                              : 'bg-muted hover:bg-muted/80 text-muted-foreground border border-border'
                          }`}
                        >
                          {day}
                        </button>
                      )
                    })}
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Selected: {selectedDays.length > 0 ? selectedDays.join(', ') : 'None'}
                  </p>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium">Short Biography</label>
                  <textarea
                    rows={3}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Brief background on your clinical focus, research, and patient care philosophies..."
                    className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-xs shadow-xs focus-visible:outline-none focus-visible:border-ring focus-visible:ring-2"
                  />
                </div>

                <Button
                  type="submit"
                  size="sm"
                  className="w-full"
                  disabled={updateProfileMutation.isPending}
                >
                  <Save className="size-3.5" />
                  {updateProfileMutation.isPending ? 'Saving Profile...' : 'Save Profile & Availability'}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Chart Medical Visit Modal Dialog (Requirement 7) */}
      <Dialog open={Boolean(chartingPatient)} onOpenChange={(open) => !open && setChartingPatient(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg">Chart Medical Visit</DialogTitle>
            <DialogDescription>
              Record clinical findings, diagnoses, and prescriptions for{' '}
              <strong>{chartingPatient?.name}</strong>.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveChart} className="space-y-3 pt-1">
            {chartError && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-2.5 text-xs text-destructive"
              >
                <AlertCircle className="size-4 shrink-0" />
                <span>{chartError}</span>
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs font-semibold">Visit Title / Reason</label>
              <Input
                placeholder="e.g. Clinical Follow-up Consultation"
                value={chartTitle}
                onChange={(e) => setChartTitle(e.target.value)}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Record Category</label>
                <select
                  value={chartType}
                  onChange={(e) => setChartType(e.target.value as MedicalRecordType)}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-xs shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="Diagnosis">Diagnosis</option>
                  <option value="Prescription">Prescription</option>
                  <option value="Lab Report">Lab Report</option>
                  <option value="Vaccination">Vaccination</option>
                  <option value="Imaging">Imaging</option>
                  <option value="General Note">General Note</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold">Date of Visit</label>
                <Input
                  type="date"
                  value={chartDate}
                  onChange={(e) => setChartDate(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold">Diagnosis / Clinical Findings</label>
              <Input
                placeholder="e.g. Stage 1 Essential Hypertension"
                value={chartDiagnosis}
                onChange={(e) => setChartDiagnosis(e.target.value)}
              />
            </div>

            {/* Prescribed Medication Sub-form */}
            <div className="space-y-1 rounded-md border border-border bg-muted/20 p-2.5">
              <label className="text-xs font-semibold flex items-center gap-1.5 text-emerald-800">
                <Pill className="size-3.5" /> Prescribed Medication (Optional)
              </label>
              <div className="grid grid-cols-3 gap-2 pt-1">
                <Input
                  placeholder="Drug Name"
                  value={chartMedName}
                  onChange={(e) => setChartMedName(e.target.value)}
                  className="text-xs"
                />
                <Input
                  placeholder="Dosage (e.g. 10mg)"
                  value={chartMedDosage}
                  onChange={(e) => setChartMedDosage(e.target.value)}
                  className="text-xs"
                />
                <Input
                  placeholder="Frequency (e.g. Once daily)"
                  value={chartMedFreq}
                  onChange={(e) => setChartMedFreq(e.target.value)}
                  className="text-xs"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold">Physician Notes & Patient Instructions</label>
              <textarea
                rows={3}
                placeholder="Care instructions, lifestyle modifications, or follow-up schedule..."
                value={chartNotes}
                onChange={(e) => setChartNotes(e.target.value)}
                className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-xs shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>

            <DialogFooter className="gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setChartingPatient(null)}
                disabled={createRecordMutation.isPending}
              >
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={createRecordMutation.isPending}>
                {createRecordMutation.isPending ? 'Filing Chart...' : 'Save Clinical Record'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default DoctorDashboard
