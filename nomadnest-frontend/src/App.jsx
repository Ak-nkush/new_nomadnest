import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import AdminLoginPage from './pages/admin/AdminLoginPage'
import AdminDashboardPage from './pages/admin/AdminDashboardPage'

import Navbar from './components/Navbar'
import LandingPage from './pages/LandingPage'
import LoginPage from './pages/auth/LoginPage'
import RegisterPage from './pages/auth/RegisterPage'
import OTPPage from './pages/auth/OTPPage'
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage'
import ResetPasswordPage from './pages/auth/ResetPasswordPage'
import ProfileCompletionPage from './pages/auth/ProfileCompletionPage'
import DashboardPage from './pages/dashboard/DashboardPage'
import OnboardingPage from './pages/onboarding/OnboardingPage'
import { getStoredAdmin } from './services/api'

function ProtectedRoute({ children }) {
  const { isLoggedIn } = useAuth()
  return isLoggedIn ? children : <Navigate to="/login" replace />
}

/** Logged-in users with incomplete profile must finish onboarding first. */
function ProtectedDashboardRoute({ children }) {
  const { isLoggedIn, isProfileComplete } = useAuth()
  if (!isLoggedIn) return <Navigate to="/login" replace />
  if (!isProfileComplete) return <Navigate to="/complete-profile" replace />
  return children
}

function AdminRoute({ children }) {
  const admin = getStoredAdmin()
  return admin ? children : <Navigate to="/admin" replace />
}

function GuestRoute({ children }) {
  const { isLoggedIn } = useAuth()
  return !isLoggedIn ? children : <Navigate to="/dashboard" replace />
}

function ProfileGuard({ children }) {
  const { isLoggedIn, isProfileComplete } = useAuth()
  if (!isLoggedIn) return <Navigate to="/login" replace />
  if (isProfileComplete) return <Navigate to="/dashboard" replace />
  return children
}

function DashboardSectionRoute({ section, params = {} }) {
  return (
    <ProtectedDashboardRoute>
      <DashboardPage initialSection={section} initialParams={params} />
    </ProtectedDashboardRoute>
  )
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<><Navbar /><LandingPage /></>} />

      <Route path="/login" element={<GuestRoute><LoginPage /></GuestRoute>} />
      <Route path="/register" element={<GuestRoute><RegisterPage /></GuestRoute>} />
      <Route path="/verify-otp" element={<OTPPage />} />
      <Route path="/forgot-password" element={<GuestRoute><ForgotPasswordPage /></GuestRoute>} />
      <Route path="/reset-password" element={<GuestRoute><ResetPasswordPage /></GuestRoute>} />
      <Route path="/complete-profile" element={<ProfileGuard><ProfileCompletionPage /></ProfileGuard>} />

      <Route path="/dashboard" element={<ProtectedDashboardRoute><DashboardPage /></ProtectedDashboardRoute>} />
      <Route path="/onboarding" element={<ProfileGuard><OnboardingPage /></ProfileGuard>} />
      <Route path="/discover" element={<DashboardSectionRoute section="discover" />} />
      <Route path="/requests" element={<DashboardSectionRoute section="requests" />} />
      <Route path="/messages" element={<DashboardSectionRoute section="messages" />} />
      <Route path="/trips" element={<DashboardSectionRoute section="trips" />} />
      <Route path="/profile" element={<DashboardSectionRoute section="profile" />} />
      <Route path="/preferences" element={<DashboardSectionRoute section="preferences" />} />
      <Route path="/settings/account" element={<DashboardSectionRoute section="account-settings" />} />
      <Route path="/settings/safety" element={<DashboardSectionRoute section="safety-center" />} />
      <Route path="/admin" element={<AdminLoginPage />} />
      <Route path="/admin/dashboard" element={<AdminRoute><AdminDashboardPage /></AdminRoute>} />

      <Route path="*" element={
        <div className="min-h-screen flex items-center justify-center bg-cream">
          <div className="text-center">
            <p className="font-display font-black text-6xl text-sand-300 mb-4">404</p>
            <p className="font-display font-bold text-xl text-forest-800 mb-2">Page not found</p>
            <a href="/" className="font-body text-sm text-rust-500 hover:underline">← Back to home</a>
          </div>
        </div>
      } />
    </Routes>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  )
}
