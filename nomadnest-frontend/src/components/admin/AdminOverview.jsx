import { useEffect, useState } from 'react'
import { adminAPI } from '../../services/api'

function StatCard({ label, value, sub, accent = false }) {
  return (
    <div className={`surface-lift bg-white border rounded-2xl p-5 ${accent ? 'border-rust-200' : 'border-sand-200'}`}>
      <p className="font-mono text-xs text-sand-500 mb-1">{label}</p>
      <p className={`font-display font-black text-3xl leading-none ${accent ? 'text-rust-500' : 'text-forest-900'}`}>{value}</p>
      {sub && <p className="font-body text-xs text-sand-400 mt-1.5">{sub}</p>}
    </div>
  )
}

const REASON_LABELS = {
  harassment: 'Harassment',
  spam: 'Spam',
  'fake profile': 'Fake Profile',
  fakeProfile: 'Fake Profile',
  'inappropriate content': 'Inappropriate Content',
  inappropriateContent: 'Inappropriate Content',
  safetyConcern: 'Safety Concern',
  other: 'Other',
}

const LEVEL = {
  unverified: { label: 'Unverified', cls: 'bg-red-100 text-red-700' },
  emailVerified: { label: 'Email Verified', cls: 'bg-yellow-100 text-yellow-700' },
  idVerified: { label: 'ID Verified', cls: 'bg-emerald-100 text-emerald-700' },
  fullyVerified: { label: 'Fully Verified', cls: 'bg-amber-100 text-amber-700' },
}

function timeAgo(iso) {
  const diff = Date.now() - new Date(iso)
  const h = Math.floor(diff / 3600000)
  const d = Math.floor(diff / 86400000)
  if (h < 1) return 'Just now'
  if (h < 24) return `${h}h ago`
  return `${d}d ago`
}

