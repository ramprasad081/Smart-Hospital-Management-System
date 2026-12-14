import { CircleAlert, RefreshCw } from 'lucide-react'
import { useNavigate } from 'react-router'
import { Button } from '../components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card'
import { useApiHealth } from '../hooks/useApiHealth'

export default function NetworkErrorPage() {
  const navigate = useNavigate()
  const { refetch, isFetching } = useApiHealth()

  const handleRetry = async () => {
    const result = await refetch()
    if (result.isSuccess) {
      navigate('/login', { replace: true })
    }
  }

  return (
    <div className="mx-auto max-w-md py-12">
      <Card className="border-amber-300">
        <CardHeader className="text-center">
          <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-full bg-amber-50 text-amber-700">
            <CircleAlert className="size-6" />
          </div>
          <CardTitle className="text-2xl">Network Error</CardTitle>
          <CardDescription>
            Unable to connect to the MediCare server. Please start the backend server and try again.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button className="w-full" onClick={() => void handleRetry()} disabled={isFetching}>
            <RefreshCw className={`size-4 ${isFetching ? 'animate-spin' : ''}`} />
            {isFetching ? 'Checking connection...' : 'Try Again'}
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
