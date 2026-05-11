import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { VERIFICATION_CONFIG } from '../../utils/dashboardMeta'
import { safetyAPI, userAPI } from '../../services/api'
import { emitDataChanged } from '../../utils/dataSync'

// ─── Shared ───────────────────────────────────────────────────────────────────

function SectionCard({ children, className = '' }) {
  return <div className={`bg-white border border-sand-200 rounded-2xl p-6 sm:p-8 ${className}`}>{children}</div>
}

function SectionTitle({ title, subtitle }) {
  return (
    <div className="mb-6 pb-5 border-b border-sand-100">
      <h2 className="font-display font-bold text-2xl text-forest-900">{title}</h2>
      {subtitle && <p className="font-body text-sm text-forest-600/70 mt-1">{subtitle}</p>}
    </div>
  )
}

function InputField({ label, id, type = 'text', placeholder, value, onChange, hint, error, required }) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={id} className="font-body text-sm font-medium text-forest-800">
          {label}{required && <span className="text-rust-500 ml-0.5">*</span>}
        </label>
      )}
      <input id={id} type={type} placeholder={placeholder} value={value} onChange={onChange}
        className={`w-full font-body text-sm text-forest-900 bg-white border rounded-xl px-4 py-3 placeholder:text-sand-400 outline-none transition-all
          ${error ? 'border-red-300 focus:border-red-400 focus:ring-2 focus:ring-red-100' : 'border-sand-200 focus:border-forest-700 focus:ring-2 focus:ring-forest-700/10'}`}
      />
      {error && <p className="font-body text-xs text-red-500">{error}</p>}
      {hint && !error && <p className="font-body text-xs text-forest-600/50">{hint}</p>}
    </div>
  )
}

function SaveBtn({ loading, saved, onClick, label = 'Save Changes' }) {
  return (
    <button onClick={onClick} disabled={loading || saved}
      className={`flex items-center gap-2 font-body text-sm font-semibold px-6 py-3 rounded-xl transition-all duration-300 disabled:opacity-60 ${
        saved ? 'bg-emerald-500 text-white' : 'bg-forest-800 text-cream hover:bg-rust-500 shadow-sm hover:shadow-md'
      }`}>
      {saved ? (
        <><svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>Saved!</>
      ) : loading ? (
        <><svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>Saving...</>
      ) : label}
    </button>
  )
}

// ════════════════════════════════════════════════════════════
// SECTIONS
// ════════════════════════════════════════════════════════════

