import { useState, useMemo, useEffect } from 'react'
import { Link } from 'react-router'
import {
  Calendar as CalendarIcon,
  Clock,
  Search,
  MessageSquare,
  ChevronLeft,
  ChevronRight,
  Star,
  CheckCircle2,
  AlertCircle,
  Stethoscope,
  DollarSign,
  RefreshCw,
  XCircle,
  Sparkles,
  CalendarCheck,
  Bell,
} from 'lucide-react'
import { Button } from '../components/ui/button'
import { Badge } from '../components/ui/badge'
import { Input } from '../components/ui/input'
import { Skeleton } from '../components/ui/skeleton'
import { useDoctors, useSpecializations } from '../hooks/useDoctors'
import {
  useAvailableSlots,
  useCreateAppointment,
  useMyAppointments,
} from '../hooks/useAppointments'
import { useUnreadNotificationsCount } from '../hooks/useNotifications'
import { useAuth } from '../context/AuthContext'
import { getErrorMessage } from '../lib/errorHandler'
import { RescheduleAppointmentDialog } from '../components/appointments/RescheduleAppointmentDialog'
import { CancelAppointmentDialog } from '../components/appointments/CancelAppointmentDialog'
import type { Appointment } from '../types/appointment'

// Curated doctor portraits matching the clean medical style
const DOCTOR_AVATARS: Record<string, string> = {
  'Dr. Ralph Edwards': 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=300&auto=format&fit=crop&q=80',
  'Dr. Ronald Richards': 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=300&auto=format&fit=crop&q=80',
  'Dr. Albert Boje': 'https://images.unsplash.com/photo-1537368910025-700350fe46c7?w=300&auto=format&fit=crop&q=80',
  'Dr. Floyd Miles': 'https://images.unsplash.com/photo-1582750433449-648ed127bb54?w=300&auto=format&fit=crop&q=80',
  'Dr. Leslie Alexander': 'https://images.unsplash.com/photo-1594824813511-1a89c933b91a?w=300&auto=format&fit=crop&q=80',
  'Prof. Brooklyn Crean': 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=300&auto=format&fit=crop&q=80',
  'Dr. Courtney Henry': 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=300&auto=format&fit=crop&q=80',
  'Prof. Eleanor Pena': 'https://images.unsplash.com/photo-1551836022-d5d88e9218df?w=300&auto=format&fit=crop&q=80',
  'Dr. Sarah Smith': 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=300&auto=format&fit=crop&q=80',
  'Dr. James Wilson': 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=300&auto=format&fit=crop&q=80',
  'Dr. Emily Chen': 'https://images.unsplash.com/photo-1594824813511-1a89c933b91a?w=300&auto=format&fit=crop&q=80',
  'Dr. Marcus Vance': 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=300&auto=format&fit=crop&q=80',
}

const DEFAULT_AVATAR =
  'https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=300&auto=format&fit=crop&q=80'

const SYMPTOM_SUGGESTIONS = [
  'Red, itchy skin for a week',
  'Flaky patches',
  'Mild burning sensation',
  'Skin sensitivity',
  'Persistent headache',
  'Fever & chills',
  'Joint stiffness',
  'Fatigue & low energy',
]

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

