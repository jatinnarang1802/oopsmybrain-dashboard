import { useEffect, useState } from 'react'
import { api } from '@/lib/api'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Loader2, CheckCircle2, XCircle, Clock, RefreshCw } from 'lucide-react'

type ApplicationStatus = 'PENDING' | 'APPROVED' | 'REJECTED'

interface Application {
  id: string
  name: string
  email: string
  qualification: string
  specializations: string[]
  status: ApplicationStatus
  mode: string
  submittedAt: string
}

export function ApplicationsPipeline() {
  const [apps, setApps] = useState<Application[]>([])
  const [loading, setLoading] = useState(true)

  // Dialog State
  const [selectedApp, setSelectedApp] = useState<Application | null>(null)
  const [dialogMode, setDialogMode] = useState<'approve' | 'reject' | null>(null)
  const [rejectReason, setRejectReason] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [syncing, setSyncing] = useState(false)

  useEffect(() => {
    fetchApps()
  }, [])

  const fetchApps = async () => {
    try {
      setLoading(true)
      const res = await api.get('/therapist-applications')
      setApps(res.data)
    } catch (err) {
      toast.error('Failed to load applications pipeline.')
    } finally {
      setLoading(false)
    }
  }

  const handleSync = async () => {
    setSyncing(true)
    try {
      const res = await api.post('/therapist-applications/google-sheet-sync', {})
      const { syncedCount } = res.data
      toast.success(`✅ Synced ${syncedCount} application(s) from Google Sheets!`)
      fetchApps()
    } catch (err) {
      toast.error('Google Sheets sync failed. Check your sheet config in the backend .env.')
    } finally {
      setSyncing(false)
    }
  }

  const handleApprove = async () => {
    if (!selectedApp) return
    setSubmitting(true)
    try {
      await api.post(`/therapist-applications/${selectedApp.id}/approve`, {
        sendInvite: true,
      })
      toast.success(`${selectedApp.name} has been approved and invited!`)
      setDialogMode(null)
      fetchApps()
    } catch (err) {
      toast.error('Failed to approve application.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleReject = async () => {
    if (!selectedApp || !rejectReason.trim()) {
      toast.error('Please provide a rejection reason')
      return
    }
    setSubmitting(true)
    try {
      await api.post(`/therapist-applications/${selectedApp.id}/reject`, {
        reason: rejectReason,
      })
      toast.success(`${selectedApp.name} application rejected.`)
      setDialogMode(null)
      setRejectReason('')
      fetchApps()
    } catch (err) {
      toast.error('Failed to reject application.')
    } finally {
      setSubmitting(false)
    }
  }

  const openDialog = (app: Application, mode: 'approve' | 'reject') => {
    setSelectedApp(app)
    setDialogMode(mode)
    setRejectReason('')
  }

  if (loading) {
    return (
      <div className="flex w-full h-[60vh] items-center justify-center">
        <Loader2 className="animate-spin text-primary w-8 h-8" />
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-in fade-in zoom-in-95 duration-300">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-primary">Applications Pipeline</h2>
          <p className="text-muted-foreground text-sm mt-1">Review, approve, and reject incoming therapist applications.</p>
        </div>
        <Button
          variant="outline"
          onClick={handleSync}
          disabled={syncing}
          className="gap-2"
        >
          {syncing
            ? <Loader2 className="h-4 w-4 animate-spin" />
            : <RefreshCw className="h-4 w-4" />}
          {syncing ? 'Syncing...' : 'Sync from Google Sheets'}
        </Button>
      </div>

      <div className="rounded-xl border bg-card text-card-foreground shadow">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Applicant</TableHead>
              <TableHead>Mode & Specialization</TableHead>
              <TableHead>Submitted</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-[80px]">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {apps.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                  No applications found in the pipeline.
                </TableCell>
              </TableRow>
            )}
            {apps.map((app) => (
              <TableRow key={app.id}>
                <TableCell>
                  <p className="font-medium">{app.name}</p>
                  <p className="text-xs text-muted-foreground">{app.email}</p>
                  <p className="text-xs font-mono">{app.qualification}</p>
                </TableCell>
                <TableCell>
                  <p className="text-sm">{app.mode}</p>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {app.specializations?.map((spec) => (
                      <Badge variant="outline" key={spec} className="text-[10px]">
                        {spec}
                      </Badge>
                    ))}
                  </div>
                </TableCell>
                <TableCell className="text-sm">
                  {new Date(app.submittedAt).toLocaleDateString()}
                </TableCell>
                <TableCell>
                  {app.status === 'PENDING' && <Badge variant="secondary" className="bg-orange-100 text-orange-700 hover:bg-orange-100"><Clock className="w-3 h-3 mr-1" />Pending</Badge>}
                  {app.status === 'APPROVED' && <Badge variant="secondary" className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100"><CheckCircle2 className="w-3 h-3 mr-1" />Approved</Badge>}
                  {app.status === 'REJECTED' && <Badge variant="secondary" className="bg-red-100 text-red-700 hover:bg-red-100"><XCircle className="w-3 h-3 mr-1" />Rejected</Badge>}
                </TableCell>
                <TableCell>
                  {app.status === 'PENDING' ? (
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs text-emerald-600 border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"
                        onClick={() => openDialog(app, 'approve')}
                      >
                        <CheckCircle2 className="h-3 w-3 mr-1" /> Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700"
                        onClick={() => openDialog(app, 'reject')}
                      >
                        <XCircle className="h-3 w-3 mr-1" /> Reject
                      </Button>
                    </div>
                  ) : (
                    <span className="text-xs text-muted-foreground">—</span>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={dialogMode !== null} onOpenChange={(val) => !val && setDialogMode(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {dialogMode === 'approve' ? 'Approve Application' : 'Reject Application'}
            </DialogTitle>
            <DialogDescription>
              {dialogMode === 'approve'
                ? `You are about to approve ${selectedApp?.name} as a therapist. An email invitation will be automatically dispatched to them.`
                : `Are you sure you want to reject the application for ${selectedApp?.name}? Please provide a reason (visible in records).`}
            </DialogDescription>
          </DialogHeader>

          {dialogMode === 'reject' && (
            <div className="grid gap-4 py-4">
              <Textarea
                placeholder="Reason for rejection..."
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
              />
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" disabled={submitting} onClick={() => setDialogMode(null)}>
              Cancel
            </Button>
            {dialogMode === 'approve' ? (
              <Button onClick={handleApprove} disabled={submitting}>
                {submitting ? <Loader2 className="animate-spin w-4 h-4 mr-2" /> : null} Approve
              </Button>
            ) : (
              <Button variant="destructive" onClick={handleReject} disabled={submitting}>
                {submitting ? <Loader2 className="animate-spin w-4 h-4 mr-2" /> : null} Reject
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
