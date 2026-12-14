import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '../ui/dialog'
import { Badge } from '../ui/badge'
import { Button } from '../ui/button'
import type { MedicalRecord } from '../../types/patient'
import { Calendar, Stethoscope, Pill, Clock, FileText, History, Download } from 'lucide-react'
import { downloadRecordPdf } from '../../lib/medicalPdfGenerator'

// Illustrations
import labIcon from '../../assets/illustrations/lab-icon.svg'
import prescriptionIcon from '../../assets/illustrations/prescription-icon.svg'
import diagnosisIcon from '../../assets/illustrations/diagnosis-icon.svg'
import imagingIcon from '../../assets/illustrations/imaging-icon.svg'

interface MedicalRecordDetailsDialogProps {
  record: MedicalRecord | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function MedicalRecordDetailsDialog({
  record,
  open,
  onOpenChange,
}: MedicalRecordDetailsDialogProps) {
  if (!record) return null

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

  const allMeds = record.prescribedMedications?.length
    ? record.prescribedMedications
    : record.medications || []

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <div className="flex items-start gap-3">
            <img
              src={getRecordIllustration(record.type)}
              alt={record.type}
              className="size-12 shrink-0 rounded-xl border border-border bg-muted/40 p-1"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <DialogTitle className="text-lg font-bold">{record.title}</DialogTitle>
                <Badge variant="outline" className={`text-xs ${getTypeBadgeClass(record.type)}`}>
                  {record.type}
                </Badge>
              </div>
              <DialogDescription className="mt-1 flex items-center gap-2 text-xs">
                <span className="flex items-center gap-1">
                  <Calendar className="size-3 text-teal-700" />
                  {new Date(`${record.recordDate}T00:00:00`).toLocaleDateString(undefined, {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}
                </span>
                {record.doctorName && (
                  <span className="flex items-center gap-1 text-muted-foreground">
                    • Dr. {record.doctorName}
                  </span>
                )}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4 py-2 text-xs">
          {/* Diagnosis / Finding */}
          {(record.diagnosis || record.clinicalNotes || record.notes) && (
            <div className="rounded-lg border border-border bg-muted/20 p-3 space-y-1">
              <span className="font-semibold text-foreground flex items-center gap-1.5 text-xs">
                <Stethoscope className="size-3.5 text-teal-700" /> Diagnosis & Clinical Evaluation
              </span>
              <p className="text-xs text-foreground/90 whitespace-pre-wrap leading-relaxed">
                {record.diagnosis || record.clinicalNotes || record.notes}
              </p>
            </div>
          )}

          {/* Prescribed Medications */}
          {allMeds.length > 0 && (
            <div className="rounded-lg border border-border bg-purple-50/40 p-3 space-y-2">
              <span className="font-semibold text-purple-900 flex items-center gap-1.5 text-xs">
                <Pill className="size-3.5 text-purple-700" /> Prescribed Medications
              </span>
              <div className="divide-y divide-purple-100 rounded-md border border-purple-200/60 bg-white">
                {allMeds.map((med, idx) => (
                  <div key={idx} className="p-2.5 flex items-center justify-between">
                    <div>
                      <p className="font-bold text-foreground">{med.name}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {med.frequency} {med.duration ? `• ${med.duration}` : ''}
                      </p>
                      {med.instructions && (
                        <p className="text-[11px] text-purple-700 mt-0.5">{med.instructions}</p>
                      )}
                    </div>
                    <Badge variant="outline" className="bg-purple-100 text-purple-800 text-[10px]">
                      {med.dosage}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Clinical Follow-up */}
          {record.followUp?.required && (
            <div className="rounded-lg border border-amber-200 bg-amber-50/50 p-3 space-y-1">
              <span className="font-semibold text-amber-900 flex items-center gap-1.5 text-xs">
                <Clock className="size-3.5 text-amber-700" /> Follow-up Consultation Advised
              </span>
              {record.followUp.date && (
                <p className="text-xs text-amber-950 font-medium">
                  Recommended Date: {record.followUp.date}
                </p>
              )}
              {record.followUp.instructions && (
                <p className="text-xs text-amber-800">{record.followUp.instructions}</p>
              )}
            </div>
          )}

          {/* Additional Notes */}
          {record.notes && record.diagnosis && (
            <div className="space-y-1">
              <span className="font-semibold text-muted-foreground flex items-center gap-1">
                <FileText className="size-3.5" /> Additional Notes
              </span>
              <p className="rounded-md border border-border bg-background p-2.5 text-xs text-foreground">
                {record.notes}
              </p>
            </div>
          )}

          {/* Audit Trail */}
          {record.auditTrail && record.auditTrail.length > 0 && (
            <div className="pt-2 border-t border-border">
              <span className="font-semibold text-muted-foreground flex items-center gap-1 text-[11px] mb-1.5">
                <History className="size-3 text-muted-foreground" /> Record History & Audit
              </span>
              <div className="space-y-1 text-[11px] text-muted-foreground">
                {record.auditTrail.map((entry, idx) => (
                  <div key={idx} className="flex items-center justify-between">
                    <span>
                      {entry.action} by {entry.performedByName || entry.role}
                    </span>
                    <span>{new Date(entry.timestamp).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            variant="outline"
            size="sm"
            onClick={() => downloadRecordPdf(record)}
            className="gap-1.5 border-teal-300 text-teal-800 bg-teal-50 hover:bg-teal-100"
          >
            <Download className="size-4 text-teal-700" /> Download PDF
          </Button>
          <Button variant="default" size="sm" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
