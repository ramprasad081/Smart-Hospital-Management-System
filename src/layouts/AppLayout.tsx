import { Outlet } from 'react-router'
import SiteHeader from '../components/SiteHeader'
import { Separator } from '../components/ui/separator'

function AppLayout() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col justify-between">
      <div>
        <SiteHeader />
        <main className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8 sm:py-10">
          <Outlet />
        </main>
      </div>
      <div>
        <Separator />
        <footer className="mx-auto max-w-6xl px-5 py-4 sm:px-8 text-xs text-muted-foreground flex justify-between items-center">
          <span>MediCare Connect</span>
          <span>Hospital Operations</span>
        </footer>
      </div>
    </div>
  )
}

export default AppLayout
