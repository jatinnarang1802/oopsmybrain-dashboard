import { Home, Calendar, Users, Settings, LogOut, ClipboardList } from 'lucide-react'
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarFooter,
} from '@/components/ui/sidebar'
import { useAuthStore } from '@/store/useAuthStore'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'

import siteLogo from '@/assets/site-logo.png'

export function AppSidebar() {
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const items = []
  
  if (user?.role === 'SUPER_ADMIN') {
    items.push(
      { title: 'Overview', url: '/', icon: Home },
      { title: 'Applications', url: '/applications', icon: ClipboardList },
      { title: 'Therapists', url: '/therapists', icon: Users },
      { title: 'All Bookings', url: '/bookings', icon: Calendar },
    )
  } else if (user?.role === 'THERAPIST') {
    items.push(
      { title: 'Overview', url: '/', icon: Home },
      { title: 'My Schedule', url: '/bookings', icon: Calendar },
      { title: 'My Profile', url: '/profile', icon: Settings },
    )
  }

  return (
    <Sidebar>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="text-primary text-base font-bold my-4 px-4 flex items-center gap-2">
            <img src={siteLogo} alt="Chill My Mind logo" className="h-6 w-auto" />
            Chill My Mind
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton onClick={() => navigate(item.url)}>
                    <item.icon />
                    <span>{item.title}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="p-4 border-t">
         <div className="flex flex-col gap-4">
            <div className="text-sm">
                <p className="font-medium text-primary">{user?.fullName}</p>
                <p className="text-muted-foreground text-xs">{user?.email || 'N/A'}</p>
            </div>
            <Button variant="outline" onClick={handleLogout} className="w-full justify-start text-destructive">
                <LogOut className="mr-2 h-4 w-4" />
                Logout
            </Button>
         </div>
      </SidebarFooter>
    </Sidebar>
  )
}