export default function AdminOverview({ onNavigate }) {
  const [stats, setStats] = useState({})
  const [pendingVerifications, setPendingVerifications] = useState([])
  const [pendingReports, setPendingReports] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    ;(async () => {
      try {
        const [statsRes, verificationsRes, reportsRes] = await Promise.all([
          adminAPI.getStats(),
          adminAPI.getVerifications(),
          adminAPI.getReports('status=pending'),
        ])

        setStats(statsRes.data || {})
        setPendingVerifications(verificationsRes?.data?.users || [])
        setPendingReports(reportsRes?.data?.reports || [])
      } catch (err) {
        setError(err.message || 'Could not load admin overview')
      } finally {
        setLoading(false)
      }
    })()
  }, [])

  if (loading) return <div>Loading...</div>
  if (error) return <div>Error: {error}</div>

  const totalUsers = stats.users?.total || 0
  const verifiedUsers = stats.users?.verified || 0

  return (
    <div className="flex flex-col gap-6 w-full">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        <StatCard label="Total Students" value={totalUsers} sub={stats.users?.newThisMonth ? `+${stats.users.newThisMonth} this month` : ''} />
        <StatCard label="Verified" value={verifiedUsers} sub={`${((verifiedUsers / totalUsers) * 100 || 0).toFixed(1)}%`} />
        <StatCard label="Active Trips" value={stats.trips?.active || 0} sub="Current" />
        <StatCard label="Completed Trips" value={stats.trips?.completed || 0} sub="All time" />
        <StatCard label="Pending ID Review" value={stats.pendingActions?.verifications || 0} sub="Needs action" accent />
        <StatCard label="Pending Domains" value={stats.pendingActions?.domainReviews || 0} sub="Needs action" accent />
        <StatCard label="Open Reports" value={stats.pendingActions?.reports || 0} sub="Needs action" accent />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="surface-lift bg-white border border-sand-200 rounded-2xl overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-sand-100">
            <div>
              <h3 className="font-display font-bold text-base text-forest-900">Pending ID Reviews</h3>
              <p className="font-body text-xs text-sand-500 mt-0.5">Student IDs awaiting approval</p>
            </div>
            <button onClick={() => onNavigate('verifications')} className="font-body text-xs text-rust-500 hover:text-rust-600 transition-colors font-medium">
              View all -
            </button>
          </div>
          <div className="divide-y divide-sand-100">
            {pendingVerifications.length === 0 ? (
              <p className="px-5 py-6 font-body text-sm text-sand-400">No pending ID reviews.</p>
            ) : (
              pendingVerifications.slice(0, 5).map((item) => (
                <div key={item._id} className="px-5 py-3.5 flex items-center gap-3 hover:bg-sand-50/50 transition-colors">
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-sand-300 to-sand-400 flex items-center justify-center text-forest-800 font-display font-bold text-sm shrink-0">
                    {(item.name || 'U').split(' ').map((part) => part[0]).join('').slice(0, 2)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-body text-sm font-semibold text-forest-900 truncate">{item.name}</p>
                    <p className="font-body text-xs text-sand-500 truncate">{item.university || 'No university'} · Student ID</p>
                  </div>
                  <span className="font-mono text-[10px] text-sand-400 shrink-0">{timeAgo(item.createdAt)}</span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="surface-lift bg-white border border-sand-200 rounded-2xl overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-sand-100">
            <div>
              <h3 className="font-display font-bold text-base text-forest-900">Open Reports</h3>
              <p className="font-body text-xs text-sand-500 mt-0.5">Require admin review</p>
            </div>
            <button onClick={() => onNavigate('reports')} className="font-body text-xs text-rust-500 hover:text-rust-600 transition-colors font-medium">
              View all -
            </button>
          </div>
          <div className="divide-y divide-sand-100">
            {pendingReports.length === 0 ? (
              <p className="px-5 py-6 font-body text-sm text-sand-400">No open reports.</p>
            ) : (
              pendingReports.slice(0, 5).map((item) => (
                <div key={item._id} className="px-5 py-3.5 flex items-center gap-3 hover:bg-sand-50/50 transition-colors">
                  <div className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 text-base bg-orange-100">
                    !
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-body text-sm font-semibold text-forest-900 truncate">
                      {item.reportedUserId?.name || 'Unknown user'}
                      <span className="font-body text-xs font-normal text-sand-500"> · reported by {item.reporterId?.name || 'Unknown'}</span>
                    </p>
                    <span className="inline-flex items-center font-mono text-[10px] px-1.5 py-0.5 rounded-full bg-red-100 text-red-700 mt-0.5">
                      {REASON_LABELS[item.reason] || item.reason || 'Report'}
                    </span>
                  </div>
                  <span className="font-mono text-[10px] text-sand-400 shrink-0">{timeAgo(item.createdAt)}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="surface-lift bg-white border border-sand-200 rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-sand-100">
          <h3 className="font-display font-bold text-base text-forest-900">Recent Registrations</h3>
          <p className="font-body text-xs text-sand-500 mt-0.5">Newest students on the platform</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-sand-50 border-b border-sand-100">
                {['Student', 'University', 'Joined', 'Verification', 'Trust Score'].map((heading) => (
                  <th key={heading} className="font-mono text-[10px] text-sand-500 uppercase tracking-wider text-left px-5 py-2.5">{heading}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-sand-100">
              {(stats.recentUsers || []).map((user) => {
                const level = LEVEL[user.verificationLevel] || LEVEL.unverified
                return (
                  <tr key={user._id} className="hover:bg-sand-50/40 transition-colors">
                    <td className="px-5 py-3 font-body text-sm font-medium text-forest-900">{user.name}</td>
                    <td className="px-5 py-3 font-body text-sm text-sand-600">{user.university || 'N/A'}</td>
                    <td className="px-5 py-3 font-mono text-xs text-sand-500">{new Date(user.createdAt).toLocaleDateString()}</td>
                    <td className="px-5 py-3">
                      <span className={`font-mono text-[10px] px-2 py-0.5 rounded-full ${level.cls}`}>{level.label}</span>
                    </td>
                    <td className="px-5 py-3 font-mono text-sm font-bold text-forest-900">{user.trustScore || 0}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
