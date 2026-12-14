import React, { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router'
import { LogIn, AlertCircle, ShieldCheck } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '../components/ui/card'
import { Input } from '../components/ui/input'
import { Button } from '../components/ui/button'
import { getErrorMessage } from '../lib/errorHandler'

export function LoginPage() {
  const { login, isAuthenticated, user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Redirect target if redirected from a protected route
  const from = (location.state as { from?: { pathname: string } })?.from?.pathname

  // Helper to determine role-based home redirect
  const getRoleDashboard = (role: string) => {
    switch (role) {
      case 'doctor':
        return '/doctor/dashboard'
      case 'admin':
        return '/admin/dashboard'
      default:
        return '/patient/dashboard'
    }
  }

  // If already authenticated, redirect
  React.useEffect(() => {
    if (isAuthenticated && user) {
      navigate(from || getRoleDashboard(user.role), { replace: true })
    }
  }, [isAuthenticated, user, navigate, from])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage(null)

    if (!email.trim() || !password) {
      setErrorMessage('Please enter both your email address and password.')
      return
    }

    try {
      setIsSubmitting(true)
      const loggedInUser = await login({ email: email.trim(), password })
      navigate(from || getRoleDashboard(loggedInUser.role), { replace: true })
    } catch (err: unknown) {
      setErrorMessage(getErrorMessage(err, 'Login failed. Please verify your credentials.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  // Pre-fill demo accounts for fast verification
  const fillCredentials = (role: 'patient' | 'doctor' | 'admin') => {
    setErrorMessage(null)
    if (role === 'patient') {
      setEmail('patient@medicare.local')
      setPassword('PatientPassword123!')
    } else if (role === 'doctor') {
      setEmail('doctor@medicare.local')
      setPassword('DoctorPassword123!')
    } else {
      setEmail('admin@medicare.local')
      setPassword('AdminPassword123!')
    }
  }

  return (
    <div className="mx-auto max-w-md py-6 sm:py-12">
      <Card>
        <CardHeader className="space-y-1 text-center">
          <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-full bg-teal-50 text-teal-700 dark:bg-teal-950 dark:text-teal-300">
            <LogIn className="size-6" />
          </div>
          <CardTitle className="text-2xl font-bold">Sign In</CardTitle>
          <CardDescription>
            Enter your credentials to access your MediCare Connect account
          </CardDescription>
        </CardHeader>

        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            {errorMessage && (
              <div
                role="alert"
                className="flex items-center gap-2.5 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
              >
                <AlertCircle className="size-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="email" className="text-sm font-medium">
                Email Address
              </label>
              <div className="relative">
                <Input
                  id="email"
                  type="email"
                  placeholder="name@example.com"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={isSubmitting}
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="password" className="text-sm font-medium">
                Password
              </label>
              <div className="relative">
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={isSubmitting}
                  required
                />
              </div>
            </div>

            {/* Quick Demo Credentials Bar */}
            <div className="rounded-md border border-dashed border-border p-3 text-xs">
              <div className="flex items-center gap-1.5 font-medium text-muted-foreground mb-2">
                <ShieldCheck className="size-3.5 text-teal-600" />
                <span>Quick Test Credentials:</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={() => fillCredentials('patient')}
                  disabled={isSubmitting}
                >
                  Patient Demo
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={() => fillCredentials('doctor')}
                  disabled={isSubmitting}
                >
                  Doctor Demo
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={() => fillCredentials('admin')}
                  disabled={isSubmitting}
                >
                  Admin Demo
                </Button>
              </div>
            </div>
          </CardContent>

          <CardFooter className="flex flex-col gap-3">
            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? (
                <span className="flex items-center gap-2">
                  <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  Signing in...
                </span>
              ) : (
                'Sign In'
              )}
            </Button>

            <p className="text-center text-xs text-muted-foreground">
              Don't have a patient account?{' '}
              <Link to="/register" className="font-semibold text-teal-700 underline hover:text-teal-800">
                Register as Patient
              </Link>
            </p>
          </CardFooter>
        </form>
      </Card>
    </div>
  )
}

export default LoginPage
