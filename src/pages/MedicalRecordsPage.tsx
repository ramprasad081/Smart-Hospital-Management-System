import React, { useState, useMemo } from 'react'
import {
  FileText,
  PlusCircle,
  Calendar,
  Pill,
  Stethoscope,
  AlertCircle,
  RefreshCw,
  FolderOpen,
  Clock,
  History,
  Download,
  Search,
  CheckCircle2,
  Activity,
  FileCheck,
  Eye,
  FileDown,
} from 'lucide-react'
import { useMedicalRecords, useCreateMedicalRecord } from '../hooks/usePatient'
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '../components/ui/card'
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
import { useAuth } from '../context/AuthContext'
import { downloadRecordPdf, downloadCompleteDossierPdf } from '../lib/medicalPdfGenerator'
import type { MedicalRecord, MedicalRecordType, MedicalRecordMedication } from '../types/patient'

export function MedicalRecordsPage() {
  const { user } = useAuth()
  const patientDisplayName = user?.name || 'Alex Patient'

  // Tab State
  const [activeTab, setActiveTab] = useState<'all' | 'prescriptions' | 'diagnosis' | 'labs' | 'other'>('all')
  const [searchQuery, setSearchQuery] = useState('')

  // Modals State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [viewRecord, setViewRecord] = useState<MedicalRecord | null>(null)
  const [activeAuditRecord, setActiveAuditRecord] = useState<MedicalRecord | null>(null)
  const [downloadSuccessToast, setDownloadSuccessToast] = useState<string | null>(null)

  // Add Record Form State
  const [title, setTitle] = useState('')
  const [recordType, setRecordType] = useState<MedicalRecordType>('Prescription')
  const [recordDate, setRecordDate] = useState(() => new Date().toISOString().split('T')[0])
  const [doctorName, setDoctorName] = useState('')
  const [diagnosis, setDiagnosis] = useState('')
  const [notes, setNotes] = useState('')
  const [medicationList, setMedicationList] = useState<MedicalRecordMedication[]>([
    { name: '', dosage: '', frequency: '', duration: '', instructions: '' },
  ])
  const [followUpDate, setFollowUpDate] = useState('')
  const [followUpNotes, setFollowUpNotes] = useState('')
  const [formError, setFormError] = useState<string | null>(null)

  // Query medical records
  const { data: records = [], isLoading, isError, error, refetch, isFetching } = useMedicalRecords()
  const createRecordMutation = useCreateMedicalRecord()

  // Filter records based on category tab & search input
  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      // Category Tab filtering
      if (activeTab === 'prescriptions') {
        const isRx = r.type === 'Prescription' || (r.medications && r.medications.length > 0)
        if (!isRx) return false
      } else if (activeTab === 'diagnosis') {
        if (r.type !== 'Diagnosis') return false
      } else if (activeTab === 'labs') {
        if (r.type !== 'Lab Report') return false
      } else if (activeTab === 'other') {
        if (r.type === 'Prescription' || r.type === 'Diagnosis' || r.type === 'Lab Report') return false
      }

      // Search Query filtering
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase()
        const matchesTitle = r.title.toLowerCase().includes(q)
        const matchesDoc = (r.doctorName || '').toLowerCase().includes(q)
        const matchesDiag = (r.diagnosis || '').toLowerCase().includes(q)
        const matchesNotes = (r.notes || r.clinicalNotes || '').toLowerCase().includes(q)
        const matchesMeds = (r.medications || []).some((m) =>
          m.name.toLowerCase().includes(q) || (m.instructions || '').toLowerCase().includes(q),
        )
        return matchesTitle || matchesDoc || matchesDiag || matchesNotes || matchesMeds
      }

      return true
    })
  }, [records, activeTab, searchQuery])

  // Count summaries
  const prescriptionCount = useMemo(
    () => records.filter((r) => r.type === 'Prescription' || (r.medications && r.medications.length > 0)).length,
    [records],
  )
  const diagnosisCount = useMemo(() => records.filter((r) => r.type === 'Diagnosis').length, [records])
  const labCount = useMemo(() => records.filter((r) => r.type === 'Lab Report').length, [records])
  const otherCount = useMemo(
    () => records.filter((r) => r.type !== 'Prescription' && r.type !== 'Diagnosis' && r.type !== 'Lab Report').length,
    [records],
  )

  // Medication list handlers in form
  const handleAddMedicationRow = () => {
    setMedicationList((prev) => [
      ...prev,
      { name: '', dosage: '', frequency: '', duration: '', instructions: '' },
    ])
  }

  const handleMedicationChange = (index: number, field: keyof MedicalRecordMedication, value: string) => {
    setMedicationList((prev) => {
      const copy = [...prev]
      copy[index] = { ...copy[index], [field]: value }
      return copy
    })
  }

  const handleRemoveMedicationRow = (index: number) => {
    setMedicationList((prev) => prev.filter((_, i) => i !== index))
  }

  // Handle PDF Downloads
  const handleDownloadSinglePdf = (record: MedicalRecord) => {
    downloadRecordPdf(record, patientDisplayName)
    setDownloadSuccessToast(`Downloaded "${record.title}" as PDF.`)
    setTimeout(() => setDownloadSuccessToast(null), 3000)
  }

  const handleDownloadDossier = () => {
    if (records.length === 0) return
    downloadCompleteDossierPdf(records, patientDisplayName)
    setDownloadSuccessToast(`Downloaded complete Digital Medical Dossier (${records.length} records).`)
    setTimeout(() => setDownloadSuccessToast(null), 3500)
  }

  const handleAddRecord = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)

    if (!title.trim()) {
      setFormError('Record title is required.')
      return
    }

    if (!recordDate) {
      setFormError('Record date is required.')
      return
    }

    // Filter valid medications
    const validMeds = medicationList.filter((m) => m.name.trim().length > 0)

    try {
      await createRecordMutation.mutateAsync({
        title: title.trim(),
        type: recordType,
        recordDate,
        visitDate: recordDate,
        doctorName: doctorName.trim(),
        diagnosis: diagnosis.trim(),
        medications: validMeds.length > 0 ? validMeds : undefined,
        prescribedMedications: validMeds.length > 0 ? validMeds : undefined,
        notes: notes.trim(),
        clinicalNotes: notes.trim(),
        followUp: followUpDate
          ? {
              required: true,
              date: followUpDate,
              instructions: followUpNotes.trim(),
            }
          : undefined,
      })

      setIsAddModalOpen(false)
      setTitle('')
      setDoctorName('')
      setDiagnosis('')
      setNotes('')
      setFollowUpDate('')
      setFollowUpNotes('')
      setMedicationList([{ name: '', dosage: '', frequency: '', duration: '', instructions: '' }])
    } catch (err: unknown) {
      setFormError(getErrorMessage(err, 'Failed to add medical record.'))
    }
  }

  const getTypeBadge = (type: MedicalRecordType) => {
    switch (type) {
      case 'Lab Report':
        return 'border-blue-300 bg-blue-50 text-blue-800'
      case 'Prescription':
        return 'border-emerald-300 bg-emerald-50 text-emerald-800'
      case 'Diagnosis':
        return 'border-purple-300 bg-purple-50 text-purple-800'
      case 'Vaccination':
        return 'border-amber-300 bg-amber-50 text-amber-800'
      case 'Imaging':
        return 'border-indigo-300 bg-indigo-50 text-indigo-800'
      default:
        return 'border-slate-300 bg-slate-100 text-slate-700'
    }
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl flex items-center gap-2">
              <FileText className="size-7 text-teal-700" />
              Digital Medical Records
            </h1>
            <Badge className="bg-teal-50 text-teal-800 border-teal-200 text-xs">
              Confidential EMR
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-0.5">
            Previous prescriptions, clinical diagnosis history, laboratory reports, and verified PDF downloads
          </p>
        </div>

        <div className="flex items-center gap-2">
          {records.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleDownloadDossier}
              className="gap-1.5 border-teal-200 text-teal-800 hover:bg-teal-50 text-xs font-semibold"
            >
              <FileDown className="size-4 text-teal-700" />
              Export Dossier (PDF)
            </Button>
          )}
          <Button
            variant="default"
            size="sm"
            onClick={() => setIsAddModalOpen(true)}
            className="gap-1.5 text-xs font-semibold shadow-xs"
          >
            <PlusCircle className="size-4" /> Add Record
          </Button>
        </div>
      </div>

      {/* Download Toast Feedback */}
      {downloadSuccessToast && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-xs text-emerald-900 flex items-center gap-2 shadow-xs transition-all">
          <CheckCircle2 className="size-4 text-emerald-600 shrink-0" />
          <span className="font-semibold">{downloadSuccessToast}</span>
        </div>
      )}

      {/* Primary Category Switcher Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-border/80 pb-3">
        <button
          onClick={() => setActiveTab('all')}
          className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
            activeTab === 'all'
              ? 'bg-teal-700 text-white shadow-xs'
              : 'bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground'
          }`}
        >
          <FolderOpen className="size-3.5" />
          All Records
          <span className="ml-1 px-1.5 py-0.2 rounded-full bg-black/15 text-[10px]">
            {records.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('prescriptions')}
          className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
            activeTab === 'prescriptions'
              ? 'bg-emerald-700 text-white shadow-xs'
              : 'bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground'
          }`}
        >
          <Pill className="size-3.5" />
          Previous Prescriptions
          {prescriptionCount > 0 && (
            <span className="ml-1 px-1.5 py-0.2 rounded-full bg-black/15 text-[10px]">
              {prescriptionCount}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('diagnosis')}
          className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
            activeTab === 'diagnosis'
              ? 'bg-purple-700 text-white shadow-xs'
              : 'bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground'
          }`}
        >
          <Stethoscope className="size-3.5" />
          Diagnosis History
          {diagnosisCount > 0 && (
            <span className="ml-1 px-1.5 py-0.2 rounded-full bg-black/15 text-[10px]">
              {diagnosisCount}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('labs')}
          className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
            activeTab === 'labs'
              ? 'bg-blue-700 text-white shadow-xs'
              : 'bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground'
          }`}
        >
          <Activity className="size-3.5" />
          Lab Reports
          {labCount > 0 && (
            <span className="ml-1 px-1.5 py-0.2 rounded-full bg-black/15 text-[10px]">
              {labCount}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('other')}
          className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
            activeTab === 'other'
              ? 'bg-slate-700 text-white shadow-xs'
              : 'bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground'
          }`}
        >
          <FileCheck className="size-3.5" />
          Other Notes
          {otherCount > 0 && (
            <span className="ml-1 px-1.5 py-0.2 rounded-full bg-black/15 text-[10px]">
              {otherCount}
            </span>
          )}
        </button>
      </div>

      {/* Search Bar & Instant Statistics Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            placeholder="Search diagnosis, medication name, lab marker, physician..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 pr-3 py-1.5 text-xs h-9 rounded-xl"
          />
        </div>
        <div className="text-xs text-muted-foreground flex items-center gap-3">
          <span>Showing <strong className="text-foreground">{filteredRecords.length}</strong> records</span>
          <button
            onClick={() => void refetch()}
            className="hover:text-foreground flex items-center gap-1 text-xs text-teal-700"
          >
            <RefreshCw className={`size-3 ${isFetching ? 'animate-spin' : ''}`} /> Refresh
          </button>
        </div>
      </div>

      {/* Loading Skeletons */}
      {isLoading && (
        <div className="grid gap-4 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i} className="p-4 space-y-3">
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-20 w-full" />
            </Card>
          ))}
        </div>
      )}

      {/* Error Callout */}
      {isError && (
        <Card className="border-destructive/30 bg-destructive/5">
          <CardContent className="p-6 text-center space-y-2">
            <AlertCircle className="size-8 text-destructive mx-auto" />
            <p className="text-xs text-destructive">
              {getErrorMessage(error, 'Failed to retrieve your medical records')}
            </p>
            <Button variant="outline" size="sm" onClick={() => void refetch()} disabled={isFetching}>
              <RefreshCw className={`size-3.5 ${isFetching ? 'animate-spin' : ''}`} /> Try Again
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Empty State */}
      {!isLoading && !isError && filteredRecords.length === 0 && (
        <Card className="p-10 text-center space-y-3 border-dashed">
          <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-muted">
            <FolderOpen className="size-6 text-muted-foreground" />
          </div>
          <CardTitle className="text-base font-semibold">No medical records match</CardTitle>
          <CardDescription className="max-w-md mx-auto text-xs">
            {searchQuery
              ? `No records found matching "${searchQuery}". Try clearing your search.`
              : `There are currently no records filed under the selected category.`}
          </CardDescription>
          {searchQuery && (
            <Button variant="ghost" size="sm" onClick={() => setSearchQuery('')} className="text-xs">
              Clear Search Filter
            </Button>
          )}
        </Card>
      )}

      {/* Records Cards List */}
      {!isLoading && !isError && filteredRecords.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2">
          {filteredRecords.map((record) => {
            const isPrescription =
              record.type === 'Prescription' || (record.medications && record.medications.length > 0)
            const isLab = record.type === 'Lab Report'
            const isDiag = record.type === 'Diagnosis'

            return (
              <Card
                key={record._id}
                className="flex flex-col justify-between hover:shadow-xs hover:border-teal-300 transition-all border-slate-200/90"
              >
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5">
                        {isPrescription && <Pill className="size-4 text-emerald-600 shrink-0" />}
                        {isLab && <Activity className="size-4 text-blue-600 shrink-0" />}
                        {isDiag && <Stethoscope className="size-4 text-purple-600 shrink-0" />}
                        <CardTitle className="text-sm font-bold text-slate-900 leading-snug">
                          {record.title}
                        </CardTitle>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Calendar className="size-3 text-teal-700" />
                          {record.visitDate || record.recordDate}
                        </span>
                        {record.doctorName && (
                          <span className="flex items-center gap-1 font-medium text-slate-800">
                            <Stethoscope className="size-3 text-teal-700" />
                            {record.doctorName}
                          </span>
                        )}
                      </div>
                    </div>

                    <Badge variant="outline" className={`text-xs font-semibold ${getTypeBadge(record.type)}`}>
                      {record.type}
                    </Badge>
                  </div>
                </CardHeader>

                <CardContent className="space-y-3 text-xs pt-1">
                  {/* Diagnosis Badge / Line */}
                  {record.diagnosis && (
                    <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-2.5">
                      <span className="font-bold text-slate-800">Primary Diagnosis: </span>
                      <span className="text-slate-700 font-medium">{record.diagnosis}</span>
                    </div>
                  )}

                  {/* Prescription Medication Items */}
                  {record.medications && record.medications.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-bold text-emerald-900">
                        <span className="flex items-center gap-1">
                          <Pill className="size-3.5 text-emerald-600" /> Prescribed Medications (℞):
                        </span>
                        <span className="text-[10px] text-emerald-700 font-normal">
                          {record.medications.length} item(s)
                        </span>
                      </div>
                      <div className="space-y-1">
                        {record.medications.map((med, idx) => (
                          <div
                            key={idx}
                            className="rounded-lg bg-emerald-50/70 border border-emerald-100 p-2 text-xs text-emerald-950 flex flex-col gap-0.5"
                          >
                            <div className="flex justify-between items-center font-bold">
                              <span>{med.name}</span>
                              <span className="text-emerald-700 text-[11px] font-semibold">{med.dosage}</span>
                            </div>
                            <div className="text-[11px] text-emerald-800 flex items-center justify-between">
                              <span>Freq: {med.frequency}</span>
                              {med.duration && <span>Duration: {med.duration}</span>}
                            </div>
                            {med.instructions && (
                              <p className="text-[10px] text-emerald-700 italic mt-0.5">
                                Inst: {med.instructions}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Clinical Remarks / Lab Biomarkers */}
                  {(record.clinicalNotes || record.notes) && (
                    <div className="rounded-xl border border-slate-100 bg-white p-2.5 text-xs text-slate-700">
                      <span className="font-bold text-slate-800">
                        {isLab ? 'Lab Findings & Biomarkers:' : 'Clinical Findings:'}
                      </span>{' '}
                      <p className="mt-1 text-slate-600 leading-relaxed whitespace-pre-line line-clamp-3">
                        {record.clinicalNotes || record.notes}
                      </p>
                    </div>
                  )}

                  {/* Follow-up Section */}
                  {record.followUp && record.followUp.required && (
                    <div className="rounded-lg border border-teal-200 bg-teal-50/60 p-2 text-[11px] text-teal-900 flex items-center gap-1.5">
                      <Clock className="size-3.5 text-teal-700 shrink-0" />
                      <div>
                        <span className="font-bold">Follow-Up: </span>
                        <span>Date: {record.followUp.date || 'TBD'}</span>
                        {record.followUp.instructions && (
                          <span className="text-teal-800"> • {record.followUp.instructions}</span>
                        )}
                      </div>
                    </div>
                  )}
                </CardContent>

                {/* Card Footer with PDF Download & View buttons */}
                <CardFooter className="pt-2.5 text-xs border-t border-slate-100 flex items-center justify-between">
                  <Button
                    variant="ghost"
                    size="xs"
                    onClick={() => setViewRecord(record)}
                    className="h-8 gap-1 text-xs text-slate-600 hover:text-slate-900"
                  >
                    <Eye className="size-3.5" /> View Details
                  </Button>

                  <div className="flex items-center gap-1.5">
                    {record.auditTrail && record.auditTrail.length > 0 && (
                      <Button
                        variant="ghost"
                        size="xs"
                        onClick={() => setActiveAuditRecord(record)}
                        className="h-8 text-[11px] text-slate-400 hover:text-slate-700 px-2"
                        title="Audit log"
                      >
                        <History className="size-3" />
                      </Button>
                    )}

                    <Button
                      variant="outline"
                      size="xs"
                      onClick={() => handleDownloadSinglePdf(record)}
                      className="h-8 gap-1.5 text-xs font-semibold rounded-xl border-teal-300 text-teal-800 bg-teal-50/50 hover:bg-teal-100 shadow-2xs"
                    >
                      <Download className="size-3.5 text-teal-700" /> Download PDF
                    </Button>
                  </div>
                </CardFooter>
              </Card>
            )
          })}
        </div>
      )}

      {/* Record Full Details Modal */}
      <Dialog open={!!viewRecord} onOpenChange={(open) => !open && setViewRecord(null)}>
        <DialogContent className="max-w-2xl max-h-[88vh] overflow-y-auto">
          {viewRecord && (
            <>
              <DialogHeader>
                <div className="flex items-center justify-between gap-2 pr-6">
                  <div className="flex items-center gap-2">
                    <FileText className="size-5 text-teal-700" />
                    <DialogTitle className="text-lg font-bold">{viewRecord.title}</DialogTitle>
                  </div>
                  <Badge variant="outline" className={`text-xs font-semibold ${getTypeBadge(viewRecord.type)}`}>
                    {viewRecord.type}
                  </Badge>
                </div>
                <DialogDescription className="text-xs">
                  Official clinical report filed for {patientDisplayName} on {viewRecord.recordDate || viewRecord.visitDate}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 py-2">
                {/* Physician & Metadata Strip */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 flex flex-wrap justify-between gap-2 text-xs">
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Attending Physician</span>
                    <span className="font-bold text-slate-800 text-sm">
                      {viewRecord.doctorName || 'Attending Physician, MD'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Record Date</span>
                    <span className="font-semibold text-slate-700">{viewRecord.recordDate || viewRecord.visitDate}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Clinical ID</span>
                    <span className="font-mono text-slate-600 font-medium">#{viewRecord._id.substring(viewRecord._id.length - 8).toUpperCase()}</span>
                  </div>
                </div>

                {/* Primary Diagnosis */}
                {viewRecord.diagnosis && (
                  <div className="space-y-1">
                    <span className="text-xs font-bold text-slate-800">Primary Diagnosis</span>
                    <div className="rounded-xl border border-purple-200 bg-purple-50/60 p-3 text-xs font-medium text-purple-950">
                      {viewRecord.diagnosis}
                    </div>
                  </div>
                )}

                {/* Prescriptions Table */}
                {viewRecord.medications && viewRecord.medications.length > 0 && (
                  <div className="space-y-2">
                    <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <Pill className="size-4 text-emerald-600" /> Prescribed Medications Schedule (℞)
                    </span>
                    <div className="rounded-xl border border-emerald-200 overflow-hidden">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-emerald-100/70 text-emerald-950 font-bold border-b border-emerald-200">
                          <tr>
                            <th className="p-2.5">Medication</th>
                            <th className="p-2.5">Dosage</th>
                            <th className="p-2.5">Frequency</th>
                            <th className="p-2.5">Instructions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-emerald-100 bg-emerald-50/30">
                          {viewRecord.medications.map((med, idx) => (
                            <tr key={idx}>
                              <td className="p-2.5 font-bold text-slate-900">{med.name}</td>
                              <td className="p-2.5 text-slate-700 font-medium">{med.dosage}</td>
                              <td className="p-2.5 text-slate-700">{med.frequency}</td>
                              <td className="p-2.5 text-slate-600 text-[11px]">{med.instructions || 'As instructed'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Clinical Notes & Lab Panel Results */}
                {(viewRecord.clinicalNotes || viewRecord.notes) && (
                  <div className="space-y-1">
                    <span className="text-xs font-bold text-slate-800">
                      {viewRecord.type === 'Lab Report' ? 'Laboratory Biomarkers & Report Analysis' : 'Physician Clinical Remarks'}
                    </span>
                    <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-3 text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                      {viewRecord.clinicalNotes || viewRecord.notes}
                    </div>
                  </div>
                )}

                {/* Follow-up Note */}
                {viewRecord.followUp && viewRecord.followUp.required && (
                  <div className="rounded-xl border border-teal-200 bg-teal-50 p-3 text-xs text-teal-900 space-y-1">
                    <span className="font-bold flex items-center gap-1">
                      <Clock className="size-3.5 text-teal-700" /> Follow-Up Consultation
                    </span>
                    <p>
                      Scheduled for: <strong>{viewRecord.followUp.date || 'TBD'}</strong>
                      {viewRecord.followUp.instructions ? ` • ${viewRecord.followUp.instructions}` : ''}
                    </p>
                  </div>
                )}
              </div>

              <DialogFooter className="gap-2 sm:gap-0 pt-2 border-t border-slate-100">
                <Button variant="outline" size="sm" onClick={() => setViewRecord(null)}>
                  Close
                </Button>
                <Button
                  size="sm"
                  onClick={() => {
                    handleDownloadSinglePdf(viewRecord)
                  }}
                  className="bg-teal-700 hover:bg-teal-800 text-white font-semibold gap-1.5"
                >
                  <Download className="size-4" /> Download Official PDF
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Audit Trail Modal */}
      <Dialog
        open={!!activeAuditRecord}
        onOpenChange={(open) => {
          if (!open) setActiveAuditRecord(null)
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base flex items-center gap-2">
              <History className="size-4 text-teal-700" />
              Record Audit Trail & Chain of Custody
            </DialogTitle>
            <DialogDescription className="text-xs">
              Immutable timestamped log of modifications for &quot;{activeAuditRecord?.title}&quot;
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2.5 py-2 max-h-72 overflow-y-auto">
            {activeAuditRecord?.auditTrail?.map((entry, idx) => (
              <div key={idx} className="rounded-lg border border-border bg-muted/20 p-2.5 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-foreground">{entry.action}</span>
                  <span className="text-[10px] text-muted-foreground">
                    {new Date(entry.timestamp).toLocaleString()}
                  </span>
                </div>
                <div className="text-[11px] text-muted-foreground flex items-center justify-between">
                  <span>Author: {entry.performedByName}</span>
                  <Badge variant="outline" className="text-[9px] uppercase">
                    {entry.role}
                  </Badge>
                </div>
                {entry.details && <p className="text-[11px] text-foreground font-medium pt-0.5">{entry.details}</p>}
              </div>
            ))}
          </div>

          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setActiveAuditRecord(null)}>
              Close Audit Log
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Medical Record Dialog */}
      <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold flex items-center gap-2">
              <PlusCircle className="size-5 text-teal-700" /> Add Medical Record
            </DialogTitle>
            <DialogDescription className="text-xs">
              Record a new prescription, diagnosis evaluation, or lab test result
            </DialogDescription>
          </DialogHeader>

          {formError && (
            <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-2.5 text-xs text-destructive">
              {formError}
            </div>
          )}

          <form onSubmit={handleAddRecord} className="space-y-4 pt-1">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-800">Record Title</label>
              <Input
                placeholder="e.g. Amoxicillin Course, CMP Metabolic Panel, Bronchitis Evaluation"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-800">Category Type</label>
                <select
                  value={recordType}
                  onChange={(e) => setRecordType(e.target.value as MedicalRecordType)}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-xs shadow-xs focus-visible:outline-teal-700"
                >
                  <option value="Prescription">Prescription</option>
                  <option value="Diagnosis">Diagnosis</option>
                  <option value="Lab Report">Lab Report</option>
                  <option value="Vaccination">Vaccination</option>
                  <option value="Imaging">Imaging</option>
                  <option value="General Note">General Note</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-800">Record Date</label>
                <Input
                  type="date"
                  value={recordDate}
                  onChange={(e) => setRecordDate(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-800">Attending Doctor / Lab Name</label>
                <Input
                  placeholder="e.g. Dr. Ralph Edwards, Pathology Lab"
                  value={doctorName}
                  onChange={(e) => setDoctorName(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-800">Diagnosis / Clinical Finding</label>
                <Input
                  placeholder="e.g. Acute Bronchitis (J20.9), Normal CMP Panel"
                  value={diagnosis}
                  onChange={(e) => setDiagnosis(e.target.value)}
                />
              </div>
            </div>

            {/* Prescriptions Section if Prescription chosen */}
            {recordType === 'Prescription' && (
              <div className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50/40 p-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-950 flex items-center gap-1">
                    <Pill className="size-3.5 text-emerald-600" /> Prescribed Medications (℞)
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    onClick={handleAddMedicationRow}
                    className="text-[11px] h-6 border-emerald-300 text-emerald-800"
                  >
                    + Add Medication
                  </Button>
                </div>

                <div className="space-y-2">
                  {medicationList.map((med, idx) => (
                    <div key={idx} className="rounded-lg border border-emerald-200 bg-white p-2.5 space-y-2 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <Input
                          placeholder="Medication Name (e.g. Amoxicillin 500mg)"
                          value={med.name}
                          onChange={(e) => handleMedicationChange(idx, 'name', e.target.value)}
                          className="h-8 text-xs flex-1"
                        />
                        {medicationList.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveMedicationRow(idx)}
                            className="text-rose-500 hover:text-rose-700 text-xs px-1"
                          >
                            ✕
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <Input
                          placeholder="Dosage (e.g. 500mg)"
                          value={med.dosage}
                          onChange={(e) => handleMedicationChange(idx, 'dosage', e.target.value)}
                          className="h-8 text-xs"
                        />
                        <Input
                          placeholder="Frequency (e.g. BID)"
                          value={med.frequency}
                          onChange={(e) => handleMedicationChange(idx, 'frequency', e.target.value)}
                          className="h-8 text-xs"
                        />
                        <Input
                          placeholder="Duration (e.g. 7 days)"
                          value={med.duration || ''}
                          onChange={(e) => handleMedicationChange(idx, 'duration', e.target.value)}
                          className="h-8 text-xs"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-800">
                {recordType === 'Lab Report' ? 'Laboratory Biomarkers & Result Values' : 'Clinical Remarks / Physician Notes'}
              </label>
              <textarea
                rows={3}
                placeholder={
                  recordType === 'Lab Report'
                    ? 'Glucose: 92 mg/dL (70-99 Normal)\nBUN: 14 mg/dL (7-20 Normal)\nCreatinine: 0.95 mg/dL (0.7-1.3 Normal)'
                    : 'Enter detailed clinical remarks, patient symptoms, and directions...'
                }
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full rounded-md border border-input bg-background p-2.5 text-xs shadow-xs focus-visible:outline-teal-700 resize-none leading-relaxed"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-slate-100">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-700">Follow-Up Date (Optional)</label>
                <Input
                  type="date"
                  value={followUpDate}
                  onChange={(e) => setFollowUpDate(e.target.value)}
                  className="h-8 text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-700">Follow-Up Instructions</label>
                <Input
                  placeholder="e.g. Repeat blood test in 4 weeks"
                  value={followUpNotes}
                  onChange={(e) => setFollowUpNotes(e.target.value)}
                  className="h-8 text-xs"
                />
              </div>
            </div>

            <DialogFooter className="gap-2 sm:gap-0 pt-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setIsAddModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={createRecordMutation.isPending} className="font-semibold">
                {createRecordMutation.isPending ? 'Saving...' : 'Save Medical Record'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default MedicalRecordsPage
