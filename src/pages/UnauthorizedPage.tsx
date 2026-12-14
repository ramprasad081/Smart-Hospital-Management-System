import { ShieldAlert, ArrowLeft, Home } from 'lucide-react'
import { Link } from 'react-router'
import { useAuth } from '../context/AuthContext'
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '../components/ui/card'
import { buttonVariants } from '../components/ui/button'
import { Badge } from '../components/ui/badge'

export function UnauthorizedPage() {
  const { user } = useAuth()

  const getDashboardLink = () => {
    switch (user?.role) {
      case 'doctor':
        return '/doctor/dashboard'
      case 'admin':
        return '/admin/dashboard'
      default:
        return '/patient/dashboard'
    }
  }

  return (
    <div className="mx-auto max-w-md py-12">
      <Card className="text-center">
        <CardHeader className="space-y-2">
          <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <ShieldAlert className="size-8" />
          </div>
          <CardTitle className="text-2xl font-bold">Access Restricted</CardTitle>
          <CardDescription>
            You do not have the required permissions to access this clinical or administrative area.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="rounded-md border border-border bg-muted/40 p-3 text-sm">
            <span className="text-muted-foreground">Your active role is: </span>
            <Badge variant="outline" className="capitalize font-semibold ml-1">
              {user?.role || 'Guest'}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            If you believe this is an administrative error, please contact your MediCare Connect system administrator.
          </p>
        </CardContent>
        <CardFooter className="flex flex-col gap-2 sm:flex-row justify-center">
          <Link to="/" className={buttonVariants({ variant: 'outline' })}>
            <Home className="size-4" />
            Home
          </Link>
          {user && (
            <Link to={getDashboardLink()} className={buttonVariants({ variant: 'default' })}>
              <ArrowLeft className="size-4" />
              Go to My Dashboard
            </Link>
          )}
        </CardFooter>
      </Card>
    </div>
  )
}

export default UnauthorizedPage
