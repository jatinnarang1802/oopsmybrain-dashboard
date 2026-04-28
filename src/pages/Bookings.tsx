import { useEffect, useMemo, useState } from 'react'
import { api } from '@/lib/api'
import { useAuthStore } from '@/store/useAuthStore'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination'
import { Skeleton } from '@/components/ui/skeleton'
import { AlertCircle, CalendarClock, Clock, Loader2, RefreshCw, Video } from 'lucide-react'
import { toast } from 'sonner'
import { formatIstDateTime, formatIstTime, localDateTimeToIso } from '@/lib/date'

interface Appointment {
  id: string
  clientId: string
  therapistId: string
  availabilityId: string | null
  startAt: string
  endAt: string
  mode: string
  status: string
  notes: string | null
  paymentExpiresAt: string | null
  createdAt: string
  updatedAt: string
}

interface AppointmentRecord {
  appointment: Appointment
  therapist?: {
    id: string
    userId?: string
    name: string
    email: string
  }
  client?: {
    id: string
    name: string
    email: string
  }
}

interface Availability {
  id: string
  therapistId: string
  weekday: number
  startTime: string
  endTime: string
  slotDurationMinutes: number
  mode: string
  isActive: boolean
}

interface UnavailableSlot {
  id: string
  therapistId: string
  startAt: string
  endAt: string
  reason: string | null
}

interface TherapistOption {
  id: string
  name: string
  email: string
  user?: {
    name: string
    email: string
  }
}

const weekdayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const appointmentStatuses = ['PENDING_PAYMENT', 'CONFIRMED', 'CANCELLED', 'COMPLETED', 'EXPIRED']
const consultationModes = ['ONLINE', 'OFFLINE', 'BOTH']

const statusVariant = (status: string) => {
  if (status === 'CONFIRMED' || status === 'COMPLETED') return 'bg-emerald-100 text-emerald-700 hover:bg-emerald-100'
  if (status === 'PENDING_PAYMENT') return 'bg-orange-100 text-orange-700 hover:bg-orange-100'
  if (status === 'CANCELLED' || status === 'EXPIRED') return 'bg-red-100 text-red-700 hover:bg-red-100'
  return 'bg-muted text-muted-foreground hover:bg-muted'
}

const asRecord = (item: Appointment | AppointmentRecord): AppointmentRecord => {
  if ('appointment' in item) return item as AppointmentRecord
  return { appointment: item as Appointment }
}