const DAY_OF_WEEK_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function formatToYMD(d: Date): string {
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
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

export function AppointmentPage() {
  const { user } = useAuth()

  // State: Tab view (Booking vs Manage Appointments)
  const [activeTab, setActiveTab] = useState<'booking' | 'my-appointments'>('booking')

  // State: Calendar Navigation
  const [currentDate, setCurrentDate] = useState(() => new Date())
  const [selectedDateStr, setSelectedDateStr] = useState(() => formatToYMD(new Date()))

  // State: Selected Doctor & Slot
  const [selectedDoctorId, setSelectedDoctorId] = useState<string>('')
  const [selectedSlot, setSelectedSlot] = useState<string>('')
  const [patientConcerns, setPatientConcerns] = useState<string>(
    'Red, itchy skin for a week. Worse after sun.\nSymptoms:\n• Flaky patches\n• Mild burning\n• Skin sensitivity',
  )

  // Search & Filter
  const [searchTerm, setSearchTerm] = useState('')
  const [specialtyFilter, setSpecialtyFilter] = useState('')

  // Dialogs for Reschedule & Cancel
  const [rescheduleAppointmentData, setRescheduleAppointmentData] = useState<Appointment | null>(
    null,
  )
  const [isRescheduleOpen, setIsRescheduleOpen] = useState(false)
  const [cancelAppointmentData, setCancelAppointmentData] = useState<Appointment | null>(null)
  const [isCancelOpen, setIsCancelOpen] = useState(false)

  // Booking Feedback Messages
  const [bookingError, setBookingError] = useState<string | null>(null)
  const [bookingSuccess, setBookingSuccess] = useState<string | null>(null)

  // Queries
  const { data: doctorsData, isLoading: isDoctorsLoading } = useDoctors({
    search: searchTerm,
    specialization: specialtyFilter,
    status: 'active',
    limit: 50,
  })

  const { data: specializations = [] } = useSpecializations()

  // Auto-select first doctor if none selected
  useEffect(() => {
    if (doctorsData?.doctors && doctorsData.doctors.length > 0 && !selectedDoctorId) {
      setSelectedDoctorId(doctorsData.doctors[0].id)
    }
  }, [doctorsData, selectedDoctorId])

  // Reset selected slot when doctor or date changes
  useEffect(() => {
    setSelectedSlot('')
    setBookingError(null)
  }, [selectedDoctorId, selectedDateStr])

  // Selected Doctor Object
  const selectedDoctor = useMemo(() => {
    if (!doctorsData?.doctors) return null
    return doctorsData.doctors.find((d) => d.id === selectedDoctorId) || doctorsData.doctors[0]
  }, [doctorsData, selectedDoctorId])

  // Real-time available slots for selected doctor & date
  const {
    data: slotsData,
    isLoading: isSlotsLoading,
    isError: isSlotsError,
    error: slotsError,
    refetch: refetchSlots,
  } = useAvailableSlots(selectedDoctorId, selectedDateStr)

  // User's own appointments
  const {
    data: myAppointments = [],
    isLoading: isAppointmentsLoading,
    refetch: refetchMyAppointments,
  } = useMyAppointments()
  const { data: unreadNotificationsCount = 0 } = useUnreadNotificationsCount()

  const createAppointmentMutation = useCreateAppointment()

  // Calendar calculations
  const year = currentDate.getFullYear()
  const month = currentDate.getMonth()

  const firstDayOfMonth = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()

  const todayYMD = formatToYMD(new Date())

  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1))
  }

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1))
  }

  const handleDateSelect = (dayNum: number) => {
    const chosen = new Date(year, month, dayNum)
    const ymd = formatToYMD(chosen)
    if (ymd < todayYMD) return // Disable past dates
    setSelectedDateStr(ymd)
  }

  // Selected date formatted for display (e.g., "Wed, 4 June 2025")
  const selectedDateHeader = useMemo(() => {
    if (!selectedDateStr) return ''
    const parts = selectedDateStr.split('-').map(Number)
    const d = new Date(parts[0], parts[1] - 1, parts[2])
    const dayName = DAY_OF_WEEK_NAMES[d.getDay()]
    const monthName = MONTH_NAMES[d.getMonth()]
    return `${dayName}, ${parts[2]} ${monthName} ${parts[0]}`
  }, [selectedDateStr])

  // Handle Book Now submit
  const handleBookNow = async () => {
    setBookingError(null)
    setBookingSuccess(null)

    if (!selectedDoctorId) {
      setBookingError('Please select a doctor.')
      return
    }

    if (!selectedDateStr || selectedDateStr < todayYMD) {
      setBookingError('Please select a valid present or future date.')
      return
    }

    if (!selectedSlot) {
      setBookingError('Please select an available real-time time slot.')
      return
    }

    if (!patientConcerns.trim() || patientConcerns.trim().length < 3) {
      setBookingError('Please enter your patient concerns / symptoms (at least 3 characters).')
      return
    }

    try {
      await createAppointmentMutation.mutateAsync({
        doctorId: selectedDoctorId,
        date: selectedDateStr,
        timeSlot: selectedSlot,
        reason: patientConcerns.trim(),
      })

      setBookingSuccess(
        `Appointment successfully booked with ${selectedDoctor?.name || 'Physician'} for ${selectedDateHeader} at ${formatSlotDisplay(selectedSlot)}!`,
      )
      setSelectedSlot('')
      void refetchSlots()
      void refetchMyAppointments()
    } catch (err: unknown) {
      setBookingError(getErrorMessage(err, 'Could not complete appointment booking.'))
    }
  }

  const handleOpenReschedule = (apt: Appointment) => {
    setRescheduleAppointmentData(apt)
    setIsRescheduleOpen(true)
  }

  const handleOpenCancel = (apt: Appointment) => {
    setCancelAppointmentData(apt)
    setIsCancelOpen(true)
  }

  const appendSymptom = (symptom: string) => {
    setPatientConcerns((prev) => {
      if (prev.includes(symptom)) return prev
      return prev ? `${prev}\n• ${symptom}` : `• ${symptom}`
    })
  }

  // Count active appointments for the badge
  const activeAppointmentsCount = myAppointments.filter(
    (a) => a.status === 'Pending' || a.status === 'Confirmed',
  ).length

  return (
    <div className="min-h-screen bg-slate-50/70 text-slate-900 pb-12">
      {/* Top Header matching mockup design */}
      <div className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="max-w-[1580px] mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-md shadow-indigo-600/20">
              <Sparkles className="size-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-slate-900">Appointment</h1>
                <Badge className="bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border-indigo-200 text-xs font-semibold">
                  Smart Scheduling
                </Badge>
              </div>
              <p className="text-xs text-slate-500">
                Real-time slot availability • Double-booking protection • Instant Reschedule & Cancel
              </p>
            </div>
          </div>

          {/* Action Tabs & Profile header items */}
          <div className="flex items-center gap-3">
            <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200/80 text-xs font-medium">
              <button
                onClick={() => setActiveTab('booking')}
                className={`px-3.5 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                  activeTab === 'booking'
                    ? 'bg-white text-indigo-700 font-semibold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <CalendarIcon className="size-3.5" />
                Schedule Appointment
              </button>
              <button
                onClick={() => setActiveTab('my-appointments')}
                className={`px-3.5 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                  activeTab === 'my-appointments'
                    ? 'bg-white text-indigo-700 font-semibold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <CalendarCheck className="size-3.5" />
                My Appointments
                {activeAppointmentsCount > 0 && (
                  <span className="ml-1 px-1.5 py-0.5 rounded-full bg-indigo-600 text-white text-[10px] font-bold">
                    {activeAppointmentsCount}
                  </span>
                )}
              </button>
            </div>

            {/* Notification Bell */}
            <Link
              to="/notifications"
              aria-label="Notifications"
              title="Notifications"
              className="relative p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 transition-colors"
            >
              <Bell className="size-4" />
              {unreadNotificationsCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center">
                  {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
                </span>
              )}
            </Link>

            {/* User Profile Pill */}
            {user && (
              <div className="flex items-center gap-2.5 pl-2 border-l border-slate-200">
                <div className="size-9 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-sm">
                  {user.name.charAt(0)}
                </div>
                <div className="hidden md:flex flex-col text-left">
                  <span className="text-xs font-bold leading-tight text-slate-800">{user.name}</span>
                  <span className="text-[10px] text-slate-500 leading-tight">{user.email}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-[1580px] mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        {/* Global Feedback Banner */}
        {bookingSuccess && (
          <div className="mb-6 rounded-2xl border border-emerald-300 bg-emerald-50/90 p-4 text-sm text-emerald-900 flex items-start justify-between shadow-xs">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="size-5 text-emerald-600 shrink-0" />
              <div>
                <span className="font-semibold">{bookingSuccess}</span>
                <p className="text-xs text-emerald-700 mt-0.5">
                  Slot is now reserved. You can review or reschedule it in the &quot;My Appointments&quot; tab.
                </p>
              </div>
            </div>
            <button
              onClick={() => setBookingSuccess(null)}
              className="text-emerald-700 hover:text-emerald-900"
            >
              <XCircle className="size-4" />
            </button>
          </div>
        )}

        {bookingError && (
          <div className="mb-6 rounded-2xl border border-rose-300 bg-rose-50/90 p-4 text-sm text-rose-900 flex items-start justify-between shadow-xs">
            <div className="flex items-center gap-2.5">
              <AlertCircle className="size-5 text-rose-600 shrink-0" />
              <div>
                <span className="font-semibold">{bookingError}</span>
              </div>
            </div>
            <button
              onClick={() => setBookingError(null)}
              className="text-rose-700 hover:text-rose-900"
            >
              <XCircle className="size-4" />
            </button>
          </div>
        )}

        {/* ================= VIEW 1: SMART SCHEDULING (3-COLUMN DASHBOARD) ================= */}
        {activeTab === 'booking' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* LEFT COLUMN: Booking Appointment (Calendar, Real-Time Slots & Concerns) */}
            <div className="lg:col-span-3 space-y-5">
              <div className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs space-y-5">
                <div>
                  <h2 className="text-base font-bold text-slate-900">Booking Appointment</h2>
                  <p className="text-xs text-slate-500">Pick preferred appointment date</p>
                </div>

                {/* Calendar Month & Controls */}
                <div className="rounded-2xl border border-slate-100 bg-slate-50/60 p-3.5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-slate-800">
                      {MONTH_NAMES[month]} {year}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={handlePrevMonth}
                        className="p-1 rounded-lg hover:bg-slate-200/70 text-slate-600 transition-colors"
                        aria-label="Previous Month"
                      >
                        <ChevronLeft className="size-4" />
                      </button>
                      <button
                        onClick={handleNextMonth}
                        className="p-1 rounded-lg hover:bg-slate-200/70 text-slate-600 transition-colors"
                        aria-label="Next Month"
                      >
                        <ChevronRight className="size-4" />
                      </button>
                    </div>
                  </div>

                  {/* Day of week headers */}
                  <div className="grid grid-cols-7 text-center text-xs font-semibold">
                    <span className="text-rose-500">Sun</span>
                    <span className="text-slate-500">Mon</span>
                    <span className="text-slate-500">Tue</span>
                    <span className="text-slate-500">Wed</span>
                    <span className="text-slate-500">Thu</span>
                    <span className="text-slate-500">Fri</span>
                    <span className="text-slate-500">Sat</span>
                  </div>

                  {/* Calendar Days Grid */}
                  <div className="grid grid-cols-7 gap-1 text-center text-xs">
                    {/* Empty placeholder cells for previous month padding */}
                    {Array.from({ length: firstDayOfMonth }).map((_, i) => (
                      <div key={`empty-${i}`} className="h-8" />
                    ))}

                    {/* Month Days */}
                    {Array.from({ length: daysInMonth }).map((_, i) => {
                      const dayNum = i + 1
                      const dateObj = new Date(year, month, dayNum)
                      const ymd = formatToYMD(dateObj)
                      const isPast = ymd < todayYMD
                      const isSelected = ymd === selectedDateStr
                      const isSunday = dateObj.getDay() === 0

                      return (
                        <button
                          key={dayNum}
                          disabled={isPast}
                          onClick={() => handleDateSelect(dayNum)}
                          className={`h-8 w-8 mx-auto flex items-center justify-center rounded-full text-xs font-medium transition-all ${
                            isSelected
                              ? 'bg-indigo-600 text-white font-bold shadow-md shadow-indigo-600/30 ring-2 ring-indigo-300'
                              : isPast
                                ? 'text-slate-300 cursor-not-allowed'
                                : isSunday
                                  ? 'text-rose-500 hover:bg-rose-50'
                                  : 'text-slate-700 hover:bg-slate-200/80 font-normal'
                          }`}
                        >
                          {dayNum}
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Selected Date & Real-Time Time Slots */}
                <div className="space-y-3 pt-1 border-t border-slate-100">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800">{selectedDateHeader}</span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                      <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      Live Slots
                    </span>
                  </div>

                  {isSlotsLoading ? (
                    <div className="grid grid-cols-2 gap-2">
                      {Array.from({ length: 8 }).map((_, idx) => (
                        <Skeleton key={idx} className="h-9 rounded-xl" />
                      ))}
                    </div>
                  ) : isSlotsError ? (
                    <div className="p-3 rounded-xl border border-rose-200 bg-rose-50 text-xs text-rose-800">
                      {getErrorMessage(slotsError, 'Could not load slots for this date.')}
                    </div>
                  ) : !slotsData?.isDoctorWorkingDay ? (
                    <div className="p-3 rounded-xl border border-amber-200 bg-amber-50 text-xs text-amber-900 leading-relaxed">
                      {selectedDoctor?.name || 'Doctor'} does not take appointments on{' '}
                      <span className="font-semibold">{slotsData?.dayName || 'this day'}</span>. Please
                      select another day.
                    </div>
                  ) : (slotsData?.slots || []).length === 0 ? (
                    <div className="p-3 text-center text-xs text-slate-400">
                      No slots available for this date.
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      {slotsData.slots.map((slot) => {
                        const isSelected = selectedSlot === slot.timeSlot
                        const isAvailable = slot.isAvailable

                        return (
                          <button
                            key={slot.timeSlot}
                            type="button"
                            disabled={!isAvailable}
                            onClick={() => setSelectedSlot(slot.timeSlot)}
                            className={`py-2 px-2.5 rounded-xl border text-xs font-medium transition-all text-center flex flex-col items-center justify-center ${
                              isSelected
                                ? 'bg-indigo-600 border-indigo-600 text-white font-bold shadow-md shadow-indigo-600/20'
                                : isAvailable
                                  ? 'border-slate-200 bg-white hover:border-indigo-400 hover:bg-indigo-50/40 text-slate-700'
                                  : 'border-slate-200/50 bg-slate-100/70 text-slate-400 cursor-not-allowed line-through'
                            }`}
                          >
                            <span>{formatSlotDisplay(slot.timeSlot)}</span>
                            {!isAvailable && (
                              <span className="text-[9px] uppercase tracking-wider font-bold text-rose-500 no-underline">
                                {slot.reasonUnavailable?.includes('booked') ? 'Booked' : 'Past'}
                              </span>
                            )}
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>

                {/* Patient Concerns Section */}
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-800">Patient Concerns</label>
                    <span className="text-[10px] text-slate-400 font-medium">Notes & Symptoms</span>
                  </div>

                  <div className="relative rounded-2xl border border-indigo-200 bg-indigo-50/20 p-3 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-100 transition-all">
                    <textarea
                      rows={5}
                      value={patientConcerns}
                      onChange={(e) => setPatientConcerns(e.target.value)}
                      placeholder="Describe symptoms, duration, prior medication..."
                      className="w-full bg-transparent text-xs text-slate-700 placeholder-slate-400 focus:outline-hidden resize-none leading-relaxed"
                    />
                  </div>

                  {/* Suggestion Chips */}
                  <div className="space-y-1">
                    <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                      Quick Add Symptoms
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {SYMPTOM_SUGGESTIONS.slice(0, 4).map((symptom) => (
                        <button
                          key={symptom}
                          type="button"
                          onClick={() => appendSymptom(symptom)}
                          className="px-2 py-0.5 rounded-full border border-slate-200 bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 hover:border-indigo-200 text-[10px] text-slate-600 transition-colors"
                        >
                          + {symptom}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* MIDDLE COLUMN: Doctor List & Specialty Filters */}
            <div className="lg:col-span-6 space-y-5">
              <div className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs space-y-4">
                {/* Search & Filter Header */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                  <h2 className="text-base font-bold text-slate-900">Doctor List</h2>

                  <div className="flex items-center gap-2 flex-1 sm:max-w-sm">
                    <div className="relative flex-1">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                      <Input
                        placeholder="Search Doctor..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-9 pr-3 py-1.5 h-9 text-xs rounded-xl border-slate-200 focus-visible:ring-indigo-500"
                      />
                    </div>
                  </div>
                </div>

                {/* Specialty Pill Filters */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
                  <button
                    onClick={() => setSpecialtyFilter('')}
                    className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-all ${
                      specialtyFilter === ''
                        ? 'bg-indigo-600 text-white font-semibold'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                    }`}
                  >
                    All Specialists
                  </button>
                  {specializations.map((spec) => (
                    <button
                      key={spec}
                      onClick={() => setSpecialtyFilter(spec === specialtyFilter ? '' : spec)}
                      className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-all ${
                        specialtyFilter === spec
                          ? 'bg-indigo-600 text-white font-semibold'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                      }`}
                    >
                      {spec}
                    </button>
                  ))}
                </div>

                {/* Doctor Cards 2-Column Grid */}
                {isDoctorsLoading ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {Array.from({ length: 6 }).map((_, idx) => (
                      <Skeleton key={idx} className="h-44 rounded-2xl" />
                    ))}
                  </div>
                ) : (doctorsData?.doctors || []).length === 0 ? (
                  <div className="p-8 text-center border border-dashed rounded-2xl text-slate-400">
                    <Stethoscope className="size-8 mx-auto mb-2 text-slate-300" />
                    <p className="text-sm font-medium">No doctors found matching criteria.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {(doctorsData?.doctors || []).map((doctor) => {
                      const isSelected = selectedDoctorId === doctor.id
                      const avatarUrl = DOCTOR_AVATARS[doctor.name] || DEFAULT_AVATAR

                      return (
                        <div
                          key={doctor.id}
                          onClick={() => setSelectedDoctorId(doctor.id)}
                          className={`group rounded-2xl border p-4 transition-all cursor-pointer flex flex-col justify-between ${
                            isSelected
                              ? 'border-indigo-600 bg-indigo-50/20 ring-2 ring-indigo-500/20 shadow-md'
                              : 'border-slate-200 hover:border-slate-300 hover:shadow-xs bg-white'
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            <div className="relative size-14 shrink-0 rounded-2xl overflow-hidden bg-slate-100 border border-slate-200">
                              <img
                                src={avatarUrl}
                                alt={doctor.name}
                                className="size-full object-cover group-hover:scale-105 transition-transform duration-300"
                              />
                            </div>
                            <div className="flex-1 min-w-0">
                              <h3 className="text-sm font-bold text-slate-900 truncate">
                                {doctor.name}
                              </h3>
                              <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                                <Stethoscope className="size-3 text-indigo-500 shrink-0" />
                                <span className="truncate">{doctor.specialization}</span>
                              </p>
                              <div className="flex items-center gap-1 text-xs font-bold text-slate-800 mt-1">
                                <DollarSign className="size-3.5 text-emerald-600 -mr-0.5" />
                                <span>{doctor.consultationFee}</span>
                                <span className="text-[10px] text-slate-400 font-normal">/hour</span>
                              </div>
                            </div>
                          </div>

                          {/* Action Buttons */}
                          <div className="flex items-center gap-2 mt-4 pt-3 border-t border-slate-100">
                            <Button
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation()
                                setSelectedDoctorId(doctor.id)
                              }}
                              className={`flex-1 h-8 text-xs font-semibold rounded-xl ${
                                isSelected
                                  ? 'bg-indigo-600 text-white hover:bg-indigo-700'
                                  : 'bg-indigo-600 text-white hover:bg-indigo-700'
                              }`}
                            >
                              Book Now
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={(e) => {
                                e.stopPropagation()
                                setSelectedDoctorId(doctor.id)
                              }}
                              className="h-8 text-xs px-3 rounded-xl border-slate-200 hover:bg-slate-50"
                            >
                              Detail
                            </Button>
                            <button
                              type="button"
                              aria-label="Message Doctor"
                              className="size-8 rounded-xl border border-slate-200 hover:bg-slate-50 flex items-center justify-center text-slate-500 hover:text-slate-800 transition-colors"
                            >
                              <MessageSquare className="size-3.5" />
                            </button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT COLUMN: Detail Doctor Preview */}
            <div className="lg:col-span-3 space-y-5">
              <div className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs space-y-4">
                <h2 className="text-base font-bold text-slate-900">Detail Doctor</h2>

                {selectedDoctor ? (
                  <div className="space-y-4">
                    {/* Big Doctor Photo */}
                    <div className="rounded-2xl overflow-hidden bg-slate-100 aspect-4/3 border border-slate-200 relative">
                      <img
                        src={DOCTOR_AVATARS[selectedDoctor.name] || DEFAULT_AVATAR}
                        alt={selectedDoctor.name}
                        className="size-full object-cover"
                      />
                      <Badge className="absolute bottom-2.5 right-2.5 bg-white/90 text-slate-800 backdrop-blur-xs text-[11px] font-bold border-none shadow-xs">
                        ${selectedDoctor.consultationFee}/hour
                      </Badge>
                    </div>

                    <div>
                      <h3 className="text-base font-bold text-slate-900">{selectedDoctor.name}</h3>
                      <div className="flex items-center gap-1.5 text-xs text-indigo-600 font-medium mt-0.5">
                        <Stethoscope className="size-3.5" />
                        <span>{selectedDoctor.specialization}</span>
                      </div>
                    </div>

                    {/* Experience Summary */}
                    <div className="space-y-1.5">
                      <div className="text-xs font-bold text-slate-800 flex items-center gap-1">
                        <span>🎓 Experience</span>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        {selectedDoctor.bio ||
                          `Over ${selectedDoctor.experience} years of distinguished clinical experience treating complex and outpatient conditions.`}
                      </p>
                    </div>

                    {/* Speciality Checklist */}
                    <div className="space-y-1.5">
                      <div className="text-xs font-bold text-slate-800 flex items-center gap-1">
                        <span>🩺 Speciality</span>
                      </div>
                      <ul className="text-xs text-slate-600 space-y-1 list-disc list-inside">
                        <li>General {selectedDoctor.specialization}</li>
                        <li>Diagnostic Clinical Assessments</li>
                        <li>Preventive & Follow-up Protocols</li>
                      </ul>
                    </div>

                    {/* Reviews */}
                    <div className="rounded-2xl border border-slate-100 bg-slate-50 p-3 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-800">Reviews</span>
                        <div className="flex text-amber-400">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star key={i} className="size-3 fill-amber-400 text-amber-400" />
                          ))}
                        </div>
                      </div>
                      <p className="text-[11px] text-slate-600 italic leading-snug">
                        &quot;Dr. {selectedDoctor.name.split(' ').slice(-1)[0]} was thorough, caring,
                        and highly knowledgeable. Answered all my questions clearly!&quot;
                      </p>
                    </div>

                    {/* Confirm Booking CTA */}
                    <div className="space-y-2 pt-2 border-t border-slate-100">
                      <div className="text-xs text-slate-500 flex justify-between items-center">
                        <span>Selected Slot:</span>
                        <span className="font-semibold text-slate-800">
                          {selectedSlot ? formatSlotDisplay(selectedSlot) : 'None chosen'}
                        </span>
                      </div>
                      <Button
                        onClick={handleBookNow}
                        disabled={
                          !selectedSlot ||
                          createAppointmentMutation.isPending ||
                          !slotsData?.isDoctorWorkingDay
                        }
                        className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 rounded-xl shadow-md shadow-indigo-600/20"
                      >
                        {createAppointmentMutation.isPending ? (
                          <>
                            <RefreshCw className="size-4 animate-spin mr-1.5" />
                            Confirming Booking...
                          </>
                        ) : (
                          'Confirm & Book Appointment'
                        )}
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="p-6 text-center text-xs text-slate-400">
                    Select a doctor to view details
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ================= VIEW 2: MY APPOINTMENTS (MANAGE, RESCHEDULE, CANCEL) ================= */}
        {activeTab === 'my-appointments' && (
          <div className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-lg font-bold text-slate-900">My Appointments</h2>
                <p className="text-xs text-slate-500">
                  Manage active consultations, reschedule date & slots in real time, or cancel
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void refetchMyAppointments()}
                className="text-xs rounded-xl"
              >
                <RefreshCw className="size-3.5 mr-1.5" />
                Refresh History
              </Button>
            </div>

            {isAppointmentsLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-28 rounded-2xl" />
                ))}
              </div>
            ) : myAppointments.length === 0 ? (
              <div className="text-center py-12 border border-dashed rounded-3xl p-6">
                <CalendarIcon className="size-10 text-slate-300 mx-auto mb-2" />
                <h3 className="text-sm font-bold text-slate-700">No appointments scheduled</h3>
                <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1 mb-4">
                  You have not scheduled any appointments yet. Choose a doctor and preferred time
                  slot to book now.
                </p>
                <Button
                  onClick={() => setActiveTab('booking')}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold"
                >
                  Schedule Your First Appointment
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {myAppointments.map((apt) => {
                  const doctorObj = apt.doctor
                  const doctorName =
                    doctorObj?.user?.name || doctorObj?.name || 'Assigned Specialist'
                  const specialization = doctorObj?.specialization || 'Clinical Care'
                  const avatarUrl = DOCTOR_AVATARS[doctorName] || DEFAULT_AVATAR

                  const isTerminal =
                    apt.status === 'Cancelled' ||
                    apt.status === 'Completed' ||
                    apt.status === 'Rejected'

                  const getStatusClass = (st: string) => {
                    switch (st) {
                      case 'Confirmed':
                        return 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      case 'Pending':
                        return 'border-amber-200 bg-amber-50 text-amber-800'
                      case 'Completed':
                        return 'border-blue-200 bg-blue-50 text-blue-800'
                      case 'Cancelled':
                      default:
                        return 'border-slate-200 bg-slate-100 text-slate-600'
                    }
                  }

                  return (
                    <div
                      key={apt._id}
                      className="rounded-2xl border border-slate-200/90 bg-white p-4 hover:shadow-xs transition-all flex flex-col justify-between space-y-4"
                    >
                      <div className="flex items-start gap-3">
                        <img
                          src={avatarUrl}
                          alt={doctorName}
                          className="size-12 rounded-xl object-cover border border-slate-200"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <h4 className="text-sm font-bold text-slate-900 truncate">
                              {doctorName}
                            </h4>
                            <Badge
                              variant="outline"
                              className={`text-[10px] font-bold ${getStatusClass(apt.status)}`}
                            >
                              {apt.status}
                            </Badge>
                          </div>
                          <p className="text-xs text-indigo-600 font-medium">{specialization}</p>
                          <div className="flex items-center gap-4 text-xs text-slate-600 font-medium mt-1">
                            <span className="flex items-center gap-1">
                              <CalendarIcon className="size-3.5 text-slate-400" />
                              {apt.date}
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="size-3.5 text-slate-400" />
                              {formatSlotDisplay(apt.timeSlot)}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Reason / Notes */}
                      {apt.reason && (
                        <div className="rounded-xl bg-slate-50 p-2.5 text-xs text-slate-600">
                          <span className="font-semibold text-slate-800">Reason: </span>
                          <span className="line-clamp-2">{apt.reason}</span>
                          {apt.notes && (
                            <div className="text-[11px] text-slate-400 mt-1 italic">
                              {apt.notes}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Action Buttons for Reschedule & Cancel */}
                      <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                        {!isTerminal ? (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleOpenReschedule(apt)}
                              className="h-8 text-xs font-semibold rounded-xl border-indigo-200 text-indigo-700 hover:bg-indigo-50"
                            >
                              <RefreshCw className="size-3.5 mr-1 text-indigo-600" />
                              Reschedule
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleOpenCancel(apt)}
                              className="h-8 text-xs font-semibold rounded-xl border-rose-200 text-rose-700 hover:bg-rose-50"
                            >
                              <XCircle className="size-3.5 mr-1 text-rose-600" />
                              Cancel
                            </Button>
                          </>
                        ) : (
                          <span className="text-xs text-slate-400 font-medium">
                            No further actions ({apt.status})
                          </span>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Reschedule Modal */}
      <RescheduleAppointmentDialog
        open={isRescheduleOpen}
        onOpenChange={setIsRescheduleOpen}
        appointment={rescheduleAppointmentData}
        onSuccess={() => {
          void refetchMyAppointments()
          void refetchSlots()
        }}
      />

      {/* Cancel Modal */}
      <CancelAppointmentDialog
        open={isCancelOpen}
        onOpenChange={setIsCancelOpen}
        appointment={cancelAppointmentData}
        onSuccess={() => {
          void refetchMyAppointments()
          void refetchSlots()
        }}
      />
    </div>
  )
}
export default AppointmentPage