// ─── Blocked Users ────────────────────────────────────────────────────────────
function BlockedUsersSection({ blocked = [], onUnblock }) {
  const [unblocking, setUnblocking] = useState(null)
  const [confirmId, setConfirmId] = useState(null)

  const handleUnblock = async (id) => {
    setUnblocking(id)
    await onUnblock?.(id)
    setUnblocking(null)
    setConfirmId(null)
  }

  const formatDate = d => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

  return (
    <SectionCard>
      <SectionTitle title="Blocked Users" subtitle="Students you've blocked are hidden from your matches, search results and cannot message you." />

      {blocked.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="w-16 h-16 bg-sand-100 rounded-full flex items-center justify-center mb-4">
            <span className="text-3xl">🚫</span>
          </div>
          <p className="font-display font-bold text-lg text-forest-900 mb-1">No blocked users</p>
          <p className="font-body text-sm text-sand-500">Students you block will appear here.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {blocked.map(user => {
            const verif = VERIFICATION_CONFIG[user.verificationLevel]
            const isConfirming = confirmId === user._id
            return (
              <div key={user._id} className="flex items-start gap-4 p-4 bg-sand-50 border border-sand-200 rounded-2xl hover:border-sand-300 transition-all">
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-sand-300 to-sand-400 flex items-center justify-center text-white font-display font-bold text-base shrink-0">
                  {user.fullName[0]}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-0.5">
                    <p className="font-body text-sm font-semibold text-forest-900">{user.fullName}</p>
                    <span className={`font-mono text-[9px] border rounded-full px-1.5 py-0.5 ${verif.bg} ${verif.color}`}>
                      {verif.label}
                    </span>
                  </div>
                  <p className="font-body text-xs text-forest-600/60 mb-1">{user.university}</p>
                  <div className="flex items-center gap-3 flex-wrap">
                    <span className="font-mono text-[10px] text-sand-500">Blocked {formatDate(user.blockedAt)}</span>
                    {user.reason && (
                      <span className="font-body text-[10px] text-forest-600/50 bg-sand-100 px-2 py-0.5 rounded-full">
                        {user.reason}
                      </span>
                    )}
                  </div>
                </div>

                <div className="shrink-0">
                  {!isConfirming ? (
                    <button onClick={() => setConfirmId(user._id)}
                      className="font-body text-xs font-medium border border-sand-300 text-forest-700 px-4 py-2 rounded-xl hover:border-forest-700/40 hover:bg-white transition-all">
                      Unblock
                    </button>
                  ) : (
                    <div className="flex flex-col items-end gap-1.5">
                      <p className="font-body text-xs text-forest-700 text-right">Unblock this user?</p>
                      <div className="flex gap-2">
                        <button onClick={() => setConfirmId(null)}
                          className="font-body text-xs text-sand-500 hover:text-forest-700 px-3 py-1.5 rounded-lg hover:bg-sand-100 transition-all">
                          Cancel
                        </button>
                        <button onClick={() => handleUnblock(user._id)} disabled={unblocking === user._id}
                          className="font-body text-xs font-semibold bg-forest-800 text-cream px-4 py-1.5 rounded-lg hover:bg-rust-500 transition-all disabled:opacity-60">
                          {unblocking === user._id ? 'Unblocking...' : 'Yes, unblock'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )
          })}

          <div className="bg-amber-50 border border-amber-100 rounded-xl px-4 py-3 mt-2 flex items-start gap-2">
            <span className="text-base shrink-0">💡</span>
            <p className="font-body text-xs text-amber-700/80 leading-relaxed">
              Unblocking a user restores them in your matches and search results. They will not be notified that you blocked or unblocked them.
            </p>
          </div>
        </div>
      )}
    </SectionCard>
  )
}

// ─── Reports History ──────────────────────────────────────────────────────────
function ReportsSection({ reports = [] }) {
  const STATUS_CONFIG = {
    pending: { label: 'Pending Review', color: 'bg-sand-100 text-sand-700 border-sand-200' },
    underReview: { label: 'Under Review', color: 'bg-blue-50 text-blue-700 border-blue-200' },
    resolved: { label: 'Resolved', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    dismissed: { label: 'Dismissed', color: 'bg-sand-100 text-sand-500 border-sand-200' },
  }

  const ACTION_CONFIG = {
    warned: { label: 'User Warned', color: 'text-amber-600' },
    suspended: { label: 'Account Suspended', color: 'text-orange-600' },
    banned: { label: 'Account Banned', color: 'text-red-600' },
    reviewRemoved: { label: 'Content Removed', color: 'text-blue-600' },
    noAction: { label: 'No Action Taken', color: 'text-sand-500' },
  }

  const REASON_LABELS = {
    fakeProfile: 'Fake Profile',
    harassment: 'Harassment',
    spam: 'Spam',
    inappropriateBehaviour: 'Inappropriate Behaviour',
    safetyConcern: 'Safety Concern',
  }

  const formatDate = d => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

  return (
    <SectionCard>
      <SectionTitle title="Reports Submitted" subtitle="Reports you've submitted against other students. You'll be notified once an admin reviews each report." />

      {reports.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <span className="text-4xl mb-4">📋</span>
          <p className="font-display font-bold text-lg text-forest-900 mb-1">No reports submitted</p>
          <p className="font-body text-sm text-sand-500">Reports you submit will appear here with their status.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {reports.map(report => {
            const status = STATUS_CONFIG[report.status]
            const action = report.actionTaken ? ACTION_CONFIG[report.actionTaken] : null
            return (
              <div key={report._id} className="border border-sand-200 rounded-2xl overflow-hidden">
                <div className="px-5 py-4 bg-sand-50/60 flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-lg shrink-0 ${
                      report.type === 'profile' ? 'bg-orange-100' : 'bg-blue-100'
                    }`}>
                      {report.type === 'profile' ? '👤' : '💬'}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-body text-sm font-semibold text-forest-900">
                          {report.type === 'profile' ? 'Profile Report' : 'Message Report'}
                        </p>
                        <span className="font-mono text-[10px] bg-forest-800/8 text-forest-800 px-2 py-0.5 rounded-full">
                          {REASON_LABELS[report.reason]}
                        </span>
                      </div>
                      <p className="font-mono text-[10px] text-sand-400 mt-0.5">
                        Reported {formatDate(report.createdAt)}
                        {report.resolvedAt && ` · Resolved ${formatDate(report.resolvedAt)}`}
                      </p>
                    </div>
                  </div>
                  <span className={`font-mono text-[10px] font-semibold border rounded-full px-2.5 py-1 shrink-0 ${status.color}`}>
                    {status.label}
                  </span>
                </div>

                <div className="px-5 py-4 flex flex-col gap-3">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-wide text-sand-500 mb-1">Your description</p>
                    <p className="font-body text-sm text-forest-700/80 leading-relaxed">{report.description}</p>
                  </div>

                  {action && (
                    <div className="flex items-center gap-2 bg-sand-50 border border-sand-100 rounded-xl px-4 py-2.5">
                      <svg className="w-4 h-4 text-sand-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                      </svg>
                      <p className="font-body text-xs text-forest-700">
                        Admin action: <span className={`font-semibold ${action.color}`}>{action.label}</span>
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )
          })}

          <div className="bg-forest-800/5 border border-forest-800/10 rounded-xl px-4 py-3 flex items-start gap-2">
            <span className="text-base shrink-0">🛡️</span>
            <p className="font-body text-xs text-forest-700/70 leading-relaxed">
              All reports are reviewed by NomadNest admins. Outcomes are final. Your identity is kept confidential during all investigations.
            </p>
          </div>
        </div>
      )}
    </SectionCard>
  )
}

// ─── Emergency Contact ────────────────────────────────────────────────────────
function EmergencyContactSection({ user, onSaveEmergency }) {
  const [form, setForm] = useState({
    name: user?.emergencyContact?.name || '',
    phone: user?.emergencyContact?.phone || '',
    email: user?.emergencyContact?.email || '',
    relation: user?.emergencyContact?.relation || '',
  })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [saved, setSaved] = useState(false)

  const RELATIONS = ['Father', 'Mother', 'Sibling', 'Guardian', 'Friend', 'Other']

  const set = f => e => { setForm(p => ({ ...p, [f]: e.target.value })); setErrors(er => ({ ...er, [f]: '' })) }

  const handleSave = async () => {
    const e = {}
    if (!form.name.trim()) e.name = 'Contact name is required'
    if (!form.phone.trim()) e.phone = 'Phone number is required'
    if (!form.email.includes('@')) e.email = 'Valid email is required'
    if (!form.relation) e.relation = 'Select a relationship'
    setErrors(e)
    if (Object.keys(e).length > 0) return
    setLoading(true)
    await onSaveEmergency?.(form)
    setLoading(false); setSaved(true)
    setTimeout(() => setSaved(false), 3000)
  }

  return (
    <SectionCard>
      <SectionTitle title="Emergency Contact" subtitle="Your trusted contact receives automatic alerts when your trip starts, ends, or goes overdue." />
      <div className="max-w-md flex flex-col gap-5">

        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3">
          <span className="text-2xl shrink-0">🆘</span>
          <div>
            <p className="font-body text-sm font-semibold text-amber-800 mb-1">When alerts are sent</p>
            <div className="flex flex-col gap-1.5">
              {[
                { icon: '🟢', text: 'When your trip starts' },
                { icon: '🏁', text: 'When your trip ends' },
                { icon: '⚠️', text: 'If no check-in within 24hrs after return date' },
              ].map(item => (
                <div key={item.text} className="flex items-center gap-2">
                  <span className="text-sm shrink-0">{item.icon}</span>
                  <p className="font-body text-xs text-amber-700/80">{item.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <InputField label="Contact Name" id="ecName" placeholder="Full name" value={form.name}
          onChange={set('name')} error={errors.name} required />

        <InputField label="Phone Number" id="ecPhone" type="tel" placeholder="+91 98765 43210"
          value={form.phone} onChange={set('phone')} error={errors.phone} required
          hint="International format e.g. +919876543210" />

        <InputField label="Email Address" id="ecEmail" type="email" placeholder="contact@email.com"
          value={form.email} onChange={set('email')} error={errors.email} required />

        <div>
          <label className="font-body text-sm font-medium text-forest-800 mb-2 block">
            Relationship <span className="text-rust-500">*</span>
          </label>
          <div className="flex flex-wrap gap-2">
            {RELATIONS.map(r => (
              <button key={r} type="button"
                onClick={() => { setForm(f => ({ ...f, relation: r })); setErrors(e => ({ ...e, relation: '' })) }}
                className={`font-body text-sm px-4 py-2 rounded-xl border transition-all duration-200 ${
                  form.relation === r
                    ? 'bg-forest-800 border-forest-800 text-cream'
                    : 'bg-white border-sand-200 text-forest-700 hover:border-forest-700/40'
                }`}>
                {r}
              </button>
            ))}
          </div>
          {errors.relation && <p className="font-body text-xs text-red-500 mt-1.5">{errors.relation}</p>}
        </div>

        <div className="bg-forest-800/5 border border-forest-800/10 rounded-xl px-4 py-3">
          <p className="font-body text-xs text-forest-700/70 leading-relaxed">
            🔒 Your emergency contact's details are <span className="font-semibold">never shown publicly</span>. They are only used to send automated trip safety alerts and are stored securely.
          </p>
        </div>

        <div className="flex justify-end pt-1">
          <SaveBtn loading={loading} saved={saved} onClick={handleSave} />
        </div>
      </div>
    </SectionCard>
  )
}

// ─── Trip Visibility ──────────────────────────────────────────────────────────
function TripVisibilitySection({ user, onSaveVisibility }) {
  const [visibility, setVisibility] = useState(user?.tripVisibility || 'public')
  const [loading, setLoading] = useState(false)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    setVisibility(user?.tripVisibility || 'public')
  }, [user?.tripVisibility])

  const OPTIONS = [
    {
      value: 'public',
      label: 'Public',
      icon: '🌐',
      desc: 'All verified students on NomadNest can discover your trips and send connection requests.',
      badge: 'Recommended',
      badgeColor: 'bg-emerald-100 text-emerald-700',
    },
    {
      value: 'connectionsOnly',
      label: 'Connections Only',
      icon: '🤝',
      desc: 'Only students you are already connected with can see your trip plans.',
      badge: 'Private',
      badgeColor: 'bg-blue-100 text-blue-700',
    },
    {
      value: 'private',
      label: 'Private',
      icon: '🔒',
      desc: 'Your trips are completely hidden from discovery. No one can find or connect with you via trips.',
      badge: 'Hidden',
      badgeColor: 'bg-sand-100 text-sand-600',
    },
  ]

  const handleSave = async () => {
    setLoading(true)
    try {
      await onSaveVisibility?.(visibility)
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } finally {
      setLoading(false)
    }
  }

  return (
    <SectionCard>
      <SectionTitle title="Trip Visibility" subtitle="Control who can discover your travel plans. This is your default setting — you can override it per trip." />
      <div className="max-w-lg flex flex-col gap-5">

        <div className="flex flex-col gap-3">
          {OPTIONS.map(opt => {
            const isSelected = visibility === opt.value
            return (
              <button key={opt.value} type="button" onClick={() => setVisibility(opt.value)}
                className={`flex items-start gap-4 p-5 rounded-2xl border-2 text-left transition-all duration-200 ${
                  isSelected ? 'bg-forest-800 border-forest-800 shadow-lg' : 'bg-white border-sand-200 hover:border-forest-700/40 hover:bg-sand-50'
                }`}>
                <span className="text-2xl shrink-0 mt-0.5">{opt.icon}</span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <p className={`font-display font-bold text-base ${isSelected ? 'text-cream' : 'text-forest-900'}`}>{opt.label}</p>
                    <span className={`font-mono text-[9px] font-semibold px-2 py-0.5 rounded-full ${
                      isSelected ? 'bg-white/20 text-cream' : opt.badgeColor
                    }`}>{opt.badge}</span>
                  </div>
                  <p className={`font-body text-xs leading-relaxed ${isSelected ? 'text-cream/70' : 'text-forest-600/70'}`}>
                    {opt.desc}
                  </p>
                </div>
                {isSelected && (
                  <svg className="w-5 h-5 text-rust-400 shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                )}
              </button>
            )
          })}
        </div>

        <div className="bg-sand-50 border border-sand-200 rounded-xl px-4 py-3 flex items-start gap-2">
          <span className="text-base shrink-0">💡</span>
          <p className="font-body text-xs text-forest-700/70 leading-relaxed">
            This sets your <span className="font-semibold">default</span> visibility. When you post a trip through Travel Preferences, you can choose a different setting for that specific trip.
          </p>
        </div>

        <div className="flex justify-end pt-1">
          <SaveBtn loading={loading} saved={saved} onClick={handleSave} />
        </div>
      </div>
    </SectionCard>
  )
}

// ─── Safety Tips ─────────────────────────────────────────────────────────────
function SafetyTipsSection() {
  const tips = [
    {
      category: 'Before Your Trip',
      icon: '📋',
      color: 'bg-blue-50 border-blue-200',
      headerColor: 'text-blue-800',
      items: [
        'Always verify your companion\'s Gold or Green badge before confirming plans',
        'Check their trust score and reviews from previous travel companions',
        'Video call your companion at least once before meeting in person',
        'Share your trip itinerary with your emergency contact separately',
        'Keep your emergency contact details up to date in the Safety Center',
      ],
    },
    {
      category: 'During Your Trip',
      icon: '🚦',
      color: 'bg-amber-50 border-amber-200',
      headerColor: 'text-amber-800',
      items: [
        'Enable emergency contact alerts so your family is automatically notified',
        'Use the Check In feature before your return date to prevent overdue alerts',
        'Meet your companion for the first time in a public place',
        'Keep a copy of your companion\'s contact and university details offline',
        'Trust your instincts — if something feels wrong, contact NomadNest support',
      ],
    },
    {
      category: 'Protecting Your Account',
      icon: '🔐',
      color: 'bg-emerald-50 border-emerald-200',
      headerColor: 'text-emerald-800',
      items: [
        'Enable Two-Factor Authentication in Account Settings',
        'Never share your OTP or password with anyone, including NomadNest staff',
        'Report any suspicious profiles or messages immediately',
        'Block users who make you uncomfortable — they are never notified',
        'Keep your student email access secure — it\'s your identity on NomadNest',
      ],
    },
    {
      category: 'Red Flags to Watch',
      icon: '🚩',
      color: 'bg-red-50 border-red-200',
      headerColor: 'text-red-800',
      items: [
        'Profiles with mismatched university names and email domains',
        'Students who ask to communicate outside NomadNest immediately',
        'Requests for money, personal ID scans, or financial information',
        'Profiles without a profile photo or with a very low trust score',
        'Companions who are reluctant to video call before meeting',
      ],
    },
  ]

  return (
    <SectionCard>
      <SectionTitle title="Safety Guidelines" subtitle="Best practices to stay safe while travelling with NomadNest companions." />

      <div className="flex flex-col gap-5">
        {tips.map(section => (
          <div key={section.category} className={`rounded-2xl border p-5 ${section.color}`}>
            <div className="flex items-center gap-2 mb-4">
              <span className="text-xl">{section.icon}</span>
              <h3 className={`font-display font-bold text-base ${section.headerColor}`}>{section.category}</h3>
            </div>
            <div className="flex flex-col gap-2.5">
              {section.items.map((tip, i) => (
                <div key={i} className="flex items-start gap-3">
                  <div className="w-5 h-5 rounded-full bg-white/70 flex items-center justify-center shrink-0 mt-0.5">
                    <span className="font-mono text-[10px] font-bold text-forest-800">{i + 1}</span>
                  </div>
                  <p className="font-body text-sm text-forest-800/80 leading-relaxed">{tip}</p>
                </div>
              ))}
            </div>
          </div>
        ))}

        <div className="bg-forest-900 rounded-2xl p-5 flex items-start gap-4">
          <span className="text-3xl shrink-0">🆘</span>
          <div>
            <p className="font-display font-bold text-base text-cream mb-1">Need help immediately?</p>
            <p className="font-body text-sm text-cream/70 mb-3">
              If you feel unsafe or are in an emergency, contact local authorities first. Then report the incident to NomadNest.
            </p>
            <div className="flex gap-3 flex-wrap">
              <a href="tel:112" className="flex items-center gap-2 bg-red-500 hover:bg-red-400 text-white font-body text-sm font-semibold px-4 py-2.5 rounded-xl transition-all">
                📞 Call 112 (Emergency)
              </a>
              <button className="flex items-center gap-2 border border-white/20 text-cream font-body text-sm font-medium px-4 py-2.5 rounded-xl hover:bg-white/10 transition-all">
                📧 Contact NomadNest Support
              </button>
            </div>
          </div>
        </div>
      </div>
    </SectionCard>
  )
}

// ════════════════════════════════════════════════════════════
// MAIN PAGE
// ════════════════════════════════════════════════════════════

const SECTIONS = [
  { id: 'blocked', label: 'Blocked Users', icon: '🚫', component: BlockedUsersSection },
  { id: 'reports', label: 'Reports History', icon: '📋', component: ReportsSection },
  { id: 'emergency', label: 'Emergency Contact', icon: '🆘', component: EmergencyContactSection },
  { id: 'visibility', label: 'Trip Visibility', icon: '👁️', component: TripVisibilitySection },
  { id: 'tips', label: 'Safety Guidelines', icon: '🛡️', component: SafetyTipsSection },
]

export default function SafetyCenterPage({ defaultSection = 'emergency' }) {
  const [activeSection, setActiveSection] = useState(defaultSection)
  const { user, setUser } = useAuth()
  const [blockedUsers, setBlockedUsers] = useState([])
  const [reports, setReports] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    ;(async () => {
      try {
        const [blockedRes, reportsRes] = await Promise.all([
          safetyAPI.getBlocked(),
          safetyAPI.getReports(),
        ])
        setBlockedUsers(((blockedRes?.data) || []).map((u) => ({
          _id: u._id,
          fullName: u.name || 'Unknown',
          university: u.university || 'Unknown University',
          verificationLevel: u.verificationLevel || 'unverified',
          blockedAt: new Date().toISOString(),
          reason: '',
        })))
        setReports(((reportsRes?.data) || []).map((r) => ({
          _id: r._id,
          type: r.tripId ? 'trip' : 'profile',
          reason: r.reason,
          reportedName: r.reportedUserId?.name || 'Unknown user',
          status: r.status || 'pending',
          actionTaken: r.actionTaken || null,
          description: r.description,
          createdAt: r.createdAt,
          resolvedAt: ['resolved', 'dismissed'].includes(r.status) ? r.updatedAt : null,
        })))
      } catch (err) {
        setError(err.message || 'Could not load safety data')
      }
    })()
  }, [])
  const current = SECTIONS.find(s => s.id === activeSection)
  const ActiveComponent = current?.component

  return (
    <div className="min-h-screen bg-sand-50/60">

      <div className="max-w-6xl mx-auto px-6 py-8">
        <div className="grid lg:grid-cols-[260px_1fr] gap-8 items-start">

          <div className="lg:sticky lg:top-4 flex flex-col gap-3">
            <div className="bg-white border border-sand-200 rounded-2xl overflow-hidden">
              <div className="px-4 py-4 border-b border-sand-100">
                <p className="font-mono text-[10px] uppercase tracking-widest text-sand-500">Safety Center</p>
              </div>
              <nav className="p-2">
                {SECTIONS.map(section => (
                  <button key={section.id} onClick={() => setActiveSection(section.id)}
                    className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl text-left transition-all duration-200 mb-0.5 ${
                      activeSection === section.id
                        ? 'bg-forest-800 text-cream'
                        : 'text-forest-700 hover:bg-sand-50'
                    }`}>
                    <span className="text-base shrink-0">{section.icon}</span>
                    <span className="font-body text-sm font-medium">{section.label}</span>
                    {activeSection === section.id && (
                      <svg className="w-4 h-4 ml-auto shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    )}
                  </button>
                ))}
              </nav>
            </div>

          </div>

          <div>
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-2 mb-4">
                <p className="font-body text-xs text-red-600">{error}</p>
              </div>
            )}
            {ActiveComponent && (
              <ActiveComponent
                user={user}
                reports={reports}
                blocked={blockedUsers}
                onUnblock={async (blockedId) => {
                  try {
                    await safetyAPI.unblock(blockedId)
                    setBlockedUsers((prev) => prev.filter((u) => u._id !== blockedId))
                    emitDataChanged({ scope: 'safety' })
                  } catch (err) {
                    setError(err.message || 'Could not unblock user')
                  }
                }}
                onSaveEmergency={async (contact) => {
                  try {
                    const updatedUser = await userAPI.updateProfile({
                      emergencyContact: {
                        name: contact.name,
                        phone: contact.phone,
                        email: contact.email,
                        relation: contact.relation,
                      },
                    })
                    setUser(updatedUser?.data || updatedUser)
                    emitDataChanged({ scope: 'user' })
                  } catch (err) {
                    setError(err.message || 'Could not save emergency contact')
                  }
                }}
                onSaveVisibility={async (tripVisibility) => {
                  try {
                    const updatedUser = await userAPI.updateProfile({ tripVisibility })
                    setUser(updatedUser?.data || updatedUser)
                    emitDataChanged({ scope: 'user' })
                  } catch (err) {
                    setError(err.message || 'Could not update trip visibility')
                    throw err
                  }
                }}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
