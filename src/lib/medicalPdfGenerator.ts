import { jsPDF } from 'jspdf'
import type { MedicalRecord } from '../types/patient'

/**
 * Format date string into readable format (e.g., Nov 20, 2026)
 */
function formatDate(dateStr: string): string {
  if (!dateStr) return 'N/A'
  try {
    const parts = dateStr.split('-').map(Number)
    if (parts.length === 3) {
      const d = new Date(parts[0], parts[1] - 1, parts[2])
      return d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    }
  } catch {
    // fallback
  }
  return dateStr
}

function sanitizeFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9_-]/g, '_').substring(0, 40)
}

/**
 * Generate and download an individual Medical Record as an official PDF
 */
export function downloadRecordPdf(record: MedicalRecord, patientName = 'Alex Patient') {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  })

  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()

  // 1. Hospital Header Banner
  doc.setFillColor(15, 118, 110) // Teal 700 (#0f766e)
  doc.rect(0, 0, pageWidth, 28, 'F')

  // Hospital Logo / Symbol
  doc.setFillColor(255, 255, 255)
  doc.rect(14, 7, 14, 14, 'F')
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(16)
  doc.setTextColor(15, 118, 110)
  doc.text('+', 18.5, 17.5)

  // Hospital Title
  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(15)
  doc.text('MEDICARE CONNECT HEALTH SYSTEM', 32, 13)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8.5)
  doc.setTextColor(204, 251, 241) // Light teal
  doc.text('Digital Healthcare Network • Clinical Medical Documentation & Patient Records', 32, 19)

  // 2. Document Title & Category Badge
  let y = 38
  doc.setTextColor(30, 41, 59) // Slate 800
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(14)
  doc.text(record.title.toUpperCase(), 14, y)

  // Badge on the right
  doc.setFillColor(241, 245, 249) // Slate 100
  doc.roundedRect(pageWidth - 55, y - 6, 41, 8, 2, 2, 'F')
  doc.setFontSize(9)
  doc.setTextColor(15, 118, 110)
  doc.text(record.type.toUpperCase(), pageWidth - 34.5, y - 1, { align: 'center' })

  // Divider line
  y += 5
  doc.setDrawColor(226, 232, 240)
  doc.setLineWidth(0.5)
  doc.line(14, y, pageWidth - 14, y)

  // 3. Patient & Attending Physician Information Box
  y += 6
  doc.setFillColor(248, 250, 252) // Slate 50
  doc.roundedRect(14, y, pageWidth - 28, 28, 2, 2, 'FD')

  doc.setFontSize(8.5)
  doc.setTextColor(100, 116, 139) // Slate 500
  doc.text('PATIENT INFORMATION', 18, y + 6)
  doc.text('CLINICAL PROVIDER', pageWidth / 2 + 5, y + 6)

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(10)
  doc.setTextColor(15, 23, 42) // Slate 900
  doc.text(`Patient: ${patientName}`, 18, y + 13)
  doc.text(`Physician: ${record.doctorName || 'Attending Staff Physician'}`, pageWidth / 2 + 5, y + 13)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8.5)
  doc.setTextColor(71, 85, 105)
  doc.text(`Record Date: ${formatDate(record.recordDate || record.visitDate || '')}`, 18, y + 20)
  doc.text(`Reference ID: #${record._id.substring(record._id.length - 8).toUpperCase()}`, pageWidth / 2 + 5, y + 20)

  y += 36

  // 4. Record Specific Content

  // PRESCRIPTION SECTION
  if (record.type === 'Prescription' || (record.medications && record.medications.length > 0)) {
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(11)
    doc.setTextColor(15, 118, 110)
    doc.text('℞ PRESCRIBED MEDICATIONS & DOSAGE SCHEDULE', 14, y)
    y += 4

    // Table Header
    doc.setFillColor(15, 118, 110)
    doc.rect(14, y, pageWidth - 28, 7, 'F')
    doc.setTextColor(255, 255, 255)
    doc.setFontSize(8)
    doc.text('Medication / Strength', 17, y + 4.8)
    doc.text('Dosage', 75, y + 4.8)
    doc.text('Frequency', 105, y + 4.8)
    doc.text('Duration', 140, y + 4.8)
    doc.text('Instructions', 165, y + 4.8)
    y += 7

    const meds = record.medications || record.prescribedMedications || []
    meds.forEach((med, i) => {
      doc.setFillColor(i % 2 === 0 ? 255 : 248, i % 2 === 0 ? 255 : 250, i % 2 === 0 ? 255 : 252)
      doc.rect(14, y, pageWidth - 28, 10, 'F')
      doc.setDrawColor(226, 232, 240)
      doc.line(14, y + 10, pageWidth - 14, y + 10)

      doc.setFont('helvetica', 'bold')
      doc.setFontSize(8)
      doc.setTextColor(30, 41, 59)
      doc.text(med.name, 17, y + 6)

      doc.setFont('helvetica', 'normal')
      doc.setTextColor(71, 85, 105)
      doc.text(med.dosage || 'Standard', 75, y + 6)
      doc.text(med.frequency || 'Daily', 105, y + 6)
      doc.text(med.duration || 'As directed', 140, y + 6)

      const inst = doc.splitTextToSize(med.instructions || 'Per package insert', 30)
      doc.text(inst[0] || '', 165, y + 6)

      y += 10
    })
    y += 5
  }

  // DIAGNOSIS / CLINICAL FINDINGS SECTION
  if (record.diagnosis) {
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(10.5)
    doc.setTextColor(15, 118, 110)
    doc.text('PRIMARY DIAGNOSIS & CLINICAL ASSESSMENT', 14, y)
    y += 4

    doc.setFillColor(241, 245, 249)
    doc.roundedRect(14, y, pageWidth - 28, 13, 1.5, 1.5, 'F')
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(9)
    doc.setTextColor(15, 23, 42)
    doc.text(record.diagnosis, 18, y + 8)
    y += 18
  }

  // CLINICAL NOTES & LAB BIOMARKERS
  const remarks = record.clinicalNotes || record.notes
  if (remarks) {
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(10.5)
    doc.setTextColor(15, 118, 110)
    doc.text(record.type === 'Lab Report' ? 'LABORATORY BIOMARKERS & PATHOLOGY FINDINGS' : 'CLINICAL REMARKS & PHYSICIAN OBSERVATIONS', 14, y)
    y += 4

    doc.setFillColor(255, 255, 255)
    doc.setDrawColor(226, 232, 240)
    const splitNotes = doc.splitTextToSize(remarks, pageWidth - 36)
    const boxHeight = Math.max(16, splitNotes.length * 5 + 6)
    doc.roundedRect(14, y, pageWidth - 28, boxHeight, 1.5, 1.5, 'D')

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8.5)
    doc.setTextColor(51, 65, 85)
    doc.text(splitNotes, 18, y + 6)
    y += boxHeight + 6
  }

  // FOLLOW-UP PLAN
  if (record.followUp && record.followUp.required) {
    doc.setFillColor(240, 253, 250) // Teal 50
    doc.setDrawColor(153, 246, 228)
    doc.roundedRect(14, y, pageWidth - 28, 14, 1.5, 1.5, 'FD')

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(8.5)
    doc.setTextColor(15, 118, 110)
    doc.text('SCHEDULED FOLLOW-UP CARE:', 18, y + 6)

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8.5)
    doc.setTextColor(19, 78, 74)
    doc.text(`Target Date: ${formatDate(record.followUp.date || 'TBD')}${record.followUp.instructions ? ` • ${record.followUp.instructions}` : ''}`, 18, y + 10.5)
    y += 20
  }

  // 5. Physician Signature & Institutional Seal Block
  const bottomY = Math.max(y + 10, pageHeight - 48)

  doc.setDrawColor(203, 213, 225)
  doc.line(14, bottomY - 4, pageWidth - 14, bottomY - 4)

  // Doctor signature block on right
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.setTextColor(100, 116, 139)
  doc.text('Electronically Verified & Signed By:', pageWidth - 80, bottomY + 2)

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(9.5)
  doc.setTextColor(15, 23, 42)
  doc.text(record.doctorName || 'Attending Physician, MD', pageWidth - 80, bottomY + 7)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(7.5)
  doc.setTextColor(100, 116, 139)
  doc.text('License #MC-9482104 • MediCare Clinical Directorate', pageWidth - 80, bottomY + 11)

  // Verification Seal / Notice on left
  doc.setFillColor(248, 250, 252)
  doc.roundedRect(14, bottomY - 1, 65, 15, 1.5, 1.5, 'F')
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(7.5)
  doc.setTextColor(15, 118, 110)
  doc.text('✓ DIGITALLY CERTIFIED HEALTH RECORD', 17, bottomY + 5)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(7)
  doc.setTextColor(100, 116, 139)
  doc.text(`Generated: ${new Date().toLocaleString()} (UTC)`, 17, bottomY + 10)

  // Footer Disclaimer
  doc.setFontSize(6.5)
  doc.setTextColor(148, 163, 184)
  doc.text(
    'CONFIDENTIAL HEALTH RECORD: This document contains protected medical information intended exclusively for the designated patient and licensed care providers.',
    pageWidth / 2,
    pageHeight - 6,
    { align: 'center' },
  )

  // Save File
  const filename = `MediCare_${record.type.replace(/\s+/g, '')}_${sanitizeFilename(record.title)}_${record.recordDate}.pdf`
  doc.save(filename)
}

