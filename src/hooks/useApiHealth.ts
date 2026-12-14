import { useQuery } from '@tanstack/react-query'
import { getApiHealth } from '../services/healthService'

export function useApiHealth() {
  return useQuery({
    queryKey: ['api-health'],
    queryFn: getApiHealth,
    retry: false,
    staleTime: 30_000,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  })
}
