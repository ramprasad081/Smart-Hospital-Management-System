import React, { useState, useEffect } from 'react'
import {
  User,
  Phone,
  Calendar,
  Droplet,
  Save,
  Edit2,
  X,
  CheckCircle2,
  AlertCircle,
  MapPin,
  HeartHandshake,
} from 'lucide-react'
import { usePatientProfile, useUpdatePatientProfile } from '../../hooks/usePatient'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../ui/card'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { Badge } from '../ui/badge'
import { Skeleton } from '../ui/skeleton'
import { getErrorMessage } from '../../lib/errorHandler'

export function PatientProfileCard() {
  const { data: profile, isLoading, isError, error, refetch } = usePatientProfile()
  const updateProfileMutation = useUpdatePatientProfile()

  const [isEditing, setIsEditing] = useState(false)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [dateOfBirth, setDateOfBirth] = useState('')
  const [bloodGroup, setBloodGroup] = useState('')
  const [address, setAddress] = useState('')
  const [emergencyName, setEmergencyName] = useState('')
  const [emergencyPhone, setEmergencyPhone] = useState('')
  const [emergencyRel, setEmergencyRel] = useState('')

  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  useEffect(() => {
    if (profile) {
      setName(profile.name || '')
      setPhone(profile.phone || '')
      setDateOfBirth(profile.dateOfBirth || '')
      setBloodGroup(profile.bloodGroup || '')
      setAddress(profile.address || '')
      setEmergencyName(profile.emergencyContact?.name || '')
      setEmergencyPhone(profile.emergencyContact?.phone || '')
      setEmergencyRel(profile.emergencyContact?.relationship || '')
    }
  }, [profile])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage(null)
    setSuccessMessage(null)

    if (!name.trim() || name.trim().length < 2) {
      setErrorMessage('Full name must be at least 2 characters.')
      return
    }

    try {
      await updateProfileMutation.mutateAsync({
        name: name.trim(),
        phone: phone.trim(),
        dateOfBirth,
        bloodGroup,
        address: address.trim(),
        emergencyContact: {
          name: emergencyName.trim(),
          phone: emergencyPhone.trim(),
          relationship: emergencyRel.trim(),
        },
      })
      setSuccessMessage('Profile details updated successfully!')
      setIsEditing(false)
      void refetch()
    } catch (err: unknown) {
      setErrorMessage(getErrorMessage(err, 'Failed to update profile.'))
    }
  }

  const handleCancel = () => {
    if (profile) {
      setName(profile.name || '')
      setPhone(profile.phone || '')
      setDateOfBirth(profile.dateOfBirth || '')
      setBloodGroup(profile.bloodGroup || '')
      setAddress(profile.address || '')
      setEmergencyName(profile.emergencyContact?.name || '')
      setEmergencyPhone(profile.emergencyContact?.phone || '')
      setEmergencyRel(profile.emergencyContact?.relationship || '')
    }
    setIsEditing(false)
    setErrorMessage(null)
  }

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-72" />
        </CardHeader>
        <CardContent className="space-y-3">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-20 w-full" />
        </CardContent>
      </Card>
    )
  }

  if (isError) {
    return (
      <Card className="border-destructive/30 bg-destructive/5">
        <CardContent className="p-4 text-center space-y-2">
          <p className="text-xs text-destructive">
            {getErrorMessage(error, 'Could not load patient profile details')}
          </p>
          <Button variant="outline" size="xs" onClick={() => void refetch()}>
            Retry
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <User className="size-5 text-teal-700" />
            <div>
              <CardTitle className="text-base font-bold">Personal Profile & Medical Info</CardTitle>
              <CardDescription>
                View and manage your registered contact and health credentials
              </CardDescription>
            </div>
          </div>
          {!isEditing ? (
            <Button
              variant="outline"
              size="xs"
              onClick={() => setIsEditing(true)}
              className="gap-1 text-xs"
            >
              <Edit2 className="size-3.5" /> Edit Profile
            </Button>
          ) : (
            <Button
              variant="ghost"
              size="xs"
              onClick={handleCancel}
              className="gap-1 text-xs text-muted-foreground"
            >
              <X className="size-3.5" /> Cancel
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {successMessage && (
          <div className="flex items-center gap-2 rounded-md border border-teal-200 bg-teal-50 p-2.5 text-xs text-teal-800">
            <CheckCircle2 className="size-4 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        {errorMessage && (
          <div className="flex items-center gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-2.5 text-xs text-destructive">
            <AlertCircle className="size-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {!isEditing ? (
          <div className="grid gap-3 sm:grid-cols-2 text-xs">
            <div className="space-y-1">
              <span className="text-muted-foreground font-medium">Full Name</span>
              <p className="font-semibold text-foreground text-sm">{profile?.name}</p>
            </div>

            <div className="space-y-1">
              <span className="text-muted-foreground font-medium">Email Address</span>
              <p className="font-semibold text-foreground text-sm flex items-center gap-1.5">
                {profile?.email}
                <Badge variant="secondary" className="text-[10px] py-0 px-1.5">
                  Verified
                </Badge>
              </p>
            </div>

            <div className="space-y-1">
              <span className="text-muted-foreground font-medium flex items-center gap-1">
                <Phone className="size-3" /> Contact Phone
              </span>
              <p className="font-medium text-foreground">
                {profile?.phone || <span className="italic text-muted-foreground">Not provided</span>}
              </p>
            </div>

            <div className="space-y-1">
              <span className="text-muted-foreground font-medium flex items-center gap-1">
                <Calendar className="size-3" /> Date of Birth
              </span>
              <p className="font-medium text-foreground">
                {profile?.dateOfBirth || <span className="italic text-muted-foreground">Not provided</span>}
              </p>
            </div>

            <div className="space-y-1">
              <span className="text-muted-foreground font-medium flex items-center gap-1">
                <Droplet className="size-3 text-red-600" /> Blood Group
              </span>
              <p className="font-medium text-foreground">
                {profile?.bloodGroup ? (
                  <Badge variant="outline" className="border-red-200 bg-red-50 text-red-700">
                    {profile.bloodGroup}
                  </Badge>
                ) : (
                  <span className="italic text-muted-foreground">Not recorded</span>
                )}
              </p>
            </div>

            <div className="space-y-1">
              <span className="text-muted-foreground font-medium flex items-center gap-1">
                <MapPin className="size-3" /> Residential Address
              </span>
              <p className="font-medium text-foreground">
                {profile?.address || <span className="italic text-muted-foreground">Not provided</span>}
              </p>
            </div>

            <div className="sm:col-span-2 pt-2 border-t border-border/60">
              <span className="text-muted-foreground font-medium flex items-center gap-1 mb-1">
                <HeartHandshake className="size-3 text-teal-700" /> Emergency Contact
              </span>
              {profile?.emergencyContact?.name ? (
                <div className="rounded-md bg-muted/40 p-2.5 text-[11px] flex flex-wrap gap-4">
                  <span><strong>Name:</strong> {profile.emergencyContact.name}</span>
                  <span><strong>Relationship:</strong> {profile.emergencyContact.relationship || 'Next of kin'}</span>
                  <span><strong>Phone:</strong> {profile.emergencyContact.phone}</span>
                </div>
              ) : (
                <p className="text-xs italic text-muted-foreground">No emergency contact on file.</p>
              )}
            </div>
          </div>
        ) : (
          <form onSubmit={handleSave} className="space-y-3.5">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Full Name</label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your full legal name"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold">Contact Phone</label>
                <Input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+1 (555) 012-3456"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold">Date of Birth</label>
                <Input
                  type="date"
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold">Blood Group</label>
                <select
                  value={bloodGroup}
                  onChange={(e) => setBloodGroup(e.target.value)}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-xs shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="">Unknown / Select Blood Group</option>
                  <option value="A+">A+</option>
                  <option value="A-">A-</option>
                  <option value="B+">B+</option>
                  <option value="B-">B-</option>
                  <option value="AB+">AB+</option>
                  <option value="AB-">AB-</option>
                  <option value="O+">O+</option>
                  <option value="O-">O-</option>
                </select>
              </div>

              <div className="sm:col-span-2 space-y-1">
                <label className="text-xs font-semibold">Residential Address</label>
                <Input
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Street, City, State, ZIP"
                />
              </div>

              {/* Emergency Contact Sub-form */}
              <div className="sm:col-span-2 pt-2 border-t border-border">
                <span className="text-xs font-semibold text-foreground block mb-2">
                  Emergency Contact Information
                </span>
                <div className="grid gap-2.5 sm:grid-cols-3">
                  <Input
                    placeholder="Contact Name"
                    value={emergencyName}
                    onChange={(e) => setEmergencyName(e.target.value)}
                    className="text-xs"
                  />
                  <Input
                    placeholder="Relationship (e.g. Spouse, Parent)"
                    value={emergencyRel}
                    onChange={(e) => setEmergencyRel(e.target.value)}
                    className="text-xs"
                  />
                  <Input
                    placeholder="Emergency Phone"
                    value={emergencyPhone}
                    onChange={(e) => setEmergencyPhone(e.target.value)}
                    className="text-xs"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleCancel}
                disabled={updateProfileMutation.isPending}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={updateProfileMutation.isPending}
                className="gap-1.5"
              >
                <Save className="size-3.5" />
                {updateProfileMutation.isPending ? 'Saving...' : 'Save Profile Details'}
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  )
}

export default PatientProfileCard
