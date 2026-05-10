import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import Sidebar from '../../components/dashboard/Sidebar'
import DashboardNav from '../../components/dashboard/DashboardNav'
import DiscoverSection from '../../components/dashboard/DiscoverSection'
import RequestsSection from '../../components/dashboard/RequestsSection'
import MessagesSection from '../../components/dashboard/MessagesSection'
import TripsSection from '../../components/dashboard/TripsSection'
import ProfileSection from '../../components/dashboard/ProfileSection'
import AccountSettingsPage from '../settings/AccountSettingsPage'
import SafetyCenterPage from '../settings/SafetyCenterPage'
import OnboardingPage from '../onboarding/OnboardingPage'

const SECTION_ROUTES = {
  discover: '/discover',
  requests: '/requests',
  messages: '/messages',
  trips: '/trips',
  profile: '/profile',
  preferences: '/preferences',
  'account-settings': '/settings/account',
  'safety-center': '/settings/safety',
}

export default function DashboardPage({ initialSection = 'discover', initialParams = {} }) {
  const navigate = useNavigate()
  const location = useLocation()
  const [active, setActive] = useState(initialSection)
  const [navParams, setNavParams] = useState(initialParams)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)

  useEffect(() => {
    setActive(initialSection)
    setNavParams(location.state || initialParams)
  }, [initialSection, initialParams, location.state])

  const navigateTo = (section, params = {}) => {
    setActive(section)
    setNavParams(params)
    setMobileSidebarOpen(false)

    const targetPath = SECTION_ROUTES[section] || '/dashboard'
    const nextState = Object.keys(params).length ? params : null

    navigate(targetPath, nextState ? { state: nextState } : undefined)
  }

  return (
    <div className="min-h-screen bg-sand-50/60 flex">

      {/* Mobile overlay */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 bg-black/40 z-30 lg:hidden" onClick={() => setMobileSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <div className={`fixed top-0 left-0 h-full z-40 transition-transform duration-300 ${mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        <Sidebar
          active={active}
          onNavigate={(id) => navigateTo(id)}
          collapsed={sidebarCollapsed}
          onToggle={() => setSidebarCollapsed(c => !c)}
        />
      </div>

      {/* Main area */}
      <div className={`flex-1 flex flex-col min-w-0 transition-all duration-300 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-60'}`}>
        <DashboardNav onNavigate={(s) => navigateTo(s)}
          activeSection={active}
          onMobileNav={() => setMobileSidebarOpen(true)}
        />
        <main className="flex-1 p-5 sm:p-6 overflow-y-auto">
          {active === 'discover'          && <DiscoverSection onNavigate={(s) => navigateTo(s)} />}
          {active === 'requests'          && <RequestsSection onNavigate={navigateTo} />}
          {active === 'messages'          && <MessagesSection openConversationId={navParams.openConversationId} />}
          {active === 'trips'             && <TripsSection onNavigate={(s) => navigateTo(s)} />}
          {active === 'profile'           && <ProfileSection onNavigate={(s, p) => navigateTo(s, p)} />}
          {active === 'preferences'       && <OnboardingPage embedded onNavigate={(s) => navigateTo(s)} />}
          {active === 'account-settings'  && <AccountSettingsPage embedded />}
          {active === 'safety-center'     && <SafetyCenterPage embedded defaultSection={navParams.defaultSection || 'emergency'} />}
        </main>
      </div>
    </div>
  )
}
