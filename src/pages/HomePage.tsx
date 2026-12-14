import {
  CircleAlert,
  CircleCheck,
  RefreshCw,
  Users,
  Bed,
  ArrowRight,
  Shield,
  Stethoscope,
  LogIn,
} from 'lucide-react'
import { Link } from 'react-router'
import { useApiHealth } from '../hooks/useApiHealth'
import { useAuth } from '../context/AuthContext'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card'
import { Badge } from '../components/ui/badge'
import { Button, buttonVariants } from '../components/ui/button'
import { Skeleton } from '../components/ui/skeleton'
import { useNavigate } from 'react-router'

function HomePage() {
  const navigate = useNavigate()
  const { data, isError, isPending, isFetching, refetch } = useApiHealth()
  const { user, isAuthenticated } = useAuth()

  const modules = [
    {
      title: 'Patient Portal',
      icon: Users,
      description: 'Appointments, health vitals, & care records',
      link: '/patient/dashboard',
      roles: 'Patient & Admin',
    },
    {
      title: 'Doctor Workspace',
      icon: Stethoscope,
      description: 'Consultation queue & clinical schedule',
      link: '/doctor/dashboard',
      roles: 'Doctor & Admin',
    },
    {
      title: 'Admin Console',
      icon: Shield,
      description: 'RBAC controls, user counts & staff setup',
      link: '/admin/dashboard',
      roles: 'Admin Only',
    },
    {
      title: 'Hospital Wards',
      icon: Bed,
      description: 'Bed occupancy & clinic allocation',
      link: '#',
      roles: 'Coming Soon',
    },
  ]

  return (
    <div className="space-y-8">
      {/* Hero Welcome / Auth Banner */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-border bg-gradient-to-r from-teal-500/10 via-background to-background p-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl text-foreground">
            MediCare Connect Hospital Portal
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Secure Role-Based Healthcare Operations & Patient Management
          </p>
        </div>
        <div>
          {isAuthenticated && user ? (
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="capitalize text-sm py-1 px-3">
                Logged in as {user.name} ({user.role})
              </Badge>
              <Link
                to={
                  user.role === 'admin'
                    ? '/admin/dashboard'
                    : user.role === 'doctor'
                      ? '/doctor/dashboard'
                      : '/patient/dashboard'
                }
                className={buttonVariants({ variant: 'default', size: 'sm' })}
              >
                Enter Portal <ArrowRight className="size-4" />
              </Link>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => isError ? navigate('/network-error') : navigate('/login')}
                disabled={isPending || isFetching}
              >
                <LogIn className="size-4" /> Sign In
              </Button>
              <Link
                to="/register"
                className={buttonVariants({ variant: 'default', size: 'sm' })}
              >
                Patient Register
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Role-Based Areas Navigation */}
      <div>
        <h2 className="text-lg font-semibold tracking-tight mb-3">Hospital Portals & RBAC Areas</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {modules.map((module) => {
            const Icon = module.icon
            return (
              <Card key={module.title} className="flex flex-col justify-between">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-base">{module.title}</span>
                    <Icon className="size-4 text-teal-700" />
                  </div>
                  <CardDescription className="text-xs">{module.description}</CardDescription>
                </CardHeader>
                <CardContent className="flex items-center justify-between pt-0">
                  <Badge variant="secondary" className="text-[11px]">
                    {module.roles}
                  </Badge>
                  {module.link !== '#' ? (
                    <Link
                      to={module.link}
                      className={buttonVariants({ variant: 'ghost', size: 'xs' })}
                    >
                      Open <ArrowRight className="size-3" />
                    </Link>
                  ) : (
                    <span className="text-[11px] text-muted-foreground">Module v0.2</span>
                  )}
                </CardContent>
              </Card>
            )
          })}
        </div>
      </div>

      {/* System Connectivity Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">System Connectivity & Health</CardTitle>
            <Button
              variant="outline"
              size="xs"
              onClick={() => void refetch()}
              disabled={isFetching}
            >
              <RefreshCw className={`size-3 ${isFetching ? 'animate-spin' : ''}`} />
              Check API
            </Button>
          </div>
          <CardDescription>Backend API & Authentication Microservice status</CardDescription>
        </CardHeader>
        <CardContent>
          {isPending ? (
            <div className="space-y-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-4 w-48" />
            </div>
          ) : data ? (
            <div className="flex items-center gap-2 text-sm text-teal-700">
              <CircleCheck className="size-4" />
              <span>Backend Online — {new Date(data.timestamp).toLocaleTimeString()}</span>
            </div>
          ) : isError ? (
            <div className="flex items-center gap-2 text-sm text-amber-700">
              <CircleAlert className="size-4" />
              <span>Backend API Offline (ensure node server is running on port 5000)</span>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  )
}

export default HomePage
