import { useEffect, useState } from 'react'
import { useAuthStore } from '@/store/useAuthStore'
import { api } from '@/lib/api'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ClipboardList, Clock, CheckCircle2, XCircle, CalendarClock, PenTool, Video, Ban } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { formatIstDateTime } from '@/lib/date'

interface AppStats {
  total: number
  pending: number
  approved: number
  rejected: number
}

interface TherapistStats {
  appointments: number
  upcoming: number
  confirmed: number
  activeAvailability: number
  blockedSlots: number
  nextAppointment: string | null
}

export function Overview() {
  const { user } = useAuthStore()
  const isSuperAdmin = user?.role === 'SUPER_ADMIN'
  const isTherapist = user?.role === 'THERAPIST'
  const [stats, setStats] = useState<AppStats | null>(null)
  const [therapistStats, setTherapistStats] = useState<TherapistStats | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!isSuperAdmin) return
    const fetchStats = async () => {
      setLoading(true)
      try {
        const res = await api.get('/therapist-applications')
        const apps = res.data as { status: string }[]
        setStats({
          total: apps.length,
          pending: apps.filter(a => a.status === 'PENDING').length,
          approved: apps.filter(a => a.status === 'APPROVED').length,
          rejected: apps.filter(a => a.status === 'REJECTED').length,
        })
      } catch {
        setStats(null)
      } finally {
        setLoading(false)
      }
    }
    fetchStats()
  }, [isSuperAdmin])

  useEffect(() => {
    if (!isTherapist) return
    const fetchTherapistStats = async () => {
      setLoading(true)
      try {
        const [appointmentsRes, availabilityRes, unavailableRes] = await Promise.all([
          api.get('/therapists/me/appointments'),
          api.get('/therapists/me/availability'),
          api.get('/therapists/me/unavailable-slots'),
        ])
        const appointments = appointmentsRes.data as { startAt: string; status: string }[]
        const upcoming = appointments
          .filter((appointment) => new Date(appointment.startAt) >= new Date())
          .sort((a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime())

        setTherapistStats({
          appointments: appointments.length,
          upcoming: upcoming.length,
          confirmed: appointments.filter((appointment) => appointment.status === 'CONFIRMED').length,
          activeAvailability: (availabilityRes.data as { isActive: boolean }[]).filter((slot) => slot.isActive).length,
          blockedSlots: (unavailableRes.data as unknown[]).length,
          nextAppointment: upcoming[0]?.startAt ?? null,
        })
      } catch {
        setTherapistStats(null)
      } finally {
        setLoading(false)
      }
    }
    fetchTherapistStats()
  }, [isTherapist])

  const StatCard = ({
    title,
    value,
    icon: Icon,
    sub,
    iconClass,
  }: {
    title: string
    value: number | string
    icon: React.ElementType
    sub?: string
    iconClass?: string
  }) => (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <Icon className={`h-4 w-4 text-muted-foreground ${iconClass ?? ''}`} />
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className="h-8 w-16 mt-1" />
        ) : (
          <>
            <div className="text-2xl font-bold">{value}</div>
            {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
          </>
        )}
      </CardContent>
    </Card>
  )

  return (
    <div className="space-y-8 animate-in fade-in zoom-in-95 duration-300">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-primary">
          Welcome back, {user?.name || user?.email}
        </h2>
        <p className="text-muted-foreground text-sm mt-1">
          Here's a real-time snapshot of your platform.
        </p>
      </div>

      {isSuperAdmin && (
        <>
          <div>
            <h3 className="text-base font-medium mb-3 text-muted-foreground uppercase tracking-wide text-xs">
              Therapist Applications
            </h3>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard title="Total Applications" value={stats?.total ?? 0} icon={ClipboardList} sub="All time submissions" />
              <StatCard title="Pending Review" value={stats?.pending ?? 0} icon={Clock} iconClass="text-orange-500" sub="Awaiting your action" />
              <StatCard title="Approved" value={stats?.approved ?? 0} icon={CheckCircle2} iconClass="text-emerald-500" sub="Active therapists created" />
              <StatCard title="Rejected" value={stats?.rejected ?? 0} icon={XCircle} iconClass="text-red-500" sub="Applications declined" />
            </div>
          </div>

        </>
      )}

      {isTherapist && (
        <>
          <div>
            <h3 className="text-base font-medium mb-3 text-muted-foreground uppercase tracking-wide text-xs">
              My Practice
            </h3>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard title="Total Appointments" value={therapistStats?.appointments ?? 0} icon={CalendarClock} sub="All appointments assigned to you" />
              <StatCard title="Upcoming" value={therapistStats?.upcoming ?? 0} icon={Clock} iconClass="text-orange-500" sub="Sessions from now onward" />
              <StatCard title="Confirmed" value={therapistStats?.confirmed ?? 0} icon={CheckCircle2} iconClass="text-emerald-500" sub="Paid and confirmed sessions" />
              <StatCard title="Availability" value={therapistStats?.activeAvailability ?? 0} icon={Video} sub="Active weekly availability slots" />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Next Appointment</CardTitle>
                <CalendarClock className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                {loading ? (
                  <Skeleton className="h-8 w-40 mt-1" />
                ) : (
                  <>
                    <div className="text-lg font-semibold">
                      {therapistStats?.nextAppointment ? formatIstDateTime(therapistStats.nextAppointment) : 'No upcoming sessions'}
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">Shown in IST with 12-hour time.</p>
                  </>
                )}
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Blocked Slots</CardTitle>
                <Ban className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                {loading ? (
                  <Skeleton className="h-8 w-16 mt-1" />
                ) : (
                  <>
                    <div className="text-2xl font-bold">{therapistStats?.blockedSlots ?? 0}</div>
                    <p className="text-xs text-muted-foreground mt-1">One-off unavailable time ranges</p>
                  </>
                )}
              </CardContent>
            </Card>
          </div>


        </>
      )}
    </div>
  )
}
