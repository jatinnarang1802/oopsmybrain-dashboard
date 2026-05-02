import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import { DashboardLayout } from './layouts/DashboardLayout'
import { Login } from './pages/Login'
import { Overview } from './pages/Overview'
import { Bookings } from './pages/Bookings'
import { ApplicationsPipeline } from './pages/ApplicationsPipeline'
import { TherapistProfile } from './pages/TherapistProfile'
import { TherapistsDirectory } from './pages/TherapistsDirectory'
import { Toaster } from '@/components/ui/sonner'
import { useAuthStore, type UserRole } from '@/store/useAuthStore'

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

function RequireRole({
  roles,
  children,
}: {
  roles: UserRole[]
  children: React.ReactNode
}) {
  const { user } = useAuthStore()

  if (!user || user.role === 'USER') {
    return <Navigate to="/login" replace />
  }

  if (!roles.includes(user.role)) {
    return <Navigate to="/" replace />
  }

  return children
}

function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <Routes>
        <Route path="/login" element={<Login />} />
        
        <Route path="/" element={<DashboardLayout />}>
          <Route index element={<Overview />}  />
          <Route
            path="applications"
            element={<RequireRole roles={['SUPER_ADMIN']}><ApplicationsPipeline /></RequireRole>}
          />
          <Route
            path="therapists"
            element={<RequireRole roles={['SUPER_ADMIN']}><TherapistsDirectory /></RequireRole>}
          />
          <Route
            path="profile"
            element={<RequireRole roles={['THERAPIST']}><TherapistProfile /></RequireRole>}
          />
          <Route
            path="bookings"
            element={<RequireRole roles={['SUPER_ADMIN', 'THERAPIST']}><Bookings /></RequireRole>}
          />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Toaster />
    </BrowserRouter>
  )
}

export default App
