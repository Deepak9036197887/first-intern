import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'

import SignUp from './pages/SignUp'
import SignIn from './pages/SignIn'
import AdminLogin from './pages/AdminLogin'
import LandingPage from './pages/LandingPage'
import InternDashboard from './pages/InternDashboard'
import AdminDashboard from './pages/AdminDashboard'
import InternRecord from './pages/InternRecord'
import AdminTimeline from './pages/AdminTimeline'
import TimelinePage from './pages/TimelinePage'
import CertificatePage from './pages/CertificatePage'
import VideoCallPage from './pages/VideoCallPage'

function ProtectedIntern({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="loading-screen"><div className="spinner" />Loading...</div>
  if (!user) return <Navigate to="/signin" replace />
  if (user.role !== 'intern') return <Navigate to="/admin/dashboard" replace />
  return children
}

function ProtectedAdmin({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="loading-screen"><div className="spinner" />Loading...</div>
  if (!user) return <Navigate to="/admin/login" replace />
  if (user.role !== 'admin') return <Navigate to="/dashboard" replace />
  return children
}

function RedirectIfLoggedIn({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="loading-screen"><div className="spinner" />Loading...</div>
  if (user?.role === 'intern') return <Navigate to="/dashboard" replace />
  if (user?.role === 'admin') return <Navigate to="/admin/dashboard" replace />
  return children
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/signup" element={<RedirectIfLoggedIn><SignUp /></RedirectIfLoggedIn>} />
          <Route path="/signin" element={<RedirectIfLoggedIn><SignIn /></RedirectIfLoggedIn>} />
          <Route path="/admin/login" element={<RedirectIfLoggedIn><AdminLogin /></RedirectIfLoggedIn>} />

          {/* Intern routes */}
          <Route path="/dashboard" element={<ProtectedIntern><InternDashboard /></ProtectedIntern>} />
          <Route path="/timeline" element={<ProtectedIntern><TimelinePage /></ProtectedIntern>} />
          <Route path="/certificate" element={<ProtectedIntern><CertificatePage /></ProtectedIntern>} />
          <Route path="/video-call" element={<ProtectedIntern><VideoCallPage /></ProtectedIntern>} />

          {/* Admin routes */}
          <Route path="/admin/dashboard" element={<ProtectedAdmin><AdminDashboard /></ProtectedAdmin>} />
          <Route path="/admin/intern/:id" element={<ProtectedAdmin><InternRecord /></ProtectedAdmin>} />
          <Route path="/admin/timeline" element={<ProtectedAdmin><AdminTimeline /></ProtectedAdmin>} />
          <Route path="/admin/video-call" element={<ProtectedAdmin><VideoCallPage /></ProtectedAdmin>} />

          <Route path="*" element={<Navigate to="/signin" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}