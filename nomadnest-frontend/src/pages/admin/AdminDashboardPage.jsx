import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import AdminSidebar from '../../components/admin/AdminSidebar'
import AdminNav from '../../components/admin/AdminNav'
import AdminOverview from '../../components/admin/AdminOverview'
import AdminVerifications from '../../components/admin/AdminVerifications'
import AdminReports from '../../components/admin/AdminReports'
import AdminUsers from '../../components/admin/AdminUsers'
import AdminBanned from '../../components/admin/AdminBanned'
import AdminStats from '../../components/admin/AdminStats'
import AdminDomains from '../../components/admin/AdminDomains'
import { clearStoredAdmin, getStoredAdmin } from '../../services/api'

export default function AdminDashboardPage() {
  const navigate  = useNavigate()
  const [admin, setAdmin]     = useState(null)
  const [active, setActive]   = useState('overview')
  const [collapsed, setCollapsed] = useState(false)
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)

  useEffect(() => {
    const stored = getStoredAdmin()
    if (!stored) { navigate('/admin'); return }
    setAdmin(stored)
  }, [navigate])

  if (!admin) return null

  const navigateTo = (section) => {
    setActive(section)
    setMobileSidebarOpen(false)
  }

  const handleLogout = () => {
    clearStoredAdmin()
    navigate('/admin')
  }

  return (
    <div className="min-h-screen bg-sand-50/60 flex">

      {/* Mobile overlay */}
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-30 lg:hidden"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div className={`fixed top-0 left-0 h-full z-40 transition-transform duration-300 ${mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        <AdminSidebar
          active={active}
          onNavigate={navigateTo}
          collapsed={collapsed}
          onToggle={() => setCollapsed(c => !c)}
          admin={admin}
          onLogout={handleLogout}
        />
      </div>

      {/* Main */}
      <div className={`flex-1 flex flex-col min-w-0 transition-all duration-300 ${collapsed ? 'lg:ml-16' : 'lg:ml-60'}`}>
        <AdminNav
          activeSection={active}
          admin={admin}
          onMobileNav={() => setMobileSidebarOpen(true)}
        />
        <main className="flex-1 p-5 sm:p-6 overflow-y-auto w-full">
          {active === 'overview'       && <AdminOverview   onNavigate={navigateTo} />}
          {active === 'verifications'  && <AdminVerifications />}
          {active === 'domains'        && <AdminDomains />}
          {active === 'reports'        && <AdminReports />}
          {active === 'users'          && <AdminUsers />}
          {active === 'banned'         && <AdminBanned />}
          {active === 'stats'          && <AdminStats />}
        </main>
      </div>
    </div>
  )
}
