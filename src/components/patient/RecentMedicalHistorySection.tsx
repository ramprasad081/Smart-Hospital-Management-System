import { useState } from 'react'
import { Link } from 'react-router'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../ui/card'
import { Badge } from '../ui/badge'
import { Button, buttonVariants } from '../ui/button'
import { Skeleton } from '../ui/skeleton'
import type { MedicalRecord } from '../../types/patient'
import {
  HeartPulse,
  PlusCircle,
  FileText,
  Calendar,
  Pill,
  RefreshCw,
  ChevronRight,
  Eye,
  Download,
} from 'lucide-react'
import { downloadRecordPdf } from '../../lib/medicalPdfGenerator'
import { MedicalRecordDetailsDialog } from './MedicalRecordDetailsDialog'
import { AddMedicalRecordDialog } from './AddMedicalRecordDialog'
import { getErrorMessage } from '../../lib/errorHandler'

// Category illustrations
import labIcon from '../../assets/illustrations/lab-icon.svg'
import prescriptionIcon from '../../assets/illustrations/prescription-icon.svg'
import diagnosisIcon from '../../assets/illustrations/diagnosis-icon.svg'
import imagingIcon from '../../assets/illustrations/imaging-icon.svg'

interface RecentMedicalHistorySectionProps {
  records: MedicalRecord[]
  isLoading: boolean
  isError: boolean
  error: unknown
  onRefetch: () => void
  isFetching: boolean
}