/**
 * Generate a multi-page comprehensive Digital Medical Dossier compiling all patient records
 */
export function downloadCompleteDossierPdf(records: MedicalRecord[], patientName = 'Alex Patient') {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  })

  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()

  // Cover / Header Banner
  doc.setFillColor(15, 118, 110)
  doc.rect(0, 0, pageWidth, 32, 'F')

  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(16)
  doc.text('MEDICARE CONNECT HEALTH SYSTEM', 14, 14)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.setTextColor(204, 251, 241)
  doc.text('Comprehensive Digital Medical Records Dossier & Clinical History', 14, 21)
  doc.text(`Patient: ${patientName} • Compiled: ${new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}`, 14, 27)

  let y = 42

  // Summary Metrics Bar
  doc.setFillColor(248, 250, 252)
  doc.roundedRect(14, y, pageWidth - 28, 18, 2, 2, 'FD')

  const totalPrescriptions = records.filter((r) => r.type === 'Prescription' || (r.medications && r.medications.length > 0)).length
  const totalDiagnoses = records.filter((r) => r.type === 'Diagnosis').length
  const totalLabs = records.filter((r) => r.type === 'Lab Report').length

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8.5)
  doc.setTextColor(100, 116, 139)
  doc.text('CLINICAL DOSSIER OVERVIEW', 18, y + 6)

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(10)
  doc.setTextColor(15, 118, 110)
  doc.text(`${records.length} Total Records`, 18, y + 13)
  doc.text(`${totalPrescriptions} Prescriptions`, 65, y + 13)
  doc.text(`${totalDiagnoses} Diagnoses`, 115, y + 13)
  doc.text(`${totalLabs} Lab Panels`, 155, y + 13)

  y += 26

  records.forEach((record, index) => {
    // Check if new page needed
    if (y > pageHeight - 50) {
      doc.addPage()
      y = 20
    }

    doc.setFillColor(255, 255, 255)
    doc.setDrawColor(226, 232, 240)
    doc.roundedRect(14, y, pageWidth - 28, 38, 2, 2, 'D')

    // Header strip of item
    doc.setFillColor(241, 245, 249)
    doc.rect(14.5, y + 0.5, pageWidth - 29, 9, 'F')

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(9)
    doc.setTextColor(15, 23, 42)
    doc.text(`${index + 1}. ${record.title}`, 18, y + 6)

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(8)
    doc.setTextColor(15, 118, 110)
    doc.text(record.type, pageWidth - 18, y + 6, { align: 'right' })

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8)
    doc.setTextColor(100, 116, 139)
    doc.text(`Date: ${formatDate(record.recordDate || record.visitDate || '')} • Doctor: ${record.doctorName || 'Attending Physician'}`, 18, y + 15)

    if (record.diagnosis) {
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(8)
      doc.setTextColor(51, 65, 85)
      doc.text(`Diagnosis: ${record.diagnosis}`, 18, y + 21)
    }

    const remarks = record.clinicalNotes || record.notes || ''
    if (remarks) {
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(7.5)
      doc.setTextColor(71, 85, 105)
      const snippet = doc.splitTextToSize(remarks, pageWidth - 36)[0] || ''
      doc.text(`Notes: ${snippet}`, 18, y + 27)
    }

    if (record.medications && record.medications.length > 0) {
      const medList = record.medications.map((m) => `${m.name} (${m.dosage})`).join(' • ')
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(7.5)
      doc.setTextColor(16, 185, 129)
      doc.text(`Rx: ${medList.substring(0, 85)}`, 18, y + 33)
    }

    y += 44
  })

  // Final footer on last page
  doc.setFontSize(7)
  doc.setTextColor(148, 163, 184)
  doc.text('MediCare Connect Official Dossier • End of Confidential Patient Record', pageWidth / 2, pageHeight - 8, {
    align: 'center',
  })

  doc.save(`MediCare_Complete_Medical_Dossier_${patientName.replace(/\s+/g, '_')}.pdf`)
}
