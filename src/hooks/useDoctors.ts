import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { doctorService } from '../services/doctorService'
import type {
  DoctorFilters,
  CreateDoctorPayload,
  UpdateDoctorPayload,
  DoctorSelfUpdatePayload,
} from '../types/doctor'

export function useDoctors(filters: DoctorFilters = {}) {
  return useQuery({
    queryKey: ['doctors', filters],
    queryFn: () => doctorService.getDoctors(filters),
  })
}

export function useSpecializations() {
  return useQuery({
    queryKey: ['specializations'],
    queryFn: () => doctorService.getSpecializations(),
    staleTime: 5 * 60 * 1000,
  })
}

export function useDoctor(id: string) {
  return useQuery({
    queryKey: ['doctor', id],
    queryFn: () => doctorService.getDoctorById(id),
    enabled: Boolean(id),
  })
}

export function useMyDoctorProfile() {
  return useQuery({
    queryKey: ['myDoctorProfile'],
    queryFn: () => doctorService.getMyDoctorProfile(),
  })
}

export function useCreateDoctor() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateDoctorPayload) => doctorService.createDoctor(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['doctors'] })
      void queryClient.invalidateQueries({ queryKey: ['specializations'] })
      void queryClient.invalidateQueries({ queryKey: ['adminDashboard'] })
    },
  })
}

export function useUpdateDoctor() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateDoctorPayload }) =>
      doctorService.updateDoctor(id, payload),
    onSuccess: (_data, { id }) => {
      void queryClient.invalidateQueries({ queryKey: ['doctors'] })
      void queryClient.invalidateQueries({ queryKey: ['doctor', id] })
    },
  })
}

export function useToggleDoctorStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive?: boolean }) =>
      doctorService.toggleDoctorStatus(id, isActive),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['doctors'] })
      void queryClient.invalidateQueries({ queryKey: ['adminDashboard'] })
    },
  })
}

export function useUpdateMyDoctorProfile() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: DoctorSelfUpdatePayload) =>
      doctorService.updateMyDoctorProfile(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['myDoctorProfile'] })
      void queryClient.invalidateQueries({ queryKey: ['doctors'] })
    },
  })
}

export function useDoctorPatients() {
  return useQuery({
    queryKey: ['doctorPatients'],
    queryFn: () => doctorService.getAuthorizedPatients(),
  })
}

export function useDoctorPatientRecords(patientId: string) {
  return useQuery({
    queryKey: ['doctorPatientRecords', patientId],
    queryFn: () => doctorService.getPatientRecords(patientId),
    enabled: Boolean(patientId),
  })
}

export function useCreatePatientRecord() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ patientId, payload }: { patientId: string; payload: any }) =>
      doctorService.createPatientRecord(patientId, payload),
    onSuccess: (_data, { patientId }) => {
      void queryClient.invalidateQueries({ queryKey: ['doctorPatientRecords', patientId] })
      void queryClient.invalidateQueries({ queryKey: ['medicalRecords'] })
      void queryClient.invalidateQueries({ queryKey: ['doctorPatients'] })
    },
  })
}

export function useUpdatePatientRecord() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ recordId, payload }: { recordId: string; payload: any }) =>
      doctorService.updatePatientRecord(recordId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['doctorPatientRecords'] })
      void queryClient.invalidateQueries({ queryKey: ['medicalRecords'] })
    },
  })
}

