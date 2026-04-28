import { useEffect, useState } from 'react'
import { api } from '@/lib/api'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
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
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Loader2,
  Search,
  Eye,
  ShieldOff,
  Trash2,
  BadgeCheck,
  Mail,
  Phone,
  Stethoscope,
  Banknote,
  Monitor,
  FileText,
} from 'lucide-react'

interface Therapist {
  id: string
  userId?: string
  name: string
  email: string
  phone: string | null
  qualification: string
  licenseNumber: string
  specializations: string[]
  bio: string
  mode: string
  fee: number
  certificates?: string[]
  status?: string
  isActive?: boolean
  isVerified?: boolean
  reviewedAt: string | null
  submittedAt: string
}

interface TherapistApiResponse {
  id: string
  userId?: string
  applicationId?: string | null
  qualification: string
  licenseNumber: string
  specializations: string[]
  bio: string
  mode: string
  fee: number
  isVerified?: boolean
  isActive?: boolean
  createdAt?: string
  updatedAt?: string
  user?: {
    id: string
    name: string
    email: string
    phone: string | null
    isActive?: boolean
  }
  application?: {
    name?: string
    email?: string
    phone?: string | null
    certificates?: string[]
    reviewedAt?: string | null
    submittedAt?: string
  }
}

const isNotFound = (error: unknown) =>
  typeof error === 'object' &&
  error !== null &&
  'response' in error &&
  typeof (error as { response?: { status?: number } }).response === 'object' &&
  (error as { response?: { status?: number } }).response?.status === 404

const mapTherapistProfile = (therapist: TherapistApiResponse): Therapist => ({
  id: therapist.id,
  userId: therapist.userId ?? therapist.user?.id,
  name: therapist.user?.name ?? therapist.application?.name ?? 'Unnamed therapist',
  email: therapist.user?.email ?? therapist.application?.email ?? 'No email',
  phone: therapist.user?.phone ?? therapist.application?.phone ?? null,
  qualification: therapist.qualification,
  licenseNumber: therapist.licenseNumber,
  specializations: therapist.specializations ?? [],
  bio: therapist.bio,
  mode: therapist.mode,
  fee: therapist.fee,
  certificates: therapist.application?.certificates ?? [],
  status: therapist.isActive === false || therapist.user?.isActive === false ? 'INACTIVE' : 'ACTIVE',
  isActive: therapist.isActive !== false && therapist.user?.isActive !== false,
  isVerified: therapist.isVerified,
  reviewedAt: therapist.application?.reviewedAt ?? null,
  submittedAt: therapist.application?.submittedAt ?? therapist.createdAt ?? therapist.updatedAt ?? '',
})

