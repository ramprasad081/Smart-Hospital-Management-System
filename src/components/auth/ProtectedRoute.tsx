import React from 'react'
import { Navigate, useLocation, Outlet } from 'react-router'
import { useAuth } from '../../context/AuthContext'
import type { UserRole } from '../../types/auth'
import { Skeleton } from '../ui/skeleton'
import { useApiHealth } from '../../hooks/useApiHealth'
import NetworkErrorPage from '../../pages/NetworkErrorPage'

interface ProtectedRouteProps {
  allowedRoles?: UserRole[]
  children?: React.ReactNode
}

export function ProtectedRoute({ allowedRoles, children }: ProtectedRouteProps) {
  const { user, isAuthenticated, isLoading } = useAuth()
  const location = useLocation()
  const { data: apiHealth, isPending: isHealthPending, isError: isHealthError } = useApiHealth()

  if (isLoading) {
    return (
      <div className="space-y-4 py-8">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    )
  }

  if (!isAuthenticated || !user) {
    if (!isHealthPending && isHealthError) {
      return <NetworkErrorPage />
    }
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  if (isHealthPending) {
    return (
      <div className="space-y-4 py-8">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    )
  }

  if (isHealthError || !apiHealth) {
    return <NetworkErrorPage />
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/unauthorized" state={{ attemptedRole: user.role }} replace />
  }

  return children ? <>{children}</> : <Outlet />
}

export default ProtectedRoute
