import { useEffect, useState } from 'react'
import { adminAPI } from '../../services/api'
import NomadNestLogo from '../NomadNestLogo'

const NAV = [
  {
    id: 'overview',
    label: 'Overview',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
      </svg>
    ),
  },
  {
    id: 'verifications',
    label: 'ID Verifications',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0m-5 8a2 2 0 100-4 2 2 0 000 4zm0 0c1.306 0 2.417.835 2.83 2M9 14a3.001 3.001 0 00-2.83 2M15 11h3m-3 4h2" />
      </svg>
    ),
  },
  {
    id: 'domains',
    label: 'Email Domains',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
      </svg>
    ),
  },
  {
    id: 'reports',
    label: 'Reports',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
      </svg>
    ),
  },
  {
    id: 'users',
    label: 'All Students',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
    ),
  },
  {
    id: 'banned',
    label: 'Banned Accounts',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
      </svg>
    ),
  },
  {
    id: 'stats',
    label: 'Platform Stats',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
      </svg>
    ),
  },
]

export default function AdminSidebar({ active, onNavigate, collapsed, onToggle, admin, onLogout }) {
  const isSuperAdmin = admin?.role === 'superAdmin'
  const [counts, setCounts] = useState({ verifications: 0, domains: 0, reports: 0 })

  useEffect(() => {
    let mounted = true

    ;(async () => {
      try {
        const [statsRes, reportsRes] = await Promise.all([
          adminAPI.getStats(),
          adminAPI.getReports('status=pending'),
        ])

        if (!mounted) return

        setCounts({
          verifications: statsRes?.data?.pendingActions?.verifications || 0,
          domains: statsRes?.data?.pendingActions?.domainReviews || 0,
          reports: reportsRes?.data?.reports?.length ?? statsRes?.data?.pendingActions?.reports ?? 0,
        })
      } catch {
        if (!mounted) return
        setCounts({ verifications: 0, domains: 0, reports: 0 })
      }
    })()

    return () => {
      mounted = false
    }
  }, [active])

  const navItems = NAV.map((item) => ({
    ...item,
    badge: item.id === 'verifications'
      ? counts.verifications
      : item.id === 'domains'
        ? counts.domains
      : item.id === 'reports'
        ? counts.reports
        : 0,
  }))

  return (
    <aside className={`fixed left-0 top-0 h-full z-40 bg-forest-900 flex flex-col transition-all duration-300 ${collapsed ? 'w-16' : 'w-60'}`}>

      {/* Logo */}
      <div className={`flex items-center gap-3 px-4 py-5 border-b border-white/10 ${collapsed ? 'justify-center' : ''}`}>
        <div>
          <NomadNestLogo theme="dark" showWordmark={!collapsed} className={collapsed ? 'justify-center' : ''} />
          {!collapsed && <span className="block mt-1 font-mono text-[10px] text-rust-400 tracking-widest uppercase">Admin</span>}
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 py-4 px-2 space-y-1">
        {navItems.map(item => {
          const isActive = active === item.id
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group relative
                ${isActive ? 'bg-rust-500 text-white' : 'text-cream/60 hover:bg-white/8 hover:text-cream'}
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
              {collapsed && (
                <div className="absolute left-full ml-2 px-2.5 py-1 bg-forest-800 text-cream text-xs font-body rounded-lg opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap transition-opacity z-50">
                  {item.label}
                </div>
              )}
            </button>
          )
        })}
      </nav>

      {/* User card */}
      <div className="border-t border-white/10 p-3">
        {!collapsed ? (
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-rust-400 to-rust-600 flex items-center justify-center text-white font-display font-bold text-sm shrink-0">
              {admin?.name?.[0] || 'A'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-body text-xs font-semibold text-cream truncate">{admin?.name}</p>
              <span className={`inline-flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.5 rounded-full ${isSuperAdmin ? 'bg-amber-900/40 text-amber-300' : 'bg-emerald-900/40 text-emerald-300'}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${isSuperAdmin ? 'bg-amber-400' : 'bg-emerald-500'}`} />
                {isSuperAdmin ? 'Super Admin' : 'Admin'}
              </span>
            </div>
            <button
              onClick={onLogout}
              className="text-cream/40 hover:text-rust-400 transition-colors shrink-0"
              title="Logout"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
            </button>
          </div>
        ) : (
          <button onClick={onLogout} className="w-full flex justify-center text-cream/40 hover:text-rust-400 transition-colors py-1" title="Logout">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
          </button>
        )}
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