export function Bookings() {
  const { user } = useAuthStore()
  const isTherapist = user?.role === 'THERAPIST'
  const isSuperAdmin = user?.role === 'SUPER_ADMIN'
  const [records, setRecords] = useState<AppointmentRecord[]>([])
  const [therapists, setTherapists] = useState<TherapistOption[]>([])
  const [availability, setAvailability] = useState<Availability[]>([])
  const [unavailableSlots, setUnavailableSlots] = useState<UnavailableSlot[]>([])
  const [loading, setLoading] = useState(true)
  const [currentPage, setCurrentPage] = useState(1)
  const ITEMS_PER_PAGE = 10
  const [filters, setFilters] = useState({
    therapistId: 'all',
    status: 'all',
    dateFrom: '',
    dateTo: '',
    sortBy: 'startAt',
    sortOrder: 'desc',
  })
  const [availabilityForm, setAvailabilityForm] = useState({
    weekday: '1',
    startTime: '09:00',
    endTime: '17:00',
    slotDurationMinutes: '60',
    mode: 'ONLINE',
  })
  const [unavailableForm, setUnavailableForm] = useState({
    startAt: '',
    endAt: '',
    reason: '',
  })
  const [submittingAvailability, setSubmittingAvailability] = useState(false)
  const [submittingUnavailable, setSubmittingUnavailable] = useState(false)

  const fetchBookings = async () => {
    setLoading(true)
    try {
      if (isTherapist) {
        const [appointmentsRes, availabilityRes, unavailableRes] = await Promise.all([
          api.get('/therapists/me/appointments'),
          api.get('/therapists/me/availability'),
          api.get('/therapists/me/unavailable-slots'),
        ])
        // Backend now returns { appointment, client } for each item
        const raw = appointmentsRes.data as Array<AppointmentRecord | Appointment>
        setRecords(raw.map(asRecord))
        setAvailability(availabilityRes.data)
        setUnavailableSlots(unavailableRes.data)
        return
      }

      if (isSuperAdmin) {
        const params = new URLSearchParams()
        if (filters.therapistId !== 'all') params.set('therapistId', filters.therapistId)
        if (filters.status !== 'all') params.set('status', filters.status)
        if (filters.dateFrom) params.set('dateFrom', filters.dateFrom)
        if (filters.dateTo) params.set('dateTo', filters.dateTo)
        params.set('sortBy', filters.sortBy)
        params.set('sortOrder', filters.sortOrder)

        const [appointmentsRes, therapistsRes] = await Promise.all([
          api.get(`/appointments?${params.toString()}`),
          api.get('/therapists'),
        ])
        setRecords((appointmentsRes.data as Array<Appointment | AppointmentRecord>).map(asRecord))
        setTherapists(therapistsRes.data)
        setAvailability([])
        setUnavailableSlots([])
      }
    } catch {
      toast.error('Failed to load bookings.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchBookings()
    setCurrentPage(1)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSuperAdmin, isTherapist, filters.therapistId, filters.status, filters.dateFrom, filters.dateTo, filters.sortBy, filters.sortOrder])

  const appointments = records.map((record) => record.appointment)
  const upcomingCount = useMemo(
    () => appointments.filter((appointment) => new Date(appointment.startAt) >= new Date()).length,
    [appointments]
  )

  const confirmedCount = appointments.filter((appointment) => appointment.status === 'CONFIRMED').length

  const createAvailability = async (event: React.FormEvent) => {
    event.preventDefault()
    setSubmittingAvailability(true)
    try {
      await api.post('/therapists/me/availability', {
        weekday: Number(availabilityForm.weekday),
        startTime: availabilityForm.startTime,
        endTime: availabilityForm.endTime,
        slotDurationMinutes: Number(availabilityForm.slotDurationMinutes),
        mode: availabilityForm.mode,
      })
      toast.success('Availability added.')
      await fetchBookings()
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to add availability.')
    } finally {
      setSubmittingAvailability(false)
    }
  }

  const createUnavailableSlot = async (event: React.FormEvent) => {
    event.preventDefault()
    setSubmittingUnavailable(true)
    try {
      await api.post('/therapists/me/unavailable-slots', {
        startAt: localDateTimeToIso(unavailableForm.startAt),
        endAt: localDateTimeToIso(unavailableForm.endAt),
        reason: unavailableForm.reason || undefined,
      })
      toast.success('Unavailable slot added.')
      setUnavailableForm({ startAt: '', endAt: '', reason: '' })
      await fetchBookings()
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to add unavailable slot.')
    } finally {
      setSubmittingUnavailable(false)
    }
  }

  if (loading) {
    return (
      <div className="space-y-6 animate-in fade-in zoom-in-95 duration-300">
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-4 sm:grid-cols-3">
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
        <div className="flex h-[40vh] items-center justify-center rounded-lg border bg-card">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-in fade-in zoom-in-95 duration-300">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-primary">
            {isTherapist ? 'My Schedule' : 'Bookings & Sessions'}
          </h2>
          <p className="text-muted-foreground text-sm mt-1">
            {isTherapist
              ? 'Your appointments, weekly availability, and blocked slots. Times are shown in IST.'
              : 'Global appointment list with therapist, date, status, and sort filters.'}
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={fetchBookings}>
          <RefreshCw className="h-4 w-4 mr-2" /> Refresh
        </Button>
      </div>

      {isSuperAdmin && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Filters</CardTitle>
            <CardDescription>Filter global appointments by therapist, status, date range, and sort order.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-6">
              <select
                className="h-9 rounded-md border border-input bg-background px-3 text-sm"
                value={filters.therapistId}
                onChange={(event) => setFilters((current) => ({ ...current, therapistId: event.target.value }))}
              >
                <option value="all">All therapists</option>
                {therapists.map((therapist) => (
                  <option key={therapist.id} value={therapist.id}>
                    {therapist.user?.name ?? therapist.name ?? therapist.user?.email ?? therapist.email}
                  </option>
                ))}
              </select>
              <select
                className="h-9 rounded-md border border-input bg-background px-3 text-sm"
                value={filters.status}
                onChange={(event) => setFilters((current) => ({ ...current, status: event.target.value }))}
              >
                <option value="all">All statuses</option>
                {appointmentStatuses.map((status) => (
                  <option key={status} value={status}>{status.replaceAll('_', ' ')}</option>
                ))}
              </select>
              <Input
                type="date"
                value={filters.dateFrom}
                onChange={(event) => setFilters((current) => ({ ...current, dateFrom: event.target.value }))}
              />
              <Input
                type="date"
                value={filters.dateTo}
                onChange={(event) => setFilters((current) => ({ ...current, dateTo: event.target.value }))}
              />
              <select
                className="h-9 rounded-md border border-input bg-background px-3 text-sm"
                value={filters.sortBy}
                onChange={(event) => setFilters((current) => ({ ...current, sortBy: event.target.value }))}
              >
                <option value="startAt">Sort by session</option>
                <option value="createdAt">Sort by created</option>
              </select>
              <select
                className="h-9 rounded-md border border-input bg-background px-3 text-sm"
                value={filters.sortOrder}
                onChange={(event) => setFilters((current) => ({ ...current, sortOrder: event.target.value }))}
              >
                <option value="desc">Newest first</option>
                <option value="asc">Oldest first</option>
              </select>
            </div>
          </CardContent>
        </Card>
      )}

      {isSuperAdmin && therapists.length === 0 && (
        <div className="flex items-start gap-3 rounded-lg border border-orange-200 bg-orange-50 p-4 text-sm text-orange-800">
          <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
          <div>No therapists were returned for filtering yet. Approve therapist applications or check the backend therapist listing.</div>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Appointments</CardTitle>
            <CalendarClock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{appointments.length}</div>
            <p className="text-xs text-muted-foreground mt-1">All appointments on the platform</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Upcoming</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{upcomingCount}</div>
            <p className="text-xs text-muted-foreground mt-1">Sessions from now onward</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{isTherapist ? 'Active Availability' : 'Confirmed'}</CardTitle>
            <Video className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {isTherapist
                ? availability.filter((slot) => slot.isActive).length
                : confirmedCount}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {isTherapist ? 'Weekly slots currently enabled' : 'Paid and confirmed sessions'}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Appointments</CardTitle>
          <CardDescription>
            {isTherapist
              ? 'All sessions assigned to you, sorted by date.'
              : 'All appointments with therapist, date, status, and sort filters.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>When</TableHead>
                {!isTherapist && <TableHead>Therapist</TableHead>}
                <TableHead>Client</TableHead>
                <TableHead>Mode</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Notes</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {records.length === 0 && (
                <TableRow>
                  <TableCell colSpan={isTherapist ? 5 : 6} className="py-10 text-center text-muted-foreground">
                    No appointments found.
                  </TableCell>
                </TableRow>
              )}
              {records.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE).map(({ appointment, therapist, client }) => (
                <TableRow key={appointment.id}>
                  <TableCell>
                    <p className="font-medium">{formatIstDateTime(appointment.startAt)}</p>
                    <p className="text-xs text-muted-foreground">Ends {formatIstDateTime(appointment.endAt)} IST</p>
                  </TableCell>
                  {!isTherapist && (
                    <TableCell>
                      <p className="text-sm font-medium">{therapist?.name ?? appointment.therapistId}</p>
                      {therapist?.email && <p className="text-xs text-muted-foreground">{therapist.email}</p>}
                    </TableCell>
                  )}
                  <TableCell>
                    {client?.name
                      ? (
                        <div>
                          <p className="text-sm font-medium">{client.name}</p>
                          {client.email && <p className="text-xs text-muted-foreground">{client.email}</p>}
                        </div>
                      )
                      : <p className="text-sm text-muted-foreground">Client #{appointment.clientId.slice(0, 8)}</p>
                    }
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary" className="text-xs">{appointment.mode}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge className={`text-xs ${statusVariant(appointment.status)}`}>
                      {appointment.status.replaceAll('_', ' ')}
                    </Badge>
                  </TableCell>
                  <TableCell className="max-w-[240px] truncate text-sm text-muted-foreground">
                    {appointment.notes || '-'}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {records.length > ITEMS_PER_PAGE && (
            <div className="mt-4 flex justify-end">
              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious 
                      onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                      className={currentPage === 1 ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                    />
                  </PaginationItem>
                  <PaginationItem>
                    <span className="text-sm text-muted-foreground px-4">
                      Page {currentPage} of {Math.ceil(records.length / ITEMS_PER_PAGE)}
                    </span>
                  </PaginationItem>
                  <PaginationItem>
                    <PaginationNext 
                      onClick={() => setCurrentPage(p => Math.min(Math.ceil(records.length / ITEMS_PER_PAGE), p + 1))}
                      className={currentPage === Math.ceil(records.length / ITEMS_PER_PAGE) ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </div>
          )}
        </CardContent>
      </Card>

      {isTherapist && (
        <div className="grid gap-4 xl:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Add Weekly Availability</CardTitle>
              <CardDescription>Create recurring bookable slots for clients.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={createAvailability} className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Day</Label>
                  <select
                    className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                    value={availabilityForm.weekday}
                    onChange={(event) => setAvailabilityForm((current) => ({ ...current, weekday: event.target.value }))}
                  >
                    {weekdayNames.map((day, index) => (
                      <option key={day} value={index}>{day}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <Label>Mode</Label>
                  <select
                    className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                    value={availabilityForm.mode}
                    onChange={(event) => setAvailabilityForm((current) => ({ ...current, mode: event.target.value }))}
                  >
                    {consultationModes.map((mode) => (
                      <option key={mode} value={mode}>{mode}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <Label>Start</Label>
                  <Input
                    type="time"
                    value={availabilityForm.startTime}
                    onChange={(event) => setAvailabilityForm((current) => ({ ...current, startTime: event.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label>End</Label>
                  <Input
                    type="time"
                    value={availabilityForm.endTime}
                    onChange={(event) => setAvailabilityForm((current) => ({ ...current, endTime: event.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Slot Minutes</Label>
                  <Input
                    type="number"
                    min="15"
                    step="15"
                    value={availabilityForm.slotDurationMinutes}
                    onChange={(event) => setAvailabilityForm((current) => ({ ...current, slotDurationMinutes: event.target.value }))}
                  />
                </div>
                <div className="flex items-end">
                  <Button type="submit" className="w-full" disabled={submittingAvailability}>
                    {submittingAvailability && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Add Availability
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Block Time</CardTitle>
              <CardDescription>Add a one-off unavailable slot. Times are in your local timezone.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={createUnavailableSlot} className="grid gap-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Start</Label>
                    <Input
                      type="datetime-local"
                      value={unavailableForm.startAt}
                      onChange={(event) => setUnavailableForm((current) => ({ ...current, startAt: event.target.value }))}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>End</Label>
                    <Input
                      type="datetime-local"
                      value={unavailableForm.endAt}
                      onChange={(event) => setUnavailableForm((current) => ({ ...current, endAt: event.target.value }))}
                      required
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Reason</Label>
                  <Input
                    value={unavailableForm.reason}
                    placeholder="Optional note"
                    onChange={(event) => setUnavailableForm((current) => ({ ...current, reason: event.target.value }))}
                  />
                </div>
                <Button type="submit" disabled={submittingUnavailable}>
                  {submittingUnavailable && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Block Time
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Weekly Availability</CardTitle>
              <CardDescription>Your recurring weekly bookable slots.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {availability.length === 0 && (
                <p className="text-sm text-muted-foreground">No availability configured.</p>
              )}
              {availability.map((slot) => (
                <div key={slot.id} className="flex items-center justify-between rounded-md border p-3 text-sm">
                  <div>
                    <p className="font-medium">{weekdayNames[slot.weekday]} · {formatIstTime(slot.startTime)} - {formatIstTime(slot.endTime)}</p>
                    <p className="text-xs text-muted-foreground">{slot.slotDurationMinutes} min · {slot.mode}</p>
                  </div>
                  <Badge variant={slot.isActive ? 'default' : 'secondary'} className="text-xs">
                    {slot.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Unavailable Slots</CardTitle>
              <CardDescription>Time ranges where you are not accepting sessions.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {unavailableSlots.length === 0 && (
                <p className="text-sm text-muted-foreground">No blocked slots configured.</p>
              )}
              {unavailableSlots.map((slot) => (
                <div key={slot.id} className="rounded-md border p-3 text-sm">
                  <p className="font-medium">{formatIstDateTime(slot.startAt)}</p>
                  <p className="text-xs text-muted-foreground">Until {formatIstDateTime(slot.endAt)} IST</p>
                  {slot.reason && <p className="mt-2 text-sm text-muted-foreground">{slot.reason}</p>}
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
