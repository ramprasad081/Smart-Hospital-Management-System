import { useState } from 'react'
import {
  Stethoscope,
  Search,
  Clock,
  Briefcase,
  DollarSign,
  Calendar,
  AlertCircle,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  UserRound,
} from 'lucide-react'
import { useDoctors, useSpecializations } from '../hooks/useDoctors'
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '../components/ui/card'
import { Badge } from '../components/ui/badge'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { Skeleton } from '../components/ui/skeleton'
import { getErrorMessage } from '../lib/errorHandler'
import { BookAppointmentDialog } from '../components/appointments/BookAppointmentDialog'

export function DoctorDirectoryPage() {
  const [searchInput, setSearchInput] = useState('')
  const [selectedSpecialization, setSelectedSpecialization] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [bookingDoctor, setBookingDoctor] = useState<{
    id: string
    name: string
    specialization: string
    fee: number
  } | null>(null)

  const limit = 6

  // Fetch doctors with search, specialization, and pagination
  const { data, isLoading, isError, error, refetch, isFetching } = useDoctors({
    search: searchInput,
    specialization: selectedSpecialization,
    page: currentPage,
    limit,
    status: 'active', // Patients and directory users view active doctors
  })

  // Fetch specializations for filter options
  const { data: specializations = [] } = useSpecializations()

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchInput(e.target.value)
    setCurrentPage(1) // Reset to first page on search
  }

  const handleSpecializationSelect = (spec: string) => {
    setSelectedSpecialization(spec === selectedSpecialization ? '' : spec)
    setCurrentPage(1)
  }

  const handleClearFilters = () => {
    setSearchInput('')
    setSelectedSpecialization('')
    setCurrentPage(1)
  }

  return (
    <div className="space-y-6">
      {/* Directory Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl flex items-center gap-2">
            <Stethoscope className="size-7 text-teal-700" />
            Medical Specialists & Doctors
          </h1>
          <p className="text-sm text-muted-foreground">
            Find qualified physicians, view consultation fees, and check clinical availability
          </p>
        </div>
        <Badge variant="outline" className="w-fit text-teal-700 border-teal-200 bg-teal-50">
          {data?.pagination.total ?? 0} Specialists Available
        </Badge>
      </div>

      {/* Search and Filters Toolbar */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input
                placeholder="Search by doctor name or specialty..."
                value={searchInput}
                onChange={handleSearchChange}
                className="pl-9"
              />
            </div>
            {(searchInput || selectedSpecialization) && (
              <Button variant="ghost" size="sm" onClick={handleClearFilters}>
                Clear Filters
              </Button>
            )}
          </div>

          {/* Specialization Filter Pills */}
          <div className="flex items-center gap-1.5 flex-wrap pt-1 text-xs">
            <span className="text-muted-foreground font-medium mr-1">Specialty:</span>
            <button
              type="button"
              onClick={() => handleSpecializationSelect('')}
              className={`rounded-full px-2.5 py-1 transition-colors ${
                selectedSpecialization === ''
                  ? 'bg-teal-700 text-white font-medium'
                  : 'bg-muted hover:bg-muted/80 text-foreground'
              }`}
            >
              All
            </button>
            {specializations.map((spec) => (
              <button
                key={spec}
                type="button"
                onClick={() => handleSpecializationSelect(spec)}
                className={`rounded-full px-2.5 py-1 transition-colors ${
                  selectedSpecialization === spec
                    ? 'bg-teal-700 text-white font-medium'
                    : 'bg-muted hover:bg-muted/80 text-foreground'
                }`}
              >
                {spec}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Loading Skeletons */}
      {isLoading && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i} className="p-4 space-y-3">
              <div className="flex items-center gap-3">
                <Skeleton className="size-12 rounded-full" />
                <div className="space-y-1.5 flex-1">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-20" />
                </div>
              </div>
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-8 w-full" />
            </Card>
          ))}
        </div>
      )}

      {/* Error State */}
      {isError && (
        <Card className="border-destructive/40 bg-destructive/5">
          <CardContent className="flex flex-col items-center justify-center p-8 text-center space-y-3">
            <AlertCircle className="size-8 text-destructive" />
            <p className="font-medium text-destructive">
              {getErrorMessage(error, 'Failed to load doctors list')}
            </p>
            <Button variant="outline" size="sm" onClick={() => void refetch()} disabled={isFetching}>
              <RefreshCw className={`size-4 ${isFetching ? 'animate-spin' : ''}`} /> Try Again
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Empty State */}
      {!isLoading && !isError && data?.doctors.length === 0 && (
        <Card className="p-8 text-center space-y-3 border-dashed">
          <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-muted">
            <UserRound className="size-6 text-muted-foreground" />
          </div>
          <CardTitle className="text-base font-semibold">No doctors found</CardTitle>
          <CardDescription>
            {searchInput || selectedSpecialization
              ? 'No medical specialists matched your search criteria. Try clearing filters.'
              : 'There are currently no active doctor profiles registered.'}
          </CardDescription>
          {(searchInput || selectedSpecialization) && (
            <Button variant="outline" size="sm" onClick={handleClearFilters}>
              Reset Search & Filters
            </Button>
          )}
        </Card>
      )}

      {/* Doctor Cards Grid */}
      {!isLoading && !isError && data && data.doctors.length > 0 && (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {data.doctors.map((doctor) => (
            <Card key={doctor.id} className="flex flex-col justify-between hover:border-teal-300 transition-colors">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <CardTitle className="text-base font-bold">{doctor.name}</CardTitle>
                    <p className="text-xs font-medium text-teal-700 mt-0.5">
                      {doctor.specialization}
                    </p>
                  </div>
                  <Badge variant="secondary" className="text-xs font-semibold shrink-0">
                    {doctor.experience} yrs exp
                  </Badge>
                </div>
                <CardDescription className="line-clamp-2 text-xs pt-1">
                  {doctor.bio || 'General clinical consultation and patient diagnostics.'}
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-3 text-xs pt-0">
                {/* Qualifications */}
                <div className="flex flex-wrap gap-1">
                  {doctor.qualifications?.map((qual, idx) => (
                    <Badge key={idx} variant="outline" className="text-[10px] py-0 px-1.5 font-normal">
                      {qual}
                    </Badge>
                  ))}
                </div>

                <div className="space-y-1.5 rounded-md border border-border bg-muted/20 p-2.5 text-muted-foreground">
                  <div className="flex items-center gap-1.5 text-foreground font-medium">
                    <DollarSign className="size-3.5 text-teal-700 shrink-0" />
                    <span>Consultation Fee: ${doctor.consultationFee}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Clock className="size-3.5 shrink-0" />
                    <span>
                      {doctor.availability?.workingHours?.start} - {doctor.availability?.workingHours?.end}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Calendar className="size-3.5 shrink-0" />
                    <span className="line-clamp-1">
                      {doctor.availability?.days?.join(', ')}
                    </span>
                  </div>
                </div>
              </CardContent>

              <CardFooter className="pt-0">
                <Button
                  variant="default"
                  size="sm"
                  className="w-full text-xs"
                  onClick={() =>
                    setBookingDoctor({
                      id: doctor.id,
                      name: doctor.name,
                      specialization: doctor.specialization,
                      fee: doctor.consultationFee,
                    })
                  }
                >
                  <Briefcase className="size-3.5" />
                  Book Appointment
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      {/* Pagination Controls */}
      {!isLoading && !isError && data && data.pagination.totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-border pt-4">
          <p className="text-xs text-muted-foreground">
            Showing Page <strong>{data.pagination.page}</strong> of{' '}
            <strong>{data.pagination.totalPages}</strong> ({data.pagination.total} total)
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={!data.pagination.hasPrevPage || isFetching}
            >
              <ChevronLeft className="size-4" /> Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage((p) => p + 1)}
              disabled={!data.pagination.hasNextPage || isFetching}
            >
              Next <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Booking Dialog Modal */}
      <BookAppointmentDialog
        open={Boolean(bookingDoctor)}
        onOpenChange={(open) => !open && setBookingDoctor(null)}
        initialDoctorId={bookingDoctor?.id}
        initialDoctorName={bookingDoctor?.name}
        initialSpecialization={bookingDoctor?.specialization}
        initialConsultationFee={bookingDoctor?.fee}
      />
    </div>
  )
}

export default DoctorDirectoryPage
