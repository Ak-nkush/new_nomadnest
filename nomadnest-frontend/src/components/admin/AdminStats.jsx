import { useEffect, useState } from 'react'
import { adminAPI } from '../../services/api'

function StatRow({ label, value, max, color = 'bg-forest-700' }) {
  const pct = max ? Math.min(100, Math.round((value / max) * 100)) : null
  return (
    <div className="flex items-center gap-3 py-2">
      <span className="w-44 shrink-0 font-body text-sm text-forest-700">{label}</span>
      {pct !== null ? (
        <>
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-sand-100">
            <div className={`h-full rounded-full transition-all duration-700 ${color}`} style={{ width: `${pct}%` }} />
          </div>
          <span className="w-16 shrink-0 text-right font-mono text-sm font-bold text-forest-900">{value.toLocaleString()}</span>
        </>
      ) : (
        <span className="ml-auto font-mono text-sm font-bold text-forest-900">{value.toLocaleString()}</span>
      )}
    </div>
  )
}

function MetricCard({ label, value, sub, icon }) {
  return (
    <div className="surface-lift rounded-2xl border border-sand-200 bg-white p-5">
      <div className="mb-3 flex items-start justify-between">
        <p className="font-mono text-[10px] uppercase tracking-wider text-sand-500">{label}</p>
        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-sand-50 text-forest-700">
          {icon}
        </div>
      </div>
      <p className="font-display text-3xl font-black leading-none text-forest-900">{value}</p>
      {sub ? <p className="mt-1.5 font-body text-xs text-sand-400">{sub}</p> : null}
    </div>
  )
}

const PURPOSE_LABELS = {
  internship: 'Internship',
  fieldVisit: 'Field Visit',
  fellowship: 'Fellowship',
  homeVisit: 'Home Visit',
  casualTrip: 'Casual Trip',
  studyExchange: 'Study Exchange',
  gapYear: 'Gap Year',
}

const BADGE_LABELS = {
  verifiedCompanion: 'Verified Companion',
  trustedTraveller: 'Trusted Traveller',
  buildingTrust: 'Building Trust',
  newMember: 'New Member',
}

