import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { BADGE_CONFIG } from '../../utils/dashboardMeta'
import { connectionAPI, messageAPI } from '../../services/api'
import { onDataChanged } from '../../utils/dataSync'
import NomadNestLogo from '../NomadNestLogo'

const NAV = [
  {
    id: 'discover',
    label: 'Discover',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
      </svg>
    ),
  },
  {
    id: 'requests',
    label: 'Requests',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
    ),
  },
  {
    id: 'messages',
    label: 'Messages',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
      </svg>
    ),
  },
  {
    id: 'trips',
    label: 'My Trips',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
      </svg>
    ),
  },
  {
    id: 'profile',
    label: 'My Profile',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
      </svg>
    ),
  },
]

export default function Sidebar({ active, onNavigate, collapsed, onToggle }) {
  const { user, logout } = useAuth()
  const trustBadgeKey =
    user?.verificationLevel === 'fullyVerified'
      ? 'verifiedCompanion'
      : user?.verificationLevel === 'idVerified'
        ? 'trustedTraveller'
        : 'buildingTrust'
  const trustBadge = BADGE_CONFIG[trustBadgeKey] || BADGE_CONFIG.buildingTrust

  const [requestBadge, setRequestBadge] = useState(0)
  const [messageBadge, setMessageBadge] = useState(0)

  useEffect(() => {
    let mounted = true

    const loadBadges = async () => {
      try {
        const [reqRes, chatsRes] = await Promise.all([
          connectionAPI.getRequests(),
          messageAPI.getChats(),
        ])

        const received = reqRes?.data?.received || []
        const pendingIncoming = received.filter((r) => (r.status || 'pending') === 'pending').length

        // Unread calculation: if lastMessage exists and current user is not in readBy, count it.
        const chats = chatsRes?.data || []
        const myId = user?._id
        const unread = chats.reduce((acc, c) => {
          const m = c?.lastMessage
          if (!m || !myId) return acc
          const readBy = Array.isArray(m.readBy) ? m.readBy.map((x) => x?.toString?.() || String(x)) : []
          const isRead = readBy.includes(String(myId))
          return acc + (isRead ? 0 : 1)
        }, 0)

        if (!mounted) return
        setRequestBadge(pendingIncoming)
        setMessageBadge(unread)
      } catch {
        if (!mounted) return
        setRequestBadge(0)
        setMessageBadge(0)
      }
    }

    loadBadges()
    const unsubscribe = onDataChanged(() => {
      loadBadges()
    })

    return () => {
      mounted = false
      unsubscribe()
    }
  }, [user?._id])

  const navWithBadges = useMemo(() => {
    return NAV.map((item) => {
      if (item.id === 'requests') return { ...item, badge: requestBadge }
      if (item.id === 'messages') return { ...item, badge: messageBadge }
      return { ...item, badge: item.badge || 0 }
    })
  }, [requestBadge, messageBadge])

  return (
    <aside className={`
      fixed left-0 top-0 h-full z-40 bg-forest-900 flex flex-col transition-all duration-300
      ${collapsed ? 'w-16' : 'w-60'}
    `}>
      {/* Logo */}
      <div className={`flex items-center gap-3 px-4 py-5 border-b border-white/10 ${collapsed ? 'justify-center' : ''}`}>
        <NomadNestLogo theme="dark" showWordmark={!collapsed} className={collapsed ? 'justify-center' : ''} />
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-4 px-2 space-y-1 ">
        {navWithBadges.map((item) => {
          const isActive = active === item.id
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`
                w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group relative
                ${isActive
                  ? 'bg-rust-500 text-white'
                  : 'text-cream/60 hover:bg-white/8 hover:text-cream'
                }
                ${collapsed ? 'justify-center' : ''}
              `}
            >
              <span className="shrink-0">{item.icon}</span>
              {!collapsed && (
                <span className="font-body text-sm font-medium flex-1 text-left">{item.label}</span>
              )}
              {!collapsed && item.badge > 0 && (
                <span className="bg-rust-400 text-white text-[10px] font-mono font-bold w-5 h-5 rounded-full flex items-center justify-center shrink-0">
                  {item.badge}
                </span>
              )}
              {collapsed && item.badge > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-rust-400 rounded-full" />
              )}
              {/* Tooltip when collapsed */}
              {collapsed && (
                <div className="absolute left-full ml-2 px-2.5 py-1 bg-forest-800 text-cream text-xs font-body rounded-lg opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap transition-opacity z-50">
                  {item.label}
                </div>
              )}
            </button>
          )
        })}

        {/* Divider */}
        <div className="h-px bg-white/10 mx-2 my-2" />

        {/* Preferences */}
        <button
          onClick={() => onNavigate('preferences')}
          className={`
            w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group relative
            ${active === 'preferences' ? 'bg-rust-500 text-white' : 'text-cream/60 hover:bg-white/8 hover:text-cream'}
            ${collapsed ? 'justify-center' : ''}
          `}
        >
          <span className="shrink-0">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
            </svg>
          </span>
          {!collapsed && <span className="font-body text-sm font-medium">Trip & Preferences</span>}
          {collapsed && (
            <div className="absolute left-full ml-2 px-2.5 py-1 bg-forest-800 text-cream text-xs font-body rounded-lg opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap transition-opacity z-50">
              Trip & Preferences
            </div>
          )}
        </button>

        {/* Account Settings */}
        <button
          onClick={() => onNavigate('account-settings')}
          className={`
            w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group relative
            ${active === 'account-settings' ? 'bg-rust-500 text-white' : 'text-cream/60 hover:bg-white/8 hover:text-cream'}
            ${collapsed ? 'justify-center' : ''}
          `}
        >
          <span className="shrink-0">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </span>
          {!collapsed && <span className="font-body text-sm font-medium">Account Settings</span>}
          {collapsed && (
            <div className="absolute left-full ml-2 px-2.5 py-1 bg-forest-800 text-cream text-xs font-body rounded-lg opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap transition-opacity z-50">
              Account Settings
            </div>
          )}
        </button>

        {/* Safety Center */}
        <button
          onClick={() => onNavigate('safety-center')}
          className={`
            w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group relative
            ${active === 'safety-center' ? 'bg-rust-500 text-white' : 'text-cream/60 hover:bg-white/8 hover:text-cream'}
            ${collapsed ? 'justify-center' : ''}
          `}
        >
          <span className="shrink-0">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
          </span>
          {!collapsed && <span className="font-body text-sm font-medium">Safety Center</span>}
          {collapsed && (
            <div className="absolute left-full ml-2 px-2.5 py-1 bg-forest-800 text-cream text-xs font-body rounded-lg opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap transition-opacity z-50">
              Safety Center
            </div>
          )}
        </button>
      </nav>

      {/* User card at bottom */}
      <div className={`border-t border-white/10 p-3`}>
        {!collapsed ? (
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-rust-400 to-rust-600 flex items-center justify-center text-white font-display font-bold text-sm shrink-0">
              {(user?.name || user?.fullName || 'N')[0]}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-body text-xs font-semibold text-cream truncate">{user?.name || user?.fullName || 'Student'}</p>
              <span className={`inline-flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.5 rounded-full ${trustBadge.color}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${trustBadge.dot}`} />
                {trustBadge.label}
              </span>
            </div>
            <button
              onClick={logout}
              className="text-cream/40 hover:text-rust-400 transition-colors shrink-0"
              title="Logout"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
            </button>
          </div>
        ) : (
          <button
            onClick={logout}
            className="w-full flex justify-center text-cream/40 hover:text-rust-400 transition-colors py-1"
            title="Logout"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
          </button>
        )}

        {/* Collapse toggle */}
        <button
          onClick={onToggle}
          className="w-full flex items-center justify-center mt-3 text-cream/30 hover:text-cream/70 transition-colors"
        >
          <svg className={`w-4 h-4 transition-transform duration-300 ${collapsed ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
          </svg>
        </button>
      </div>
    </aside>
  )
}
