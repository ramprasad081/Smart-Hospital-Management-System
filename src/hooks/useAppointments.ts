import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { appointmentService } from '../services/appointmentService'
import type {
  AppointmentFilters,
  CreateAppointmentPayload,
  RescheduleAppointmentPayload,
  UpdateAppointmentStatusPayload,
} from '../types/appointment'

export function useMyAppointments(filters: AppointmentFilters = {}) {
  return useQuery({
    queryKey: ['myAppointments', filters],
    queryFn: () => appointmentService.getMyAppointments(filters),
  })
}

export function useAvailableSlots(doctorId: string, date: string) {
  return useQuery({
    queryKey: ['availableSlots', doctorId, date],
    queryFn: () => appointmentService.getAvailableSlots(doctorId, date),
    enabled: Boolean(doctorId && date && /^\d{4}-\d{2}-\d{2}$/.test(date)),
  })
}

export function useCreateAppointment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateAppointmentPayload) =>
      appointmentService.createAppointment(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['myAppointments'] })
      void queryClient.invalidateQueries({ queryKey: ['availableSlots'] })
      void queryClient.invalidateQueries({ queryKey: ['patientDashboard'] })
      void queryClient.invalidateQueries({ queryKey: ['doctorDashboard'] })
    },
  })
}

export function useUpdateAppointmentStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateAppointmentStatusPayload }) =>
      appointmentService.updateAppointmentStatus(id, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['myAppointments'] })
      void queryClient.invalidateQueries({ queryKey: ['availableSlots'] })
      void queryClient.invalidateQueries({ queryKey: ['patientDashboard'] })
      void queryClient.invalidateQueries({ queryKey: ['doctorDashboard'] })
    },
  })
}

export function useRescheduleAppointment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: RescheduleAppointmentPayload }) =>
      appointmentService.rescheduleAppointment(id, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['myAppointments'] })
      void queryClient.invalidateQueries({ queryKey: ['availableSlots'] })
      void queryClient.invalidateQueries({ queryKey: ['patientDashboard'] })
      void queryClient.invalidateQueries({ queryKey: ['doctorDashboard'] })
    },
  })
}

export function useCancelAppointment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, notes }: { id: string; notes?: string }) =>
      appointmentService.cancelAppointment(id, notes),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['myAppointments'] })
      void queryClient.invalidateQueries({ queryKey: ['availableSlots'] })
      void queryClient.invalidateQueries({ queryKey: ['patientDashboard'] })
      void queryClient.invalidateQueries({ queryKey: ['doctorDashboard'] })
    },
  })
}