export default function AdminStats() {
  const [stats, setStats] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    adminAPI.getStats().then((res) => {
      setStats(res.data || {})
      setLoading(false)
    }).catch((err) => {
      setError(err.message || 'Could not load admin stats')
      setLoading(false)
    })
  }, [])

  if (loading) return <div>Loading...</div>
  if (error) return <div>Error: {error}</div>

  const totalUsers = stats.users?.total || 0
  const totalTrips = stats.trips?.total || 0
  const maxUniversityCount = Math.max(...(stats.topUniversities || []).map((item) => item.students), 1)

  return (
    <div className="flex w-full flex-col gap-6">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <MetricCard
          label="Total Students"
          value={stats.users?.total || 0}
          sub="All registered users"
          icon={<svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>}
        />
        <MetricCard
          label="Active Trips"
          value={stats.trips?.active || 0}
          sub="Current"
          icon={<svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" /></svg>}
        />
        <MetricCard
          label="Connections"
          value={stats.connections?.accepted || 0}
          sub="Accepted"
          icon={<svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M8 11a3 3 0 100-6 3 3 0 000 6zm8 0a3 3 0 100-6 3 3 0 000 6zm-8 2a5 5 0 00-5 5v1h10v-1a5 5 0 00-5-5zm8 1a4 4 0 014 4v1h-6" /></svg>}
        />
        <MetricCard
          label="Reviews"
          value={stats.reviews?.total || 0}
          sub="Visible reviews"
          icon={<svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.162 3.576a1 1 0 00.95.69h3.761c.969 0 1.371 1.24.588 1.81l-3.043 2.211a1 1 0 00-.364 1.118l1.162 3.576c.3.922-.755 1.688-1.539 1.118l-3.043-2.21a1 1 0 00-1.175 0l-3.043 2.21c-.783.57-1.838-.196-1.539-1.118l1.162-3.576a1 1 0 00-.364-1.118L2.49 9.003c-.783-.57-.38-1.81.588-1.81h3.761a1 1 0 00.95-.69l1.26-3.576z" /></svg>}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="surface-lift rounded-2xl border border-sand-200 bg-white p-6">
          <h3 className="mb-1 font-display text-base font-bold text-forest-900">Verification levels</h3>
          <p className="mb-5 font-body text-xs text-sand-500">Distribution across {totalUsers} students</p>
          <StatRow label="Unverified" value={stats.verificationBreakdown?.unverified || 0} max={totalUsers} color="bg-red-400" />
          <StatRow label="Email Verified" value={stats.verificationBreakdown?.emailVerified || 0} max={totalUsers} color="bg-yellow-500" />
          <StatRow label="ID Verified" value={stats.verificationBreakdown?.idVerified || 0} max={totalUsers} color="bg-emerald-500" />
          <StatRow label="Fully Verified" value={stats.verificationBreakdown?.fullyVerified || 0} max={totalUsers} color="bg-amber-600" />
        </div>

        <div className="surface-lift rounded-2xl border border-sand-200 bg-white p-6">
          <h3 className="mb-1 font-display text-base font-bold text-forest-900">Trust badges</h3>
          <p className="mb-5 font-body text-xs text-sand-500">Current badge distribution</p>
          {Object.entries(stats.badgeBreakdown || {}).map(([badge, count]) => (
            <StatRow key={badge} label={BADGE_LABELS[badge] || badge} value={count} max={totalUsers} color="bg-forest-700" />
          ))}
        </div>

        <div className="surface-lift rounded-2xl border border-sand-200 bg-white p-6">
          <h3 className="mb-1 font-display text-base font-bold text-forest-900">Trip purposes</h3>
          <p className="mb-5 font-body text-xs text-sand-500">What students are travelling for</p>
          {(stats.tripPurposeBreakdown || []).map((item) => (
            <StatRow key={item.purpose} label={PURPOSE_LABELS[item.purpose] || item.purpose} value={item.count} max={totalTrips} color="bg-rust-500" />
          ))}
        </div>

        <div className="surface-lift rounded-2xl border border-sand-200 bg-white p-6">
          <h3 className="mb-1 font-display text-base font-bold text-forest-900">Platform activity</h3>
          <p className="mb-5 font-body text-xs text-sand-500">All-time totals</p>
          <StatRow label="Registrations" value={stats.platformActivity?.registrations || 0} />
          <StatRow label="Trips posted" value={stats.platformActivity?.tripsPosted || 0} />
          <StatRow label="Connections made" value={stats.platformActivity?.connectionsMade || 0} />
          <StatRow label="Messages sent" value={stats.platformActivity?.messagesSent || 0} />
          <StatRow label="Reviews submitted" value={stats.platformActivity?.reviewsSubmitted || 0} />
          <StatRow label="Reports filed" value={stats.platformActivity?.reportsFiled || 0} />
          <StatRow label="Accounts banned" value={stats.platformActivity?.accountsBanned || 0} />
        </div>
      </div>

      <div className="surface-lift rounded-2xl border border-sand-200 bg-white p-6">
        <h3 className="mb-1 font-display text-base font-bold text-forest-900">Top universities by registrations</h3>
        <p className="mb-5 font-body text-xs text-sand-500">Students registered from each institution</p>
        <div className="grid grid-cols-1 gap-x-12 sm:grid-cols-2">
          {(stats.topUniversities || []).map((item, index) => (
            <div key={item.university} className="flex items-center gap-3 border-b border-sand-100 py-2 last:border-0">
              <span className="w-5 shrink-0 font-mono text-xs text-sand-400">#{index + 1}</span>
              <span className="flex-1 font-body text-sm text-forest-800">{item.university}</span>
              <div className="flex items-center gap-2">
                <div className="h-1.5 w-20 overflow-hidden rounded-full bg-sand-100">
                  <div className="h-full rounded-full bg-forest-700" style={{ width: `${(item.students / maxUniversityCount) * 100}%` }} />
                </div>
                <span className="w-8 text-right font-mono text-xs font-bold text-forest-900">{item.students}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
