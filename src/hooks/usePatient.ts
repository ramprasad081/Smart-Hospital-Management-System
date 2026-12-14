import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { patientService } from '../services/patientService'
import type {
  UpdatePatientProfilePayload,
  CreateMedicalRecordPayload,
} from '../types/patient'

export function usePatientProfile() {
  return useQuery({
    queryKey: ['patientProfile'],
    queryFn: () => patientService.getProfile(),
  })
}

export function useUpdatePatientProfile() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: UpdatePatientProfilePayload) =>
      patientService.updateProfile(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['patientProfile'] })
      void queryClient.invalidateQueries({ queryKey: ['patientDashboard'] })
    },
  })
}

export function useMedicalRecords(type?: string) {
  return useQuery({
    queryKey: ['medicalRecords', type],
    queryFn: () => patientService.getMedicalRecords(type),
  })
}

export function useCreateMedicalRecord() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateMedicalRecordPayload) =>
      patientService.createMedicalRecord(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['medicalRecords'] })
      void queryClient.invalidateQueries({ queryKey: ['patientDashboard'] })
    },
  })
}
