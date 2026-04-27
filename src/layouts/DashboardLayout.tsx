import { Outlet, Navigate } from 'react-router-dom'
import { SidebarProvider, SidebarTrigger, SidebarInset } from '@/components/ui/sidebar'
import { AppSidebar } from '@/components/AppSidebar'
import { useAuthStore } from '@/store/useAuthStore'
import { Separator } from '@/components/ui/separator'

export function DashboardLayout() {
  const { user } = useAuthStore()

  if (!user || user.role === 'USER') {
    return <Navigate to="/login" replace />
  }

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <header className="flex h-16 items-center gap-2 border-b bg-background px-4">
          <SidebarTrigger />
          <Separator orientation="vertical" className="h-4 mx-2" />
          <h1 className="text-xl tracking-tight font-semibold text-primary">Chill My Mind Dashboard</h1>
        </header>
        <div className="flex flex-1 flex-col gap-4 p-8 bg-muted/20">
          <Outlet />
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