export function TherapistsDirectory() {
  const [therapists, setTherapists] = useState<Therapist[]>([])
  const [filtered, setFiltered] = useState<Therapist[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  // Sheet state
  const [selected, setSelected] = useState<Therapist | null>(null)
  const [sheetOpen, setSheetOpen] = useState(false)

  // Confirm dialog state
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean
    mode: 'block' | 'remove' | null
    therapist: Therapist | null
  }>({ open: false, mode: null, therapist: null })
  const [submitting, setSubmitting] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const ITEMS_PER_PAGE = 10

  useEffect(() => {
    fetchTherapists()
  }, [])

  useEffect(() => {
    const q = search.toLowerCase()
    setFiltered(
      therapists.filter(
        (t) =>
          t.name.toLowerCase().includes(q) ||
          t.email.toLowerCase().includes(q) ||
          t.specializations.some((s) => s.toLowerCase().includes(q))
      )
    )
    setCurrentPage(1)
  }, [search, therapists])

  const fetchTherapists = async () => {
    setLoading(true)
    try {
      const res = await api.get('/therapists')
      const profiles = (res.data as TherapistApiResponse[]).map(mapTherapistProfile)
      setTherapists(profiles)
      setFiltered(profiles)
    } catch (error) {
      if (!isNotFound(error)) {
        toast.error('Failed to load therapists directory.')
        setTherapists([])
        setFiltered([])
        setLoading(false)
        return
      }

      // Fallback for the current backend: no admin GET /therapists endpoint exists yet.
      const res = await api.get('/therapist-applications')
      const approved = (res.data as Therapist[]).filter((a) => a.status === 'APPROVED')
      setTherapists(approved)
      setFiltered(approved)
    } finally {
      setLoading(false)
    }
  }

  const openConfirm = (mode: 'block' | 'remove', therapist: Therapist) => {
    setConfirmDialog({ open: true, mode, therapist })
  }

  const handleConfirmAction = async () => {
    const { mode, therapist } = confirmDialog
    if (!therapist) return
    setSubmitting(true)

    try {
      if (mode === 'block') {
        await api.patch(`/therapists/${therapist.id}/status`, { isActive: false })
        toast.success(`${therapist.name} has been deactivated.`)
        setTherapists((current) =>
          current.map((item) =>
            item.id === therapist.id ? { ...item, isActive: false, status: 'INACTIVE' } : item
          )
        )
        setSelected((current) =>
          current?.id === therapist.id ? { ...current, isActive: false, status: 'INACTIVE' } : current
        )
      } else if (mode === 'remove') {
        await api.delete(`/therapists/${therapist.id}`)
        toast.success(`${therapist.name} has been removed from active access.`)
        setTherapists((current) => current.filter((item) => item.id !== therapist.id))
        setSelected((current) => (current?.id === therapist.id ? null : current))
      }
      setConfirmDialog({ open: false, mode: null, therapist: null })
    } catch {
      toast.error('Action failed.')
    } finally {
      setSubmitting(false)
    }
  }

  const openSheet = (t: Therapist) => {
    setSelected(t)
    setSheetOpen(true)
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
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-primary">Therapists Directory</h2>
          <p className="text-muted-foreground text-sm mt-1">
            All approved therapists on the platform ({therapists.length} total)
          </p>
        </div>
      </div>


      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          className="pl-9"
          placeholder="Search by name, email, specialization..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* Table */}
      <div className="rounded-xl border bg-card shadow">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Therapist</TableHead>
              <TableHead>Specializations</TableHead>
              <TableHead>Mode</TableHead>
              <TableHead>Fee</TableHead>
              <TableHead>Approved On</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-10 text-muted-foreground">
                  No approved therapists found.
                </TableCell>
              </TableRow>
            )}
            {filtered.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE).map((t) => (
              <TableRow key={t.id}>
                <TableCell>
                  <p className="font-medium">{t.name}</p>
                  <p className="text-xs text-muted-foreground">{t.email}</p>
                  <p className="text-xs text-muted-foreground font-mono">{t.qualification}</p>
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1">
                    {t.specializations?.slice(0, 3).map((s) => (
                      <Badge key={s} variant="outline" className="text-[10px]">{s}</Badge>
                    ))}
                    {t.specializations?.length > 3 && (
                      <Badge variant="secondary" className="text-[10px]">+{t.specializations.length - 3}</Badge>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant="secondary" className="text-xs">{t.mode}</Badge>
                </TableCell>
                <TableCell className="text-sm font-medium">₹{t.fee}</TableCell>
                <TableCell className="text-xs text-muted-foreground">
                  {t.reviewedAt ? new Date(t.reviewedAt).toLocaleDateString() : '—'}
                </TableCell>
                <TableCell>
                  {t.isActive === false ? (
                    <Badge variant="secondary" className="text-xs">Inactive</Badge>
                  ) : (
                    <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 text-xs">
                      <BadgeCheck className="w-3 h-3 mr-1" />Active
                    </Badge>
                  )}
                </TableCell>
                <TableCell>
                  <div className="flex items-center justify-end gap-1">
                    <Button
                      size="sm" variant="outline"
                      className="h-7 text-xs"
                      onClick={() => openSheet(t)}
                    >
                      <Eye className="h-3 w-3 mr-1" /> View
                    </Button>
                    <Button
                      size="sm" variant="outline"
                      className="h-7 text-xs text-orange-600 border-orange-200 hover:bg-orange-50"
                      disabled={t.isActive === false}
                      onClick={() => openConfirm('block', t)}
                    >
                      <ShieldOff className="h-3 w-3 mr-1" /> Block
                    </Button>
                    <Button
                      size="sm" variant="outline"
                      className="h-7 text-xs text-red-600 border-red-200 hover:bg-red-50"
                      onClick={() => openConfirm('remove', t)}
                    >
                      <Trash2 className="h-3 w-3 mr-1" /> Remove
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        {filtered.length > ITEMS_PER_PAGE && (
          <div className="mt-4 flex justify-end px-2 pb-4">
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
                    Page {currentPage} of {Math.ceil(filtered.length / ITEMS_PER_PAGE)}
                  </span>
                </PaginationItem>
                <PaginationItem>
                  <PaginationNext 
                    onClick={() => setCurrentPage(p => Math.min(Math.ceil(filtered.length / ITEMS_PER_PAGE), p + 1))}
                    className={currentPage === Math.ceil(filtered.length / ITEMS_PER_PAGE) ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </div>
        )}
      </div>

      {/* Detail Sheet */}
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent side="right" className="w-[420px] overflow-y-auto">
          {selected && (
            <>
              <SheetHeader className="mb-6">
                <SheetTitle className="text-xl">{selected.name}</SheetTitle>
                <SheetDescription>{selected.qualification}</SheetDescription>
              </SheetHeader>

              <div className="space-y-4">
                {/* Contact */}
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-muted-foreground uppercase tracking-wide">Contact</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 text-sm">
                    <div className="flex items-center gap-2"><Mail className="w-4 h-4 text-muted-foreground" />{selected.email}</div>
                    <div className="flex items-center gap-2"><Phone className="w-4 h-4 text-muted-foreground" />{selected.phone || '—'}</div>
                  </CardContent>
                </Card>

                {/* Professional */}
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-muted-foreground uppercase tracking-wide">Professional</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 text-sm">
                    <div className="flex items-center gap-2"><FileText className="w-4 h-4 text-muted-foreground" />License: {selected.licenseNumber}</div>
                    <div className="flex items-center gap-2"><Monitor className="w-4 h-4 text-muted-foreground" />Mode: {selected.mode}</div>
                    <div className="flex items-center gap-2"><Banknote className="w-4 h-4 text-muted-foreground" />Fee: ₹{selected.fee}</div>
                    <div className="flex items-start gap-2">
                      <Stethoscope className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
                      <div className="flex flex-wrap gap-1">
                        {selected.specializations?.map(s => (
                          <Badge key={s} variant="outline" className="text-[10px]">{s}</Badge>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Bio */}
                {selected.bio && (
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm text-muted-foreground uppercase tracking-wide">Biography</CardTitle>
                    </CardHeader>
                    <CardContent className="text-sm text-muted-foreground leading-relaxed">
                      {selected.bio}
                    </CardContent>
                  </Card>
                )}

                {/* Actions */}
                <div className="flex flex-col gap-2 pt-2">
                  <Button
                    variant="outline"
                    className="text-orange-600 border-orange-200 hover:bg-orange-50"
                    onClick={() => { setSheetOpen(false); openConfirm('block', selected) }}
                  >
                    <ShieldOff className="w-4 h-4 mr-2" /> Block Therapist Account
                  </Button>
                  <Button
                    variant="outline"
                    className="text-red-600 border-red-200 hover:bg-red-50"
                    onClick={() => { setSheetOpen(false); openConfirm('remove', selected) }}
                  >
                    <Trash2 className="w-4 h-4 mr-2" /> Remove from Platform
                  </Button>
                </div>

                <p className="text-xs text-muted-foreground bg-muted/50 rounded p-2">
                  Block uses <code>PATCH /therapists/:id/status</code>. Remove uses <code>DELETE /therapists/:id</code> and deactivates platform access.
                </p>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      {/* Confirm Dialog */}
      <Dialog
        open={confirmDialog.open}
        onOpenChange={(v) => !v && setConfirmDialog({ open: false, mode: null, therapist: null })}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {confirmDialog.mode === 'block' ? 'Block Therapist Account' : 'Remove Therapist from Platform'}
            </DialogTitle>
            <DialogDescription>
              {confirmDialog.mode === 'block'
                ? `This will deactivate ${confirmDialog.therapist?.name}'s account. They will immediately lose access to the platform. You can reactivate them later.`
                : `This will permanently remove ${confirmDialog.therapist?.name} from the platform. This action cannot be undone.`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              disabled={submitting}
              onClick={() => setConfirmDialog({ open: false, mode: null, therapist: null })}
            >
              Cancel
            </Button>
            <Button
              variant={confirmDialog.mode === 'remove' ? 'destructive' : 'default'}
              disabled={submitting}
              onClick={handleConfirmAction}
            >
              {submitting && <Loader2 className="animate-spin w-4 h-4 mr-2" />}
              {confirmDialog.mode === 'block' ? 'Block Account' : 'Remove Therapist'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