export function RecentMedicalHistorySection({
  records,
  isLoading,
  isError,
  error,
  onRefetch,
  isFetching,
}: RecentMedicalHistorySectionProps) {
  const [selectedRecord, setSelectedRecord] = useState<MedicalRecord | null>(null)
  const [isDetailsOpen, setIsDetailsOpen] = useState(false)
  const [isAddOpen, setIsAddOpen] = useState(false)

  const getRecordIllustration = (type: string) => {
    switch (type) {
      case 'Lab Report':
        return labIcon
      case 'Prescription':
        return prescriptionIcon
      case 'Imaging':
        return imagingIcon
      case 'Diagnosis':
      default:
        return diagnosisIcon
    }
  }

  const getTypeBadgeClass = (type: string) => {
    switch (type) {
      case 'Lab Report':
        return 'border-blue-300 bg-blue-50 text-blue-800'
      case 'Prescription':
        return 'border-purple-300 bg-purple-50 text-purple-800'
      case 'Diagnosis':
        return 'border-teal-300 bg-teal-50 text-teal-800'
      case 'Imaging':
        return 'border-amber-300 bg-amber-50 text-amber-800'
      case 'Vaccination':
        return 'border-emerald-300 bg-emerald-50 text-emerald-800'
      default:
        return 'border-slate-300 bg-slate-100 text-slate-700'
    }
  }

  const handleOpenDetails = (record: MedicalRecord) => {
    setSelectedRecord(record)
    setIsDetailsOpen(true)
  }

  return (
    <>
      <Card className="shadow-xs border-border/80">
        <CardHeader className="flex flex-row items-center justify-between gap-3 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-lg bg-teal-100 text-teal-800">
                <HeartPulse className="size-4" />
              </span>
              <CardTitle className="text-lg font-bold">Recent Medical History</CardTitle>
              <Badge variant="secondary" className="text-xs">
                {records.length} {records.length === 1 ? 'Record' : 'Records'}
              </Badge>
            </div>
            <CardDescription className="text-xs">
              Your latest clinical consultations, verified diagnoses, lab reports, and active prescriptions
            </CardDescription>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsAddOpen(true)}
              className="gap-1.5 text-xs"
            >
              <PlusCircle className="size-3.5 text-teal-700" />
              Add Record
            </Button>
            <Link
              to="/patient/medical-records"
              className={buttonVariants({ variant: 'ghost', size: 'sm' })}
            >
              <span className="text-xs">View Full History</span>
              <ChevronRight className="size-3.5" />
            </Link>
          </div>
        </CardHeader>

        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-16 w-full rounded-xl" />
              <Skeleton className="h-16 w-full rounded-xl" />
              <Skeleton className="h-16 w-full rounded-xl" />
            </div>
          ) : isError ? (
            <div className="space-y-2 p-6 text-center">
              <p role="alert" className="text-xs text-destructive">
                {getErrorMessage(error, 'Failed to retrieve recent medical records.')}
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={onRefetch}
                disabled={isFetching}
                className="gap-1 text-xs"
              >
                <RefreshCw className={`size-3.5 ${isFetching ? 'animate-spin' : ''}`} />
                Retry Loading Records
              </Button>
            </div>
          ) : records.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border p-8 text-center">
              <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-teal-50 text-teal-700">
                <FileText className="size-6" />
              </div>
              <h4 className="text-sm font-semibold text-foreground">No Medical History Recorded Yet</h4>
              <p className="mx-auto mt-1 max-w-sm text-xs text-muted-foreground">
                Your past clinical consultations, prescriptions, and lab tests will be securely logged here.
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsAddOpen(true)}
                className="mt-4 gap-1.5 text-xs"
              >
                <PlusCircle className="size-3.5" /> Log First Record
              </Button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {records.slice(0, 5).map((record) => {
                const meds = record.prescribedMedications?.length
                  ? record.prescribedMedications
                  : record.medications || []

                return (
                  <div
                    key={record._id}
                    className="group flex flex-col gap-3 rounded-xl border border-border/80 bg-card p-3.5 text-xs transition-all hover:border-teal-200 hover:shadow-xs sm:flex-row sm:items-center sm:justify-between"
                  >
                    {/* Visual Icon + Summary */}
                    <div className="flex items-start gap-3 min-w-0">
                      <img
                        src={getRecordIllustration(record.type)}
                        alt={record.type}
                        className="size-11 shrink-0 rounded-xl border border-border/60 bg-muted/20 p-1 transition-transform group-hover:scale-105"
                      />
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-sm text-foreground truncate max-w-xs">
                            {record.title}
                          </span>
                          <Badge
                            variant="outline"
                            className={`text-[10px] ${getTypeBadgeClass(record.type)}`}
                          >
                            {record.type}
                          </Badge>
                          {record.doctorName && (
                            <span className="text-[11px] text-muted-foreground">
                              • Dr. {record.doctorName}
                            </span>
                          )}
                        </div>

                        {(record.diagnosis || record.clinicalNotes || record.notes) && (
                          <p className="line-clamp-1 text-xs text-muted-foreground">
                            {record.diagnosis || record.clinicalNotes || record.notes}
                          </p>
                        )}

                        {meds.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                            <span className="flex items-center gap-1 text-[11px] font-medium text-purple-700">
                              <Pill className="size-3 text-purple-600" /> Meds:
                            </span>
                            {meds.slice(0, 3).map((m, idx) => (
                              <Badge
                                key={idx}
                                variant="secondary"
                                className="bg-purple-50 text-purple-800 text-[10px] py-0 px-1.5"
                              >
                                {m.name} ({m.dosage})
                              </Badge>
                            ))}
                            {meds.length > 3 && (
                              <span className="text-[10px] text-muted-foreground">
                                +{meds.length - 3} more
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Date & Action */}
                    <div className="flex items-center gap-3 self-end sm:self-center shrink-0">
                      <div className="text-right">
                        <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
                          <Calendar className="size-3 text-teal-700" />
                          {new Date(`${record.recordDate}T00:00:00`).toLocaleDateString(undefined, {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </span>
                      </div>
                      <Button
                        variant="outline"
                        size="xs"
                        onClick={() => handleOpenDetails(record)}
                        className="gap-1 text-xs font-medium"
                      >
                        <Eye className="size-3" /> View Details
                      </Button>
                      <Button
                        variant="outline"
                        size="xs"
                        onClick={() => downloadRecordPdf(record)}
                        className="gap-1 text-xs font-medium border-teal-200 text-teal-700 hover:bg-teal-50"
                        title="Download report as PDF"
                      >
                        <Download className="size-3" /> PDF
                      </Button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Details Dialog */}
      <MedicalRecordDetailsDialog
        record={selectedRecord}
        open={isDetailsOpen}
        onOpenChange={setIsDetailsOpen}
      />

      {/* Add Record Dialog */}
      <AddMedicalRecordDialog
        open={isAddOpen}
        onOpenChange={setIsAddOpen}
        onSuccess={onRefetch}
      />
    </>
  )
}
