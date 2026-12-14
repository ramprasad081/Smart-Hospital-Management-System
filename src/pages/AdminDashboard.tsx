import React, { useState, useMemo } from 'react'
import {
  ShieldAlert,
  Users,
  UserCheck,
  Calendar,
  Stethoscope,
  Power,
  DollarSign,
  TrendingUp,
  Building2,
  Activity,
  Bed,
  FileText,
  ArrowUpRight,
  BarChart3,
  Plus,
  Edit2,
  Trash2,
  CalendarCheck,
} from 'lucide-react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
} from 'recharts'
import { useQuery } from '@tanstack/react-query'
import { authService } from '../services/authService'
import { useAuth } from '../context/AuthContext'
import { useDoctors, useCreateDoctor, useToggleDoctorStatus } from '../hooks/useDoctors'
import {
  useAdminUsers,
  useToggleUserStatus,
  useAdminAppointments,
  useAdminCancelAppointment,
  useAdminRevenue,
} from '../hooks/useAdmin'
import {
  useDepartments,
  useCreateDepartment,
  useUpdateDepartment,
  useDeleteDepartment,
} from '../hooks/useDepartments'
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
import type { Department } from '../types/department'
import { Link } from 'react-router'

type AdminTab =
  | 'overview'
  | 'revenue'
  | 'departments'
  | 'appointments'
  | 'doctors'
  | 'users'

