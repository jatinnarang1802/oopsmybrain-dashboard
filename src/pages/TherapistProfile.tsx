import { useEffect, useState } from 'react'
import { api } from '@/lib/api'
import { toast } from 'sonner'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card'
import { Loader2 } from 'lucide-react'

export function TherapistProfile() {
  const [profile, setProfile] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [formData, setFormData] = useState({
    bio: '',
    fee: 0,
    mode: '',
  })

  useEffect(() => {
    const fetchMe = async () => {
      try {
        const res = await api.get('/therapists/me')
        setProfile(res.data)
        setFormData({
          bio: res.data.bio || '',
          fee: res.data.fee || 0,
          mode: res.data.mode || 'ONLINE',
        })
      } catch (err) {
        toast.error('Failed to load your profile')
      } finally {
        setLoading(false)
      }
    }
    fetchMe()
  }, [])

  const handleSave = async () => {
    setSaving(true)
    try {
      await api.patch('/therapists/me', {
        bio: formData.bio,
        fee: Number(formData.fee),
        // mode could be patched if it's in Dto
      })
      toast.success('Profile updated successfully!')
    } catch (err) {
      toast.error('Failed to update profile.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex w-full h-[60vh] items-center justify-center">
        <Loader2 className="animate-spin text-primary w-8 h-8" />
      </div>
    )
  }

  if (!profile) {
    return (
      <div className="flex w-full h-[60vh] items-center justify-center text-muted-foreground">
        <h2>We could not locate your therapist profile. Please contact Support.</h2>
      </div>
    )
  }

  return (
    <div className="space-y-6 max-w-2xl animate-in fade-in zoom-in-95 duration-300">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-primary">My Profile Overview</h2>
        <p className="text-muted-foreground text-sm mt-1">Manage your public information shown to clients.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Professional Details</CardTitle>
          <CardDescription>
            Update your biography and session fees.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Qualification</label>
            <Input disabled value={profile.qualification || ''} className="bg-muted" />
            <p className="text-xs text-muted-foreground">Qualifications can only be changed by Admin contact.</p>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Consultation Fee (in INR)</label>
            <Input 
              type="number" 
              value={formData.fee} 
              onChange={(e) => setFormData({ ...formData, fee: Number(e.target.value) })}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Public Biography</label>
            <Textarea 
              rows={5}
              value={formData.bio}
              onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
              placeholder="Tell clients about your approach..."
            />
          </div>
        </CardContent>
        <CardFooter className="flex justify-end border-t pt-4">
          <Button onClick={handleSave} disabled={saving}>
            {saving ? <Loader2 className="animate-spin w-4 h-4 mr-2" /> : null} Save Changes
          </Button>
        </CardFooter>
      </Card>
    </div>
  )
}
