import { HeartPulse, LogOut, User as UserIcon, Shield, Stethoscope, Search, Calendar, Bell } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { Badge } from './ui/badge'
import { Button, buttonVariants } from './ui/button'
import { useAuth } from '../context/AuthContext'
import { useApiHealth } from '../hooks/useApiHealth'
import { useUnreadNotificationsCount } from '../hooks/useNotifications'

function SiteHeader() {
  const { user, isAuthenticated, logout } = useAuth()
  const navigate = useNavigate()
  const { isError, isPending, isFetching } = useApiHealth()
  const { data: unreadNotificationsCount = 0 } = useUnreadNotificationsCount()

  const openSignIn = () => {
    navigate(isError ? '/network-error' : '/login')
  }

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  const getRoleBadgeVariant = (role: string) => {
    switch (role) {
      case 'admin':
        return 'border-purple-300 text-purple-700 bg-purple-50'
      case 'doctor':
        return 'border-blue-300 text-blue-700 bg-blue-50'
      default:
        return 'border-teal-300 text-teal-700 bg-teal-50'
    }
  }

  return (
    <header className="border-b border-border bg-background">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3.5 sm:px-8">
        <div className="flex items-center gap-6">
          <Link
            aria-label="MediCare Connect home"
            className="flex items-center gap-2 font-bold tracking-tight text-foreground"
            to="/"
          >
            <HeartPulse aria-hidden="true" className="size-6 text-teal-700" />
            <span className="text-lg">MediCare Connect</span>
            <Badge variant="secondary" className="text-[10px] hidden sm:inline-flex">
              v0.1
            </Badge>
          </Link>

          {/* Navigation Links if authenticated */}
          {isAuthenticated && user && (
            <nav className="hidden md:flex items-center gap-3 text-sm font-medium">
              <Link
                to="/appointments"
                className="flex items-center gap-1 text-indigo-700 hover:text-indigo-900 font-semibold transition-colors"
              >
                <Calendar className="size-3.5" />
                Appointments
              </Link>
              <Link
                to="/doctors"
                className="flex items-center gap-1 text-muted-foreground hover:text-foreground transition-colors"
              >
                <Search className="size-3.5" />
                Find Doctors
              </Link>
              {user.role === 'patient' && (
                <>
                  <Link
                    to="/patient/dashboard"
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Patient Area
                  </Link>
                  <Link
                    to="/patient/medical-records"
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Medical Records
                  </Link>
                </>
              )}
              {user.role === 'doctor' && (
                <Link
                  to="/doctor/dashboard"
                  className="flex items-center gap-1 text-muted-foreground hover:text-foreground transition-colors"
                >
                  <Stethoscope className="size-3.5" />
                  Doctor Workspace
                </Link>
              )}
              {user.role === 'admin' && (
                <Link
                  to="/admin/dashboard"
                  className="flex items-center gap-1 text-purple-700 hover:text-purple-900 transition-colors font-semibold"
                >
                  <Shield className="size-3.5" />
                  Admin Console
                </Link>
              )}
            </nav>
          )}
        </div>

        <div className="flex items-center gap-3">
          {isAuthenticated && user ? (
            <div className="flex items-center gap-3">
              <div className="hidden sm:flex flex-col text-right">
                <span className="text-xs font-semibold leading-none">{user.name}</span>
                <span className="text-[10px] text-muted-foreground">{user.email}</span>
              </div>
              <Badge variant="outline" className={`capitalize text-xs font-medium ${getRoleBadgeVariant(user.role)}`}>
                {user.role}
              </Badge>
              <Link
                to="/notifications"
                className="relative p-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 transition-colors"
                title="Notifications"
                aria-label="Notifications"
              >
                <Bell className="size-4" />
                {unreadNotificationsCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center">
                    {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
                  </span>
                )}
              </Link>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLogout}
                className="gap-1 text-muted-foreground hover:text-destructive"
                title="Sign out of MediCare Connect"
              >
                <LogOut className="size-4" />
                <span className="hidden sm:inline">Logout</span>
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={openSignIn}
                disabled={isPending || isFetching}
              >
                <UserIcon className="size-4" />
                <span>Sign In</span>
              </Button>
              <Link
                to="/register"
                className={buttonVariants({ variant: 'default', size: 'sm' })}
              >
                Register
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}

export default SiteHeader