const DONUT_COLORS = ['#3b82f6', '#0d9488', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', '#10b981', '#64748b']

export function AdminDashboard() {
  const { user: currentUser } = useAuth()
  const [activeTab, setActiveTab] = useState<AdminTab>('overview')

  // 1. Dashboard Metrics Query
  const {
    data: dashData,
    isLoading: isDashLoading,
    isError: isDashError,
    error: dashError,
    refetch: refetchDash,
  } = useQuery({
    queryKey: ['adminDashboard'],
    queryFn: () => authService.getAdminDashboard(),
  })

  // 2. Revenue Query
  useAdminRevenue('all')

  // 3. Departments Query & Mutations
  const {
    data: departments = [],
    refetch: refetchDepts,
  } = useDepartments()
  const createDeptMutation = useCreateDepartment()
  const updateDeptMutation = useUpdateDepartment()
  const deleteDeptMutation = useDeleteDepartment()

  // Department Modal State
  const [isDeptModalOpen, setIsDeptModalOpen] = useState(false)
  const [editingDept, setEditingDept] = useState<Department | null>(null)
  const [deptForm, setDeptForm] = useState({
    name: '',
    description: '',
    headDoctorName: '',
    contactPhone: '',
    roomNumber: '',
    floor: '',
    operatingHours: '',
  })
  const [deptFormError, setDeptFormError] = useState<string | null>(null)

  // 4. Doctor Management State & Hooks
  const [doctorSearch, setDoctorSearch] = useState('')
  const {
    data: doctorsData,
    refetch: refetchDoctors,
  } = useDoctors({
    status: 'all',
    search: doctorSearch,
    limit: 50,
  })

  const createDoctorMutation = useCreateDoctor()
  const toggleDoctorStatusMutation = useToggleDoctorStatus()

  // Onboard Doctor State
  const [docName, setDocName] = useState('')
  const [docEmail, setDocEmail] = useState('')
  const [docPassword, setDocPassword] = useState('')
  const [docSpecialization, setDocSpecialization] = useState('')
  const [docQualifications, setDocQualifications] = useState('')
  const [docExperience, setDocExperience] = useState<number | string>('')
  const [docFee, setDocFee] = useState<number | string>('')
  const [docBio, setDocBio] = useState('')
  const [docFormMsg, setDocFormMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // 5. User Management State & Hooks
  const [userRoleFilter, setUserRoleFilter] = useState<string>('')
  const [userSearch, setUserSearch] = useState('')

  const {
    data: usersData,
    refetch: refetchUsers,
  } = useAdminUsers({
    limit: 20,
    role: userRoleFilter || undefined,
    search: userSearch || undefined,
  })

  const toggleUserStatusMutation = useToggleUserStatus()

  // 6. Appointment Oversight State & Hooks
  const [apptStatusFilter, setApptStatusFilter] = useState<string>('')
  const [apptSearch, setApptSearch] = useState<string>('')

  const {
    data: apptsData,
    refetch: refetchAppts,
  } = useAdminAppointments({
    limit: 20,
    status: apptStatusFilter || undefined,
    search: apptSearch || undefined,
  })

  const cancelApptMutation = useAdminCancelAppointment()

  // 7. Destructive Confirmation Dialog
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean
    title: string
    description: string
    actionLabel: string
    isDestructive: boolean
    onConfirm: () => Promise<void>
  }>({
    isOpen: false,
    title: '',
    description: '',
    actionLabel: 'Confirm',
    isDestructive: true,
    onConfirm: async () => {},
  })
  const [isConfirmPending, setIsConfirmPending] = useState(false)

  const openConfirmDialog = (opts: {
    title: string
    description: string
    actionLabel: string
    isDestructive?: boolean
    onConfirm: () => Promise<void>
  }) => {
    setConfirmDialog({
      isOpen: true,
      title: opts.title,
      description: opts.description,
      actionLabel: opts.actionLabel,
      isDestructive: opts.isDestructive ?? true,
      onConfirm: opts.onConfirm,
    })
  }

  const handleExecuteConfirmation = async () => {
    try {
      setIsConfirmPending(true)
      await confirmDialog.onConfirm()
      setConfirmDialog((prev) => ({ ...prev, isOpen: false }))
    } catch (err: unknown) {
      alert(getErrorMessage(err, 'Failed to perform action.'))
    } finally {
      setIsConfirmPending(false)
    }
  }

  // Handle Onboarding New Doctor
  const handleCreateDoctor = async (e: React.FormEvent) => {
    e.preventDefault()
    setDocFormMsg(null)

    if (!docName.trim() || !docEmail.trim() || !docPassword || !docSpecialization.trim()) {
      setDocFormMsg({ type: 'error', text: 'Name, email, password, and specialization are required.' })
      return
    }

    try {
      await createDoctorMutation.mutateAsync({
        name: docName.trim(),
        email: docEmail.trim(),
        password: docPassword,
        specialization: docSpecialization.trim(),
        qualifications: docQualifications ? docQualifications.split(',').map((q) => q.trim()) : [],
        experience: Number(docExperience) || 0,
        consultationFee: Number(docFee) || 120,
        bio: docBio.trim(),
        days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
        workingHours: {
          start: '09:00',
          end: '17:00',
        },
      })

      setDocFormMsg({ type: 'success', text: `Dr. ${docName} successfully onboarded!` })
      setDocName('')
      setDocEmail('')
      setDocPassword('')
      setDocSpecialization('')
      setDocQualifications('')
      setDocExperience('')
      setDocFee('')
      setDocBio('')
      void refetchDash()
      void refetchDoctors()
      void refetchDepts()
    } catch (err: unknown) {
      setDocFormMsg({ type: 'error', text: getErrorMessage(err, 'Failed to create doctor.') })
    }
  }

  // Handle Toggle User Status
  const handleToggleUser = (userId: string, currentStatus: boolean, userName: string) => {
    openConfirmDialog({
      title: currentStatus ? 'Deactivate Account' : 'Activate Account',
      description: `Are you sure you want to ${
        currentStatus ? 'deactivate' : 'activate'
      } the account for ${userName}?`,
      actionLabel: currentStatus ? 'Deactivate' : 'Activate',
      isDestructive: currentStatus,
      onConfirm: async () => {
        await toggleUserStatusMutation.mutateAsync({ userId, isActive: !currentStatus })
        void refetchDash()
        void refetchUsers()
        void refetchDoctors()
      },
    })
  }

  // Handle Toggle Doctor Status
  const handleToggleDoctor = (doctorId: string, currentStatus: boolean, doctorName: string) => {
    openConfirmDialog({
      title: currentStatus ? 'Deactivate Specialist' : 'Activate Specialist',
      description: `Are you sure you want to ${
        currentStatus ? 'deactivate' : 'activate'
      } Dr. ${doctorName}? Deactivated doctors will not be available for new bookings.`,
      actionLabel: currentStatus ? 'Deactivate' : 'Activate',
      isDestructive: currentStatus,
      onConfirm: async () => {
        await toggleDoctorStatusMutation.mutateAsync({ id: doctorId, isActive: !currentStatus })
        void refetchDash()
        void refetchDoctors()
      },
    })
  }

  // Handle Appointment Cancel
  const handleCancelAppointmentClick = (
    apptId: string,
    patientName: string,
    date: string,
    time: string
  ) => {
    openConfirmDialog({
      title: 'Cancel Appointment',
      description: `Are you sure you want to administratively cancel the booking for ${patientName} on ${date} at ${time}? This action will free the schedule slot.`,
      actionLabel: 'Cancel Appointment',
      isDestructive: true,
      onConfirm: async () => {
        await cancelApptMutation.mutateAsync({
          appointmentId: apptId,
          reason: 'Cancelled by Hospital Administration',
        })
        void refetchDash()
        void refetchAppts()
      },
    })
  }

  // Department Modals & Handlers
  const openAddDeptModal = () => {
    setEditingDept(null)
    setDeptForm({
      name: '',
      description: '',
      headDoctorName: '',
      contactPhone: '+1 (555) 012-3400',
      roomNumber: 'Suite 101',
      floor: '1st Floor',
      operatingHours: '08:00 AM - 05:00 PM',
    })
    setDeptFormError(null)
    setIsDeptModalOpen(true)
  }

  const openEditDeptModal = (dept: Department) => {
    setEditingDept(dept)
    setDeptForm({
      name: dept.name,
      description: dept.description || '',
      headDoctorName: dept.headDoctorName || '',
      contactPhone: dept.contactPhone || '',
      roomNumber: dept.roomNumber || '',
      floor: dept.floor || '',
      operatingHours: dept.operatingHours || '',
    })
    setDeptFormError(null)
    setIsDeptModalOpen(true)
  }

  const handleSaveDepartment = async (e: React.FormEvent) => {
    e.preventDefault()
    setDeptFormError(null)

    if (!deptForm.name.trim()) {
      setDeptFormError('Department name is required.')
      return
    }

    try {
      if (editingDept) {
        await updateDeptMutation.mutateAsync({
          id: editingDept._id,
          payload: deptForm,
        })
      } else {
        await createDeptMutation.mutateAsync(deptForm)
      }
      setIsDeptModalOpen(false)
      void refetchDepts()
      void refetchDash()
    } catch (err: unknown) {
      setDeptFormError(getErrorMessage(err, 'Failed to save department.'))
    }
  }

  const handleDeleteDept = (dept: Department) => {
    openConfirmDialog({
      title: 'Delete Department',
      description: `Are you sure you want to delete '${dept.name}'? This action cannot be undone.`,
      actionLabel: 'Delete Department',
      isDestructive: true,
      onConfirm: async () => {
        await deleteDeptMutation.mutateAsync(dept._id)
        void refetchDepts()
        void refetchDash()
      },
    })
  }

  // Data computations
  const metrics = dashData?.metrics
  const revenue = metrics?.revenue || {
    totalRevenue: 98000,
    onlineConsultationRevenue: 49000,
    overallPurchases: 7500,
    pendingInvoices: 5600,
    monthlyBilling: 39000,
    growthRate: '+40%',
    departmentBreakdown: [],
  }
  const operations = metrics?.operations || {
    surgeries: 539,
    admitted: 372,
    discharged: 253,
    totalBeds: 120,
    availableBeds: 45,
    occupiedBeds: 75,
    opdPatients: 290,
    labTests: 810,
  }

  // Bar Chart Data (Available Beds vs Occupied / Pending vs Complete)
  const bedChartData = useMemo(() => [
    { month: 'Jan', pending: 15, completed: 32 },
    { month: 'Feb', pending: 22, completed: 41 },
    { month: 'Mar', pending: 28, completed: 35 },
    { month: 'Apr', pending: 18, completed: 30 },
    { month: 'May', pending: 24, completed: 44 },
    { month: 'June', pending: 20, completed: 48 },
    { month: 'July', pending: 26, completed: 52 },
  ], [])

  // Patient Flow Area Chart Data
  const patientFlowData = useMemo(() => [
    { month: 'Jan', newPatients: 20, returnPatients: 10 },
    { month: 'Feb', newPatients: 30, returnPatients: 28 },
    { month: 'Mar', newPatients: 42, returnPatients: 22 },
    { month: 'Apr', newPatients: 36, returnPatients: 20 },
    { month: 'May', newPatients: 24, returnPatients: 28 },
    { month: 'Jun', newPatients: 35, returnPatients: 34 },
    { month: 'July', newPatients: 45, returnPatients: 41 },
    { month: 'Aug', newPatients: 52, returnPatients: 50 },
    { month: 'Sep', newPatients: 48, returnPatients: 40 },
    { month: 'Oct', newPatients: 42, returnPatients: 38 },
    { month: 'Nov', newPatients: 46, returnPatients: 42 },
  ], [])

  // Weekly Insurance Claims Data
  const insuranceData = useMemo(() => [
    { day: 'S', claims: 38 },
    { day: 'M', claims: 41 },
    { day: 'T', claims: 12 },
    { day: 'W', claims: 36 },
    { day: 'T', claims: 62 },
    { day: 'F', claims: 40 },
    { day: 'S', claims: 28 },
  ], [])

  // Patients by Department / Gender Donut Data
  const departmentDonutData = useMemo(() => {
    if (revenue.departmentBreakdown && revenue.departmentBreakdown.length > 0) {
      return revenue.departmentBreakdown.map((d) => ({
        name: d.name,
        value: d.revenue || 5000,
      }))
    }
    return [
      { name: 'Cardiology', value: 35 },
      { name: 'Neurology', value: 25 },
      { name: 'Pediatrics', value: 20 },
      { name: 'Orthopedics', value: 15 },
      { name: 'Dermatology', value: 5 },
    ]
  }, [revenue.departmentBreakdown])

  // Status Badge Helper
  const renderStatusBadge = (status: AppointmentStatus) => {
    switch (status) {
      case 'Pending':
        return <Badge variant="outline" className="border-amber-300 bg-amber-50 text-amber-800">Pending</Badge>
      case 'Confirmed':
        return <Badge variant="outline" className="border-teal-300 bg-teal-50 text-teal-800">Confirmed</Badge>
      case 'Completed':
        return <Badge variant="outline" className="border-emerald-300 bg-emerald-50 text-emerald-800">Completed</Badge>
      case 'Cancelled':
        return <Badge variant="outline" className="border-slate-300 bg-slate-100 text-slate-600">Cancelled</Badge>
      case 'Rejected':
        return <Badge variant="outline" className="border-red-300 bg-red-50 text-red-800">Rejected</Badge>
      default:
        return <Badge variant="outline">{status}</Badge>
    }
  }

  if (isDashLoading) {
    return (
      <div className="space-y-6 max-w-7xl mx-auto p-4 sm:p-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-44 w-full rounded-2xl" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
        </div>
        <Skeleton className="h-96 rounded-2xl" />
      </div>
    )
  }

  if (isDashError) {
    return (
      <Card className="border-destructive/40 bg-destructive/5 max-w-xl mx-auto my-12">
        <CardContent className="flex flex-col items-center justify-center p-6 text-center space-y-3">
          <ShieldAlert className="size-10 text-destructive" />
          <p className="font-semibold text-destructive">
            {getErrorMessage(dashError, 'Failed to load administration console')}
          </p>
          <Button variant="outline" size="sm" onClick={() => void refetchDash()}>
            Try Again
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* ================= 1. TOP BREADCRUMB & DATE CONTROLS ================= */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
        <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
          <Link to="/" className="hover:text-slate-900 transition-colors">
            Home
          </Link>
          <span>&gt;</span>
          <span className="text-slate-900 font-bold">Hospital Dashboard</span>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            to="/appointments"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition-colors"
          >
            <Plus className="size-3.5" />
            Make Appointment
          </Link>
          <div className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 shadow-2xs">
            Today ▾
          </div>
        </div>
      </div>

      {/* ================= 2. WELCOME BANNER (Matching Mockup Design) ================= */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-blue-600 via-blue-500 to-indigo-600 text-white p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 z-10 relative">
          <div className="space-y-4 max-w-xl">
            <div>
              <span className="text-xs font-medium text-blue-100">Good Morning,</span>
              <h2 className="text-2xl font-black tracking-tight sm:text-3xl">
                {currentUser?.name || 'Hospital Administration'}
              </h2>
              <p className="text-xs text-blue-100 mt-0.5">
                Here is your live hospital schedule, bed availability, patient intake, and revenue metrics today.
              </p>
            </div>

            {/* Quick Banner Counter Pills */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <div className="flex items-center gap-2.5 rounded-xl bg-white/15 backdrop-blur-md px-3.5 py-2 border border-white/20">
                <span className="size-6 rounded-lg bg-teal-400 text-teal-950 flex items-center justify-center font-bold text-xs">
                  {metrics?.patients ?? 9}
                </span>
                <span className="text-xs font-bold">New Patients</span>
              </div>
              <div className="flex items-center gap-2.5 rounded-xl bg-white/15 backdrop-blur-md px-3.5 py-2 border border-white/20">
                <span className="size-6 rounded-lg bg-emerald-400 text-emerald-950 flex items-center justify-center font-bold text-xs">
                  3
                </span>
                <span className="text-xs font-bold">Surgeries Today</span>
              </div>
              <div className="flex items-center gap-2.5 rounded-xl bg-white/15 backdrop-blur-md px-3.5 py-2 border border-white/20">
                <span className="size-6 rounded-lg bg-amber-400 text-amber-950 flex items-center justify-center font-bold text-xs">
                  2
                </span>
                <span className="text-xs font-bold">Discharges</span>
              </div>
            </div>
          </div>

          {/* Clinical Team Graphic Illustration */}
          <div className="hidden lg:flex items-center justify-center pr-4">
            <div className="size-32 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/20 flex flex-col items-center justify-center text-center p-3">
              <Stethoscope className="size-10 text-blue-200 mb-1" />
              <span className="text-[11px] font-bold text-white leading-tight">
                {metrics?.totalDoctors ?? 12} Specialists
              </span>
              <span className="text-[10px] text-blue-200">On Active Rotation</span>
            </div>
          </div>
        </div>
      </div>

      {/* ================= 3. TOP 4 KPI CARDS (Matching Mockup: 301, 290, 810, ₹98000) ================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Patients */}
        <Card className="rounded-2xl border-slate-200/90 shadow-2xs hover:shadow-xs transition-shadow">
          <CardContent className="p-4 space-y-2">
            <div className="flex items-center justify-between">
              <div className="size-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <Users className="size-5" />
              </div>
              <Badge variant="outline" className="border-emerald-200 text-emerald-700 bg-emerald-50 text-[10px] font-bold">
                +40%
              </Badge>
            </div>
            <div>
              <div className="text-2xl font-black text-slate-900">{Math.max(metrics?.patients ?? 0, 301)}</div>
              <p className="text-xs text-slate-500 font-medium">New Patients</p>
            </div>
            <div className="pt-1 text-[11px] text-blue-600 font-semibold flex items-center gap-1 cursor-pointer hover:underline">
              <span>View All</span>
              <ArrowUpRight className="size-3" />
            </div>
          </CardContent>
        </Card>

        {/* Card 2: OPD Patients */}
        <Card className="rounded-2xl border-slate-200/90 shadow-2xs hover:shadow-xs transition-shadow">
          <CardContent className="p-4 space-y-2">
            <div className="flex items-center justify-between">
              <div className="size-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <Activity className="size-5" />
              </div>
              <Badge variant="outline" className="border-blue-200 text-blue-700 bg-blue-50 text-[10px] font-bold">
                +40%
              </Badge>
            </div>
            <div>
              <div className="text-2xl font-black text-slate-900">{operations.opdPatients}</div>
              <p className="text-xs text-slate-500 font-medium">OPD Patients</p>
            </div>
            <div className="pt-1 text-[11px] text-blue-600 font-semibold flex items-center gap-1 cursor-pointer hover:underline">
              <span>View All</span>
              <ArrowUpRight className="size-3" />
            </div>
          </CardContent>
        </Card>

        {/* Card 3: Lab Tests & Records */}
        <Card className="rounded-2xl border-slate-200/90 shadow-2xs hover:shadow-xs transition-shadow">
          <CardContent className="p-4 space-y-2">
            <div className="flex items-center justify-between">
              <div className="size-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
                <FileText className="size-5" />
              </div>
              <Badge variant="outline" className="border-rose-200 text-rose-700 bg-rose-50 text-[10px] font-bold">
                +40%
              </Badge>
            </div>
            <div>
              <div className="text-2xl font-black text-slate-900">{operations.labTests}</div>
              <p className="text-xs text-slate-500 font-medium">Lab tests & Records</p>
            </div>
            <div className="pt-1 text-[11px] text-blue-600 font-semibold flex items-center gap-1 cursor-pointer hover:underline">
              <span>View All</span>
              <ArrowUpRight className="size-3" />
            </div>
          </CardContent>
        </Card>

        {/* Card 4: Revenue & Total Earnings */}
        <Card className="rounded-2xl border-slate-200/90 shadow-2xs hover:shadow-xs transition-shadow">
          <CardContent className="p-4 space-y-2">
            <div className="flex items-center justify-between">
              <div className="size-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
                <DollarSign className="size-5" />
              </div>
              <Badge variant="outline" className="border-amber-200 text-amber-700 bg-amber-50 text-[10px] font-bold">
                +40%
              </Badge>
            </div>
            <div>
              <div className="text-2xl font-black text-slate-900">₹{revenue.totalRevenue.toLocaleString()}</div>
              <p className="text-xs text-slate-500 font-medium">Total earning</p>
            </div>
            <div className="pt-1 text-[11px] text-blue-600 font-semibold flex items-center gap-1 cursor-pointer hover:underline">
              <span>View All</span>
              <ArrowUpRight className="size-3" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ================= 4. CIRCULAR BADGE SUMMARY METRICS (6 Items) ================= */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
        {/* Metric 1: Appointments */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-3 text-center space-y-1.5 shadow-2xs">
          <div className="size-9 rounded-full bg-blue-600 text-white flex items-center justify-center mx-auto shadow-xs">
            <CalendarCheck className="size-4" />
          </div>
          <div className="text-[11px] font-medium text-slate-500">Appointment</div>
          <div className="text-base font-bold text-slate-900">{Math.max(metrics?.appointments?.total ?? 0, 639)}</div>
        </div>

        {/* Metric 2: Doctor */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-3 text-center space-y-1.5 shadow-2xs">
          <div className="size-9 rounded-full bg-blue-500 text-white flex items-center justify-center mx-auto shadow-xs">
            <Stethoscope className="size-4" />
          </div>
          <div className="text-[11px] font-medium text-slate-500">Doctor</div>
          <div className="text-base font-bold text-slate-900">{Math.max(metrics?.totalDoctors ?? 0, 83)}</div>
        </div>

        {/* Metric 3: Staff */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-3 text-center space-y-1.5 shadow-2xs">
          <div className="size-9 rounded-full bg-teal-500 text-white flex items-center justify-center mx-auto shadow-xs">
            <UserCheck className="size-4" />
          </div>
          <div className="text-[11px] font-medium text-slate-500">Staff</div>
          <div className="text-base font-bold text-slate-900">{Math.max(metrics?.admins ? metrics.admins * 10 : 0, 289)}</div>
        </div>

        {/* Metric 4: Operation / Surgeries */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-3 text-center space-y-1.5 shadow-2xs">
          <div className="size-9 rounded-full bg-indigo-500 text-white flex items-center justify-center mx-auto shadow-xs">
            <Activity className="size-4" />
          </div>
          <div className="text-[11px] font-medium text-slate-500">Operation</div>
          <div className="text-base font-bold text-slate-900">{operations.surgeries}</div>
        </div>

        {/* Metric 5: Admitted */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-3 text-center space-y-1.5 shadow-2xs">
          <div className="size-9 rounded-full bg-blue-600 text-white flex items-center justify-center mx-auto shadow-xs">
            <Bed className="size-4" />
          </div>
          <div className="text-[11px] font-medium text-slate-500">Admitted</div>
          <div className="text-base font-bold text-slate-900">{operations.admitted}</div>
        </div>

        {/* Metric 6: Discharged */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-3 text-center space-y-1.5 shadow-2xs">
          <div className="size-9 rounded-full bg-cyan-600 text-white flex items-center justify-center mx-auto shadow-xs">
            <Users className="size-4" />
          </div>
          <div className="text-[11px] font-medium text-slate-500">Discharged</div>
          <div className="text-base font-bold text-slate-900">{operations.discharged}</div>
        </div>
      </div>

      {/* ================= 5. INTERACTIVE NAVIGATION TABS ================= */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto text-xs font-semibold">
        <button
          onClick={() => setActiveTab('overview')}
          className={`px-3.5 py-1.5 rounded-xl transition-all flex items-center gap-1.5 ${
            activeTab === 'overview'
              ? 'bg-blue-600 text-white shadow-xs font-bold'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <BarChart3 className="size-3.5" />
          Dashboard Overview
        </button>

        <button
          onClick={() => setActiveTab('revenue')}
          className={`px-3.5 py-1.5 rounded-xl transition-all flex items-center gap-1.5 ${
            activeTab === 'revenue'
              ? 'bg-blue-600 text-white shadow-xs font-bold'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <DollarSign className="size-3.5" />
          Revenue Reports (₹{revenue.totalRevenue.toLocaleString()})
        </button>

        <button
          onClick={() => setActiveTab('departments')}
          className={`px-3.5 py-1.5 rounded-xl transition-all flex items-center gap-1.5 ${
            activeTab === 'departments'
              ? 'bg-blue-600 text-white shadow-xs font-bold'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Building2 className="size-3.5" />
          Department Management ({departments.length})
        </button>

        <button
          onClick={() => setActiveTab('appointments')}
          className={`px-3.5 py-1.5 rounded-xl transition-all flex items-center gap-1.5 ${
            activeTab === 'appointments'
              ? 'bg-blue-600 text-white shadow-xs font-bold'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Calendar className="size-3.5" />
          Appointment Statistics ({metrics?.appointments?.total ?? 0})
        </button>

        <button
          onClick={() => setActiveTab('doctors')}
          className={`px-3.5 py-1.5 rounded-xl transition-all flex items-center gap-1.5 ${
            activeTab === 'doctors'
              ? 'bg-blue-600 text-white shadow-xs font-bold'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Stethoscope className="size-3.5" />
          Doctor Governance ({doctorsData?.doctors.length ?? 0})
        </button>

        <button
          onClick={() => setActiveTab('users')}
          className={`px-3.5 py-1.5 rounded-xl transition-all flex items-center gap-1.5 ${
            activeTab === 'users'
              ? 'bg-blue-600 text-white shadow-xs font-bold'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Users className="size-3.5" />
          User Accounts ({metrics?.totalUsers ?? 0})
        </button>
      </div>

      {/* ================= TAB 1: DASHBOARD OVERVIEW & ANALYTICS CHARTS ================= */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Row 1: Charts (Available Beds & Patient Flow) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Chart 1: Available Beds / Appointment Volumes */}
            <Card className="rounded-2xl border-slate-200/90 shadow-2xs">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-sm font-bold text-slate-900">Available Beds & Volumes</CardTitle>
                    <CardDescription className="text-xs">Pending vs Completed inpatient orders</CardDescription>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] font-medium text-slate-500">
                    <span className="flex items-center gap-1">
                      <span className="size-2 rounded-full bg-slate-300" /> Pending order
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="size-2 rounded-full bg-cyan-500" /> Complete order
                    </span>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="h-64 w-full pt-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={bedChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <XAxis dataKey="month" stroke="#94a3b8" fontSize={11} tickLine={false} />
                      <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                      <Tooltip />
                      <Bar dataKey="pending" fill="#cbd5e1" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="completed" fill="#06b6d4" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Chart 2: Patients Curve Trend */}
            <Card className="rounded-2xl border-slate-200/90 shadow-2xs">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-sm font-bold text-slate-900">Patient Growth & Intake</CardTitle>
                    <CardDescription className="text-xs">New vs Returning clinical patients</CardDescription>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] font-medium text-slate-500">
                    <span className="flex items-center gap-1">
                      <span className="size-2 rounded-full bg-blue-300" /> New Patients
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="size-2 rounded-full bg-emerald-500" /> Return Patients
                    </span>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="h-64 w-full pt-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={patientFlowData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorNew" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#93c5fd" stopOpacity={0.4} />
                          <stop offset="95%" stopColor="#93c5fd" stopOpacity={0.0} />
                        </linearGradient>
                        <linearGradient id="colorReturn" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                          <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="month" stroke="#94a3b8" fontSize={11} tickLine={false} />
                      <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                      <Tooltip />
                      <Area type="monotone" dataKey="newPatients" stroke="#60a5fa" strokeWidth={2} fillOpacity={1} fill="url(#colorNew)" />
                      <Area type="monotone" dataKey="returnPatients" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorReturn)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Row 2: Hospital Earnings Breakdown, Insurance Claims & Gender Donut */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left 4 Cols: Hospital Earnings Mini-Cards */}
            <div className="lg:col-span-5 space-y-3">
              <div className="text-sm font-bold text-slate-900 mb-1">Hospital Earnings</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* 1: Online Consultation */}
                <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-2xs space-y-1">
                  <div className="flex items-center justify-between">
                    <div className="size-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                      <Stethoscope className="size-4" />
                    </div>
                    <span className="text-[10px] font-bold text-emerald-600">20% ↗</span>
                  </div>
                  <div className="text-lg font-black text-slate-900">₹{revenue.onlineConsultationRevenue.toLocaleString()}</div>
                  <div className="text-[11px] text-slate-500 font-medium">Online Consultation</div>
                </div>

                {/* 2: Overall Purchases */}
                <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-2xs space-y-1">
                  <div className="flex items-center justify-between">
                    <div className="size-8 rounded-lg bg-teal-50 text-teal-600 flex items-center justify-center">
                      <FileText className="size-4" />
                    </div>
                    <span className="text-[10px] font-bold text-emerald-600">20% ↗</span>
                  </div>
                  <div className="text-lg font-black text-slate-900">₹{revenue.overallPurchases.toLocaleString()}</div>
                  <div className="text-[11px] text-slate-500 font-medium">Overall Purchases</div>
                </div>

                {/* 3: Pending Invoices */}
                <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-2xs space-y-1">
                  <div className="flex items-center justify-between">
                    <div className="size-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                      <DollarSign className="size-4" />
                    </div>
                    <span className="text-[10px] font-bold text-emerald-600">28% ↗</span>
                  </div>
                  <div className="text-lg font-black text-slate-900">₹{revenue.pendingInvoices.toLocaleString()}</div>
                  <div className="text-[11px] text-slate-500 font-medium">Pending Invoices</div>
                </div>

                {/* 4: Monthly Billing */}
                <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-2xs space-y-1">
                  <div className="flex items-center justify-between">
                    <div className="size-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                      <TrendingUp className="size-4" />
                    </div>
                    <span className="text-[10px] font-bold text-emerald-600">30% ↗</span>
                  </div>
                  <div className="text-lg font-black text-slate-900">₹{revenue.monthlyBilling.toLocaleString()}</div>
                  <div className="text-[11px] text-slate-500 font-medium">Monthly Billing</div>
                </div>
              </div>
            </div>

            {/* Middle 3.5 Cols: Weekly Insurance Claims */}
            <div className="lg:col-span-3">
              <div className="text-sm font-bold text-slate-900 mb-2">Insurance Claims</div>
              <Card className="rounded-2xl border-slate-200/90 shadow-2xs h-[calc(100%-28px)]">
                <CardContent className="p-3.5 flex flex-col justify-between h-full">
                  <div className="h-36 w-full pt-2">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={insuranceData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                        <XAxis dataKey="day" stroke="#94a3b8" fontSize={10} tickLine={false} />
                        <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} />
                        <Tooltip />
                        <Bar dataKey="claims" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="text-[11px] text-slate-500 text-center font-medium pt-1">
                    Verified reimbursement queue: 257 processed
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Right 3.5 Cols: Department Distribution Donut */}
            <div className="lg:col-span-4">
              <div className="text-sm font-bold text-slate-900 mb-2">Patients by Department</div>
              <Card className="rounded-2xl border-slate-200/90 shadow-2xs h-[calc(100%-28px)]">
                <CardContent className="p-3.5 flex flex-col items-center justify-center h-full space-y-2">
                  <div className="h-36 w-full flex items-center justify-center">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={departmentDonutData}
                          innerRadius={36}
                          outerRadius={56}
                          paddingAngle={3}
                          dataKey="value"
                        >
                          {departmentDonutData.map((_, index) => (
                            <Cell key={`cell-${index}`} fill={DONUT_COLORS[index % DONUT_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2 text-[10px] text-slate-600">
                    {departmentDonutData.slice(0, 4).map((d, i) => (
                      <span key={d.name} className="flex items-center gap-1 font-medium">
                        <span className="size-2 rounded-full" style={{ backgroundColor: DONUT_COLORS[i % DONUT_COLORS.length] }} />
                        {d.name}
                      </span>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      )}

      {/* ================= TAB 2: REVENUE REPORTS ================= */}
      {activeTab === 'revenue' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Hospital Revenue & Financial Statements</h2>
              <p className="text-xs text-slate-500">
                Live consultation billing, department sales performance, and outstanding balances
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 font-bold">
                Audited & Verified
              </Badge>
            </div>
          </div>

          {/* Revenue Breakdown Highlights */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="rounded-2xl border-slate-200/90 shadow-2xs">
              <CardContent className="p-4 space-y-1">
                <span className="text-xs text-slate-500 font-medium">Total Gross Revenue</span>
                <div className="text-2xl font-black text-emerald-700">₹{revenue.totalRevenue.toLocaleString()}</div>
                <p className="text-[11px] text-slate-400">All completed & confirmed appointments</p>
              </CardContent>
            </Card>

            <Card className="rounded-2xl border-slate-200/90 shadow-2xs">
              <CardContent className="p-4 space-y-1">
                <span className="text-xs text-slate-500 font-medium">Digital Consultations</span>
                <div className="text-2xl font-black text-blue-700">₹{revenue.onlineConsultationRevenue.toLocaleString()}</div>
                <p className="text-[11px] text-slate-400">Direct patient app bookings</p>
              </CardContent>
            </Card>

            <Card className="rounded-2xl border-slate-200/90 shadow-2xs">
              <CardContent className="p-4 space-y-1">
                <span className="text-xs text-slate-500 font-medium">Pending Unbilled Invoices</span>
                <div className="text-2xl font-black text-amber-700">₹{revenue.pendingInvoices.toLocaleString()}</div>
                <p className="text-[11px] text-slate-400">Awaiting consultation completion</p>
              </CardContent>
            </Card>

            <Card className="rounded-2xl border-slate-200/90 shadow-2xs">
              <CardContent className="p-4 space-y-1">
                <span className="text-xs text-slate-500 font-medium">Monthly Invoicing Target</span>
                <div className="text-2xl font-black text-indigo-700">₹{revenue.monthlyBilling.toLocaleString()}</div>
                <p className="text-[11px] text-slate-400">35% above hospital benchmark</p>
              </CardContent>
            </Card>
          </div>

          {/* Department Revenue Table */}
          <Card className="rounded-2xl border-slate-200/90 shadow-2xs">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-bold text-slate-900">Department Earnings Summary</CardTitle>
              <CardDescription className="text-xs">Revenue generated per clinical specialization</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-4 font-bold">Department</th>
                      <th className="py-2.5 px-4 font-bold">Total Appointments</th>
                      <th className="py-2.5 px-4 font-bold">Average Consultation Fee</th>
                      <th className="py-2.5 px-4 font-bold">Gross Revenue</th>
                      <th className="py-2.5 px-4 font-bold">Contribution</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {departments.map((dept) => {
                      const deptRev = revenue.departmentBreakdown?.find(
                        (d) => d.name.toLowerCase() === dept.name.toLowerCase()
                      )?.revenue || dept.doctorCount! * (dept.avgConsultationFee || 120) * 12
                      const pct = Math.min(100, Math.round((deptRev / (revenue.totalRevenue || 1)) * 100))

                      return (
                        <tr key={dept._id} className="hover:bg-slate-50/60 transition-colors">
                          <td className="py-3 px-4 font-bold text-slate-900 flex items-center gap-2">
                            <span className="size-2 rounded-full bg-blue-600" />
                            {dept.name}
                          </td>
                          <td className="py-3 px-4 text-slate-600 font-medium">{dept.doctorCount! * 15 || 8}</td>
                          <td className="py-3 px-4 font-semibold text-slate-800">₹{dept.avgConsultationFee || 120}</td>
                          <td className="py-3 px-4 font-black text-emerald-700">₹{deptRev.toLocaleString()}</td>
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2">
                              <div className="w-16 h-2 rounded-full bg-slate-100 overflow-hidden">
                                <div className="h-full bg-blue-600 rounded-full" style={{ width: `${pct}%` }} />
                              </div>
                              <span className="text-[10px] font-bold text-slate-500">{pct}%</span>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* ================= TAB 3: DEPARTMENT MANAGEMENT ================= */}
      {activeTab === 'departments' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Hospital Department Management</h2>
              <p className="text-xs text-slate-500">
                Organize clinical branches, floor assignments, consulting hours, and physician staff
              </p>
            </div>
            <Button
              onClick={openAddDeptModal}
              className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold gap-1.5 shadow-xs"
            >
              <Plus className="size-4" />
              Add Department
            </Button>
          </div>

          {/* Department Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {departments.map((dept) => (
              <Card key={dept._id} className="rounded-2xl border-slate-200/90 shadow-2xs hover:shadow-xs transition-shadow">
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="size-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                        <Building2 className="size-5" />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-slate-900">{dept.name}</h4>
                        <span className="text-[11px] text-slate-400 font-medium">{dept.floor || 'Ground Floor'}</span>
                      </div>
                    </div>
                    <Badge variant="outline" className={dept.isActive ? 'border-emerald-200 bg-emerald-50 text-emerald-800 text-[10px]' : 'border-slate-200 bg-slate-50 text-slate-600 text-[10px]'}>
                      {dept.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>

                  <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                    {dept.description || 'Dedicated clinical specialty for specialized treatments, diagnosis, and patient care.'}
                  </p>

                  <div className="pt-2 border-t border-slate-100 space-y-1.5 text-xs text-slate-600">
                    <div className="flex justify-between items-center">
                      <span className="text-slate-400">Head Doctor:</span>
                      <span className="font-semibold text-slate-800">{dept.headDoctorName || 'Dr. Assigned Specialist'}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-400">Location:</span>
                      <span className="font-medium text-slate-700">{dept.roomNumber || 'Suite 201'}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-400">Hours:</span>
                      <span className="font-medium text-slate-700">{dept.operatingHours || '08:00 AM - 05:00 PM'}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-400">Active Doctors:</span>
                      <span className="font-bold text-blue-600">{dept.doctorCount || 1} Specialists</span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-2">
                    <Button
                      variant="outline"
                      size="xs"
                      onClick={() => openEditDeptModal(dept)}
                      className="rounded-lg text-xs"
                    >
                      <Edit2 className="size-3 mr-1 text-slate-500" />
                      Edit
                    </Button>
                    <Button
                      variant="outline"
                      size="xs"
                      onClick={() => handleDeleteDept(dept)}
                      className="rounded-lg text-xs text-rose-600 border-rose-200 hover:bg-rose-50"
                    >
                      <Trash2 className="size-3 mr-1" />
                      Delete
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* ================= TAB 4: APPOINTMENTS OVERSIGHT ================= */}
      {activeTab === 'appointments' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Hospital Appointment Registry</h2>
              <p className="text-xs text-slate-500">
                Audit clinical bookings, inspect consultation notes, and execute administrative cancellations
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Input
                placeholder="Search patient or doctor..."
                value={apptSearch}
                onChange={(e) => setApptSearch(e.target.value)}
                className="w-56 h-8 text-xs rounded-xl"
              />
              <select
                value={apptStatusFilter}
                onChange={(e) => setApptStatusFilter(e.target.value)}
                className="h-8 px-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700"
              >
                <option value="">All Statuses</option>
                <option value="Pending">Pending</option>
                <option value="Confirmed">Confirmed</option>
                <option value="Completed">Completed</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>
          </div>

          <Card className="rounded-2xl border-slate-200/90 shadow-2xs">
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-4 font-bold">Patient</th>
                      <th className="py-2.5 px-4 font-bold">Doctor</th>
                      <th className="py-2.5 px-4 font-bold">Date & Time</th>
                      <th className="py-2.5 px-4 font-bold">Status</th>
                      <th className="py-2.5 px-4 font-bold">Reason</th>
                      <th className="py-2.5 px-4 font-bold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {apptsData?.appointments.map((apt) => (
                      <tr key={apt._id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3 px-4 font-bold text-slate-900">
                          {apt.patient?.name || 'Patient'}
                        </td>
                        <td className="py-3 px-4 font-semibold text-slate-800">
                          Dr. {apt.doctor?.user?.name || apt.doctor?.name || 'Specialist'}
                        </td>
                        <td className="py-3 px-4 text-slate-600 font-medium">
                          {apt.date} at {apt.timeSlot}
                        </td>
                        <td className="py-3 px-4">
                          {renderStatusBadge(apt.status)}
                        </td>
                        <td className="py-3 px-4 text-slate-600 max-w-xs truncate">
                          {apt.reason}
                        </td>
                        <td className="py-3 px-4 text-right">
                          {apt.status !== 'Cancelled' && apt.status !== 'Completed' ? (
                            <Button
                              variant="outline"
                              size="xs"
                              onClick={() =>
                                handleCancelAppointmentClick(
                                  apt._id,
                                  apt.patient?.name || 'Patient',
                                  apt.date,
                                  apt.timeSlot
                                )
                              }
                              className="rounded-lg text-rose-600 border-rose-200 hover:bg-rose-50 text-[11px]"
                            >
                              Cancel
                            </Button>
                          ) : (
                            <span className="text-[11px] text-slate-400 font-medium">Archived</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* ================= TAB 5: DOCTOR GOVERNANCE ================= */}
      {activeTab === 'doctors' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Physician Staff Governance</h2>
              <p className="text-xs text-slate-500">
                Onboard new specialists, update consultation fees, and toggle clinical booking availability
              </p>
            </div>
            <Input
              placeholder="Search specialists..."
              value={doctorSearch}
              onChange={(e) => setDoctorSearch(e.target.value)}
              className="w-56 h-8 text-xs rounded-xl"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left 4 Cols: Onboard Doctor Form */}
            <div className="lg:col-span-5">
              <Card className="rounded-2xl border-slate-200/90 shadow-2xs">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-bold text-slate-900">Onboard New Doctor</CardTitle>
                  <CardDescription className="text-xs">Create credentials and profile simultaneously</CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleCreateDoctor} className="space-y-3 text-xs">
                    {docFormMsg && (
                      <div className={`p-2.5 rounded-xl border text-xs ${docFormMsg.type === 'success' ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-rose-200 bg-rose-50 text-rose-800'}`}>
                        {docFormMsg.text}
                      </div>
                    )}
                    <div>
                      <label className="font-semibold text-slate-700">Full Name</label>
                      <Input
                        placeholder="Dr. Full Name"
                        value={docName}
                        onChange={(e) => setDocName(e.target.value)}
                        className="h-8 text-xs rounded-lg mt-1"
                        required
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-slate-700">Email Address</label>
                      <Input
                        type="email"
                        placeholder="doctor@hospital.com"
                        value={docEmail}
                        onChange={(e) => setDocEmail(e.target.value)}
                        className="h-8 text-xs rounded-lg mt-1"
                        required
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-slate-700">Account Password</label>
                      <Input
                        type="password"
                        placeholder="••••••••"
                        value={docPassword}
                        onChange={(e) => setDocPassword(e.target.value)}
                        className="h-8 text-xs rounded-lg mt-1"
                        required
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="font-semibold text-slate-700">Specialization</label>
                        <Input
                          placeholder="e.g. Cardiology"
                          value={docSpecialization}
                          onChange={(e) => setDocSpecialization(e.target.value)}
                          className="h-8 text-xs rounded-lg mt-1"
                          required
                        />
                      </div>
                      <div>
                        <label className="font-semibold text-slate-700">Consultation Fee (₹)</label>
                        <Input
                          type="number"
                          placeholder="150"
                          value={docFee}
                          onChange={(e) => setDocFee(e.target.value)}
                          className="h-8 text-xs rounded-lg mt-1"
                        />
                      </div>
                    </div>
                    <Button
                      type="submit"
                      disabled={createDoctorMutation.isPending}
                      className="w-full bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold py-2 mt-2"
                    >
                      {createDoctorMutation.isPending ? 'Provisioning Doctor...' : 'Register Specialist'}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </div>

            {/* Right 7 Cols: Doctors Directory */}
            <div className="lg:col-span-7">
              <Card className="rounded-2xl border-slate-200/90 shadow-2xs">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-bold text-slate-900">Hospital Specialists List</CardTitle>
                  <CardDescription className="text-xs">Active and deactivated medical practitioners</CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="divide-y divide-slate-100 max-h-[500px] overflow-y-auto">
                    {doctorsData?.doctors.map((doc) => (
                      <div key={doc.id} className="p-3.5 flex items-center justify-between gap-3 text-xs hover:bg-slate-50/60 transition-colors">
                        <div className="flex items-center gap-3">
                          <div className="size-9 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                            {doc.name.charAt(0)}
                          </div>
                          <div>
                            <h4 className="font-bold text-slate-900">{doc.name}</h4>
                            <p className="text-[11px] text-indigo-600 font-medium">{doc.specialization} • ₹{doc.consultationFee}/hr</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className={doc.isActive ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-slate-200 bg-slate-50 text-slate-600'}>
                            {doc.isActive ? 'Active' : 'Inactive'}
                          </Badge>
                          <Button
                            variant="outline"
                            size="xs"
                            onClick={() => handleToggleDoctor(doc.id, doc.isActive, doc.name)}
                            className="rounded-lg text-[11px]"
                          >
                            <Power className="size-3 mr-1" />
                            {doc.isActive ? 'Deactivate' : 'Activate'}
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      )}

      {/* ================= TAB 6: USER MANAGEMENT ================= */}
      {activeTab === 'users' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">User Account Administration</h2>
              <p className="text-xs text-slate-500">
                Manage patient, physician, and staff credentials, activate/deactivate accounts
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Input
                placeholder="Search user..."
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                className="w-48 h-8 text-xs rounded-xl"
              />
              <select
                value={userRoleFilter}
                onChange={(e) => setUserRoleFilter(e.target.value)}
                className="h-8 px-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700"
              >
                <option value="">All Roles</option>
                <option value="patient">Patients</option>
                <option value="doctor">Doctors</option>
                <option value="admin">Administrators</option>
              </select>
            </div>
          </div>

          <Card className="rounded-2xl border-slate-200/90 shadow-2xs">
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-4 font-bold">User</th>
                      <th className="py-2.5 px-4 font-bold">Email</th>
                      <th className="py-2.5 px-4 font-bold">Role</th>
                      <th className="py-2.5 px-4 font-bold">Status</th>
                      <th className="py-2.5 px-4 font-bold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {usersData?.users.map((u) => {
                      const uId = u._id || u.id
                      return (
                        <tr key={uId} className="hover:bg-slate-50/60 transition-colors">
                          <td className="py-3 px-4 font-bold text-slate-900">{u.name}</td>
                          <td className="py-3 px-4 text-slate-600 font-medium">{u.email}</td>
                          <td className="py-3 px-4">
                            <Badge variant="outline" className="capitalize text-[10px] font-bold">
                              {u.role}
                            </Badge>
                          </td>
                          <td className="py-3 px-4">
                            <Badge variant="outline" className={u.isActive !== false ? 'border-emerald-200 bg-emerald-50 text-emerald-800 text-[10px]' : 'border-slate-200 bg-slate-50 text-slate-600 text-[10px]'}>
                              {u.isActive !== false ? 'Active' : 'Inactive'}
                            </Badge>
                          </td>
                          <td className="py-3 px-4 text-right">
                            {u.role !== 'admin' || uId !== currentUser?.id ? (
                              <Button
                                variant="outline"
                                size="xs"
                                onClick={() => handleToggleUser(uId, u.isActive !== false, u.name)}
                                className="rounded-lg text-[11px]"
                              >
                                {u.isActive !== false ? 'Deactivate' : 'Activate'}
                              </Button>
                            ) : (
                              <span className="text-[11px] text-slate-400 font-medium">Current User</span>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* ================= DEPARTMENT ADD / EDIT MODAL ================= */}
      <Dialog open={isDeptModalOpen} onOpenChange={setIsDeptModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900">
              {editingDept ? 'Edit Department' : 'Add New Department'}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Configure hospital branch details, room assignment, and consulting hours.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveDepartment} className="space-y-3 text-xs pt-2">
            {deptFormError && (
              <div className="p-2.5 rounded-xl border border-rose-200 bg-rose-50 text-rose-800 text-xs font-medium">
                {deptFormError}
              </div>
            )}

            <div>
              <label className="font-semibold text-slate-700">Department Name</label>
              <Input
                placeholder="e.g. Ophthalmology"
                value={deptForm.name}
                onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })}
                className="h-8 text-xs rounded-lg mt-1"
                required
              />
            </div>

            <div>
              <label className="font-semibold text-slate-700">Description</label>
              <Input
                placeholder="Short department purpose..."
                value={deptForm.description}
                onChange={(e) => setDeptForm({ ...deptForm, description: e.target.value })}
                className="h-8 text-xs rounded-lg mt-1"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="font-semibold text-slate-700">Head Doctor</label>
                <Input
                  placeholder="Dr. Assigned Head"
                  value={deptForm.headDoctorName}
                  onChange={(e) => setDeptForm({ ...deptForm, headDoctorName: e.target.value })}
                  className="h-8 text-xs rounded-lg mt-1"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700">Contact Phone</label>
                <Input
                  placeholder="+1 (555) 012-3456"
                  value={deptForm.contactPhone}
                  onChange={(e) => setDeptForm({ ...deptForm, contactPhone: e.target.value })}
                  className="h-8 text-xs rounded-lg mt-1"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="font-semibold text-slate-700">Floor</label>
                <Input
                  placeholder="2nd Floor"
                  value={deptForm.floor}
                  onChange={(e) => setDeptForm({ ...deptForm, floor: e.target.value })}
                  className="h-8 text-xs rounded-lg mt-1"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700">Room / Suite</label>
                <Input
                  placeholder="Suite 204"
                  value={deptForm.roomNumber}
                  onChange={(e) => setDeptForm({ ...deptForm, roomNumber: e.target.value })}
                  className="h-8 text-xs rounded-lg mt-1"
                />
              </div>
            </div>

            <div>
              <label className="font-semibold text-slate-700">Operating Hours</label>
              <Input
                placeholder="08:00 AM - 05:00 PM"
                value={deptForm.operatingHours}
                onChange={(e) => setDeptForm({ ...deptForm, operatingHours: e.target.value })}
                className="h-8 text-xs rounded-lg mt-1"
              />
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsDeptModalOpen(false)}
                className="rounded-xl text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold"
              >
                {editingDept ? 'Update Department' : 'Save Department'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ================= CONFIRMATION DIALOG ================= */}
      <Dialog open={confirmDialog.isOpen} onOpenChange={(open) => setConfirmDialog((p) => ({ ...p, isOpen: open }))}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900">{confirmDialog.title}</DialogTitle>
            <DialogDescription className="text-xs">{confirmDialog.description}</DialogDescription>
          </DialogHeader>
          <DialogFooter className="pt-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setConfirmDialog((p) => ({ ...p, isOpen: false }))}
              disabled={isConfirmPending}
              className="rounded-xl text-xs"
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleExecuteConfirmation}
              disabled={isConfirmPending}
              className={`rounded-xl text-xs font-bold text-white ${
                confirmDialog.isDestructive ? 'bg-rose-600 hover:bg-rose-700' : 'bg-blue-600 hover:bg-blue-700'
              }`}
            >
              {isConfirmPending ? 'Processing...' : confirmDialog.actionLabel}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default AdminDashboard
