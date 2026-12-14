import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  adminService,
  type AdminUserQueryParams,
  type AdminAppointmentQueryParams,
} from '../services/adminService'

export function useAdminUsers(params: AdminUserQueryParams = {}) {
  return useQuery({
    queryKey: ['adminUsers', params],
    queryFn: () => adminService.getUsers(params),
  })
}

export function useToggleUserStatus() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ userId, isActive }: { userId: string; isActive: boolean }) =>
      adminService.toggleUserStatus(userId, isActive),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['adminUsers'] })
      void queryClient.invalidateQueries({ queryKey: ['adminDashboard'] })
      void queryClient.invalidateQueries({ queryKey: ['doctors'] })
    },
  })
}

export function useProvisionUser() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: { name: string; email: string; password: string; role: string }) =>
      adminService.provisionUser(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['adminUsers'] })
      void queryClient.invalidateQueries({ queryKey: ['adminDashboard'] })
      void queryClient.invalidateQueries({ queryKey: ['doctors'] })
    },
  })
}

export function useAdminAppointments(params: AdminAppointmentQueryParams = {}) {
  return useQuery({
    queryKey: ['adminAppointments', params],
    queryFn: () => adminService.getAppointments(params),
  })
}

export function useAdminCancelAppointment() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      appointmentId,
      reason,
    }: {
      appointmentId: string
      reason?: string
    }) => adminService.cancelAppointment(appointmentId, reason),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['adminAppointments'] })
      void queryClient.invalidateQueries({ queryKey: ['adminDashboard'] })
      void queryClient.invalidateQueries({ queryKey: ['appointments'] })
    },
  })
}

export function useAdminRevenue(range: string = 'all') {
  return useQuery({
    queryKey: ['adminRevenue', range],
    queryFn: () => adminService.getRevenueReports(range),
  })
}
