import { useState } from 'react'
const SECTION_TITLES = {
  overview:      'Dashboard Overview',
  verifications: 'ID Verifications',
  domains:       'Institution Domain Reviews',
  reports:       'Reported Profiles & Messages',
  users:         'All Students',
  banned:        'Banned Accounts',
  stats:         'Platform Statistics',
}

export default function AdminNav({ activeSection, admin, onMobileNav }) {
  return (
    <header className="bg-white border-b border-sand-200 px-6 sticky top-0 z-30 flex items-center justify-between" style={{ minHeight: '64px' }}>
      <div className="flex items-center gap-4 py-3">
        <button onClick={onMobileNav} className="lg:hidden text-forest-700 hover:text-forest-900 transition-colors shrink-0">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
        <div>
          <h1 className="font-display font-bold text-lg text-forest-900 leading-tight">
            {SECTION_TITLES[activeSection] || 'Admin'}
          </h1>
          <p className="font-mono text-[10px] text-sand-400 mt-0.5">NomadNest Admin Portal</p>
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <div className="hidden sm:flex items-center gap-2 bg-sand-50 border border-sand-200 rounded-2xl px-3 py-1.5">
          <div className="w-6 h-6 rounded-full bg-gradient-to-br from-rust-400 to-rust-600 flex items-center justify-center text-white font-display font-bold text-xs">
            {admin?.name?.[0] || 'A'}
          </div>
          <span className="font-body text-xs font-medium text-forest-800">{admin?.name}</span>
          <span className={`font-mono text-[9px] px-1.5 py-0.5 rounded-full ${admin?.role === 'superAdmin' ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>
            {admin?.role === 'superAdmin' ? 'Super Admin' : 'Admin'}
          </span>
        </div>
      </div>
    </header>
  )
}
