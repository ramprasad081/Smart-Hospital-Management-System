import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { departmentService } from '../services/departmentService'
import type {
  CreateDepartmentPayload,
  UpdateDepartmentPayload,
} from '../types/department'

export function useDepartments() {
  return useQuery({
    queryKey: ['departments'],
    queryFn: () => departmentService.getDepartments(),
  })
}

export function useCreateDepartment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateDepartmentPayload) =>
      departmentService.createDepartment(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['departments'] })
      void queryClient.invalidateQueries({ queryKey: ['adminDashboard'] })
      void queryClient.invalidateQueries({ queryKey: ['specializations'] })
    },
  })
}

export function useUpdateDepartment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateDepartmentPayload }) =>
      departmentService.updateDepartment(id, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['departments'] })
      void queryClient.invalidateQueries({ queryKey: ['adminDashboard'] })
      void queryClient.invalidateQueries({ queryKey: ['specializations'] })
    },
  })
}

export function useDeleteDepartment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => departmentService.deleteDepartment(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['departments'] })
      void queryClient.invalidateQueries({ queryKey: ['adminDashboard'] })
      void queryClient.invalidateQueries({ queryKey: ['specializations'] })
    },
  })
}
