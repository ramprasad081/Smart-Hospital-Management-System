import { useState, useMemo } from 'react'
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../ui/card'
import { Badge } from '../ui/badge'
import type { Appointment } from '../../types/appointment'
import type { MedicalRecord } from '../../types/patient'
import {
  BarChart3,
  PieChart as PieIcon,
  CheckCircle2,
  Clock,
  Calendar,
  XCircle,
  Activity,
  HeartPulse,
  TrendingUp,
  FileCheck2,
} from 'lucide-react'

// Category illustrations
import labIcon from '../../assets/illustrations/lab-icon.svg'
import prescriptionIcon from '../../assets/illustrations/prescription-icon.svg'
import diagnosisIcon from '../../assets/illustrations/diagnosis-icon.svg'
import imagingIcon from '../../assets/illustrations/imaging-icon.svg'

interface PatientAnalyticsSectionProps {
  appointments: Appointment[]
  medicalRecords: MedicalRecord[]
  onFilterStatus?: (status: '' | 'Pending' | 'Confirmed' | 'Completed' | 'Cancelled') => void
  activeStatusFilter?: string
}

export function PatientAnalyticsSection({
  appointments,
  medicalRecords,
  onFilterStatus,
  activeStatusFilter,
}: PatientAnalyticsSectionProps) {
  const [activeTab, setActiveTab] = useState<'status' | 'monthly' | 'records'>('status')

  // Status metrics calculation
  const stats = useMemo(() => {
    const total = appointments.length
    const confirmed = appointments.filter((a) => a.status === 'Confirmed').length
    const pending = appointments.filter((a) => a.status === 'Pending').length
    const completed = appointments.filter((a) => a.status === 'Completed').length
    const cancelled = appointments.filter((a) => a.status === 'Cancelled').length
    const upcoming = confirmed + pending

    const completionRate = total > 0 ? Math.round((completed / (total - cancelled || 1)) * 100) : 0

    return {
      total,
      confirmed,
      pending,
      completed,
      cancelled,
      upcoming,
      completionRate: Math.min(100, Math.max(0, completionRate)),
    }
  }, [appointments])

  // Pie chart data
  const pieData = useMemo(() => {
    return [
      { name: 'Completed', value: stats.completed, color: '#3b82f6', filter: 'Completed' },
      { name: 'Confirmed', value: stats.confirmed, color: '#0d9488', filter: 'Confirmed' },
      { name: 'Pending', value: stats.pending, color: '#f59e0b', filter: 'Pending' },
      { name: 'Cancelled', value: stats.cancelled, color: '#94a3b8', filter: 'Cancelled' },
    ].filter((item) => item.value > 0)
  }, [stats])

  // Monthly appointment trends
  const monthlyData = useMemo(() => {
    const monthsMap: Record<string, { month: string; completed: number; upcoming: number; total: number }> = {}

    // Generate last 6 months list
    const now = new Date()
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      const monthLabel = d.toLocaleString('default', { month: 'short' })
      monthsMap[key] = { month: monthLabel, completed: 0, upcoming: 0, total: 0 }
    }

    appointments.forEach((appt) => {
      const key = appt.date ? appt.date.substring(0, 7) : ''
      if (monthsMap[key]) {
        monthsMap[key].total += 1
        if (appt.status === 'Completed') {
          monthsMap[key].completed += 1
        } else if (appt.status === 'Confirmed' || appt.status === 'Pending') {
          monthsMap[key].upcoming += 1
        }
      }
    })

    return Object.values(monthsMap)
  }, [appointments])

  // Medical record type breakdown
  const recordTypesData = useMemo(() => {
    const counts: Record<string, number> = {
      'Lab Report': 0,
      'Prescription': 0,
      'Diagnosis': 0,
      'Imaging': 0,
      'Vaccination': 0,
      'General Note': 0,
    }

    medicalRecords.forEach((rec) => {
      if (counts[rec.type] !== undefined) {
        counts[rec.type]++
      } else {
        counts['General Note']++
      }
    })

    return [
      {
        type: 'Lab Report',
        count: counts['Lab Report'],
        icon: labIcon,
        color: 'bg-blue-500',
        textColor: 'text-blue-700',
        bgSoft: 'bg-blue-50',
      },
      {
        type: 'Prescription',
        count: counts['Prescription'],
        icon: prescriptionIcon,
        color: 'bg-purple-500',
        textColor: 'text-purple-700',
        bgSoft: 'bg-purple-50',
      },
      {
        type: 'Diagnosis',
        count: counts['Diagnosis'],
        icon: diagnosisIcon,
        color: 'bg-teal-500',
        textColor: 'text-teal-700',
        bgSoft: 'bg-teal-50',
      },
      {
        type: 'Imaging',
        count: counts['Imaging'],
        icon: imagingIcon,
        color: 'bg-amber-500',
        textColor: 'text-amber-700',
        bgSoft: 'bg-amber-50',
      },
    ]
  }, [medicalRecords])

  return (
    <Card className="overflow-hidden border-border/80 shadow-xs">
      <CardHeader className="bg-muted/15 pb-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-lg bg-teal-100 text-teal-800">
                <BarChart3 className="size-4" />
              </span>
              <CardTitle className="text-lg font-bold">Patient Dashboard Analytics</CardTitle>
            </div>
            <CardDescription className="text-xs">
              Comprehensive analytics of your appointments, visit completion, and medical records
            </CardDescription>
          </div>

          {/* View Tab Selectors */}
          <div className="flex items-center rounded-lg border border-border bg-background p-1 text-xs">
            <button
              type="button"
              onClick={() => setActiveTab('status')}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium transition-all ${
                activeTab === 'status'
                  ? 'bg-teal-700 text-white shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <PieIcon className="size-3.5" /> Appointment Distribution
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('monthly')}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium transition-all ${
                activeTab === 'monthly'
                  ? 'bg-teal-700 text-white shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Activity className="size-3.5" /> Visit Trends
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('records')}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium transition-all ${
                activeTab === 'records'
                  ? 'bg-teal-700 text-white shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <FileCheck2 className="size-3.5" /> Health Records
            </button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-5">
        {/* Tab 1: Appointment Distribution Donut Chart */}
        {activeTab === 'status' && (
          <div className="grid gap-6 md:grid-cols-12 md:items-center">
            {/* Chart Graphic */}
            <div className="flex flex-col items-center justify-center md:col-span-5">
              {pieData.length === 0 ? (
                <div className="flex h-52 flex-col items-center justify-center text-center text-muted-foreground">
                  <Calendar className="mb-2 size-10 opacity-30" />
                  <p className="text-xs">No appointment data to chart</p>
                </div>
              ) : (
                <div className="relative h-56 w-full max-w-[260px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#ffffff',
                          borderRadius: '8px',
                          border: '1px solid #e2e8f0',
                          fontSize: '11px',
                          boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                        }}
                      />
                      <Pie
                        data={pieData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={55}
                        outerRadius={80}
                        paddingAngle={4}
                      >
                        {pieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                  {/* Inner Donut Text */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <span className="text-2xl font-black text-foreground">{stats.total}</span>
                    <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
                      Total Visits
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Interactive Status Metrics & Filters */}
            <div className="space-y-3 md:col-span-7">
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {/* Completed Card */}
                <button
                  type="button"
                  onClick={() => onFilterStatus?.(activeStatusFilter === 'Completed' ? '' : 'Completed')}
                  className={`flex flex-col rounded-xl border p-3 text-left transition-all hover:scale-[1.02] ${
                    activeStatusFilter === 'Completed'
                      ? 'border-blue-500 bg-blue-50/60 ring-2 ring-blue-500/20'
                      : 'border-border bg-card'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-blue-700">Completed</span>
                    <CheckCircle2 className="size-3.5 text-blue-600" />
                  </div>
                  <span className="mt-1.5 text-xl font-bold text-blue-900">{stats.completed}</span>
                  <span className="text-[10px] text-muted-foreground">Successfully attended</span>
                </button>

                {/* Upcoming / Confirmed Card */}
                <button
                  type="button"
                  onClick={() => onFilterStatus?.(activeStatusFilter === 'Confirmed' ? '' : 'Confirmed')}
                  className={`flex flex-col rounded-xl border p-3 text-left transition-all hover:scale-[1.02] ${
                    activeStatusFilter === 'Confirmed'
                      ? 'border-teal-500 bg-teal-50/60 ring-2 ring-teal-500/20'
                      : 'border-border bg-card'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-teal-700">Confirmed</span>
                    <Calendar className="size-3.5 text-teal-600" />
                  </div>
                  <span className="mt-1.5 text-xl font-bold text-teal-900">{stats.confirmed}</span>
                  <span className="text-[10px] text-muted-foreground">Doctor approved</span>
                </button>

                {/* Pending Card */}
                <button
                  type="button"
                  onClick={() => onFilterStatus?.(activeStatusFilter === 'Pending' ? '' : 'Pending')}
                  className={`flex flex-col rounded-xl border p-3 text-left transition-all hover:scale-[1.02] ${
                    activeStatusFilter === 'Pending'
                      ? 'border-amber-500 bg-amber-50/60 ring-2 ring-amber-500/20'
                      : 'border-border bg-card'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-amber-700">Pending</span>
                    <Clock className="size-3.5 text-amber-600" />
                  </div>
                  <span className="mt-1.5 text-xl font-bold text-amber-900">{stats.pending}</span>
                  <span className="text-[10px] text-muted-foreground">Awaiting triage</span>
                </button>

                {/* Cancelled Card */}
                <button
                  type="button"
                  onClick={() => onFilterStatus?.(activeStatusFilter === 'Cancelled' ? '' : 'Cancelled')}
                  className={`flex flex-col rounded-xl border p-3 text-left transition-all hover:scale-[1.02] ${
                    activeStatusFilter === 'Cancelled'
                      ? 'border-slate-400 bg-slate-100 ring-2 ring-slate-400/20'
                      : 'border-border bg-card'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-slate-700">Cancelled</span>
                    <XCircle className="size-3.5 text-slate-500" />
                  </div>
                  <span className="mt-1.5 text-xl font-bold text-slate-800">{stats.cancelled}</span>
                  <span className="text-[10px] text-muted-foreground">Withdrawn visits</span>
                </button>
              </div>

              {/* Attendance & Completion Progress Bar */}
              <div className="rounded-xl border border-border bg-muted/20 p-3.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 font-medium text-foreground">
                    <TrendingUp className="size-3.5 text-teal-700" /> Care Completion & Attendance Rate
                  </span>
                  <Badge variant="outline" className="border-teal-300 bg-teal-50 text-teal-800 font-bold">
                    {stats.completionRate}%
                  </Badge>
                </div>
                <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-teal-500 to-blue-500 transition-all duration-500"
                    style={{ width: `${stats.completionRate}%` }}
                  />
                </div>
                <p className="mt-1.5 text-[11px] text-muted-foreground">
                  {stats.completed} visits fulfilled out of {stats.total - stats.cancelled} non-cancelled bookings.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Monthly Visit Trends Chart */}
        {activeTab === 'monthly' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-foreground">
                6-Month Appointment Activity Overview
              </span>
              <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
                <span className="flex items-center gap-1">
                  <span className="size-2.5 rounded-xs bg-blue-500 inline-block" /> Completed
                </span>
                <span className="flex items-center gap-1">
                  <span className="size-2.5 rounded-xs bg-teal-500 inline-block" /> Scheduled
                </span>
              </div>
            </div>

            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <XAxis dataKey="month" stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <YAxis allowDecimals={false} stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderRadius: '8px',
                      border: '1px solid #e2e8f0',
                      fontSize: '11px',
                    }}
                  />
                  <Bar dataKey="completed" name="Completed" fill="#3b82f6" radius={[4, 4, 0, 0]} maxBarSize={32} />
                  <Bar dataKey="upcoming" name="Upcoming / Scheduled" fill="#0d9488" radius={[4, 4, 0, 0]} maxBarSize={32} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Tab 3: Health & Medical Records Breakdown */}
        {activeTab === 'records' && (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {recordTypesData.map((item) => (
                <div
                  key={item.type}
                  className={`flex items-center gap-3 rounded-xl border border-border ${item.bgSoft} p-3.5 transition-transform hover:scale-[1.01]`}
                >
                  <img src={item.icon} alt={item.type} className="size-11 shrink-0 rounded-lg" />
                  <div className="min-w-0">
                    <p className={`text-xs font-bold ${item.textColor}`}>{item.type}s</p>
                    <p className="text-xl font-black text-foreground">{item.count}</p>
                    <p className="text-[10px] text-muted-foreground">
                      {item.count === 1 ? '1 record on file' : `${item.count} records on file`}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between rounded-lg border border-border bg-muted/20 p-3 text-xs">
              <span className="flex items-center gap-2 text-foreground font-medium">
                <HeartPulse className="size-4 text-teal-700" />
                Total Documented Health Events: <strong>{medicalRecords.length}</strong>
              </span>
              <span className="text-muted-foreground">
                All clinical records are cryptographically verified and secured with role-based access.
              </span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
