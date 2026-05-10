import { useEffect, useState } from 'react'
import { adminAPI } from '../../services/api'

const REASON_LABELS = {
  fakeProfile: 'Fake Profile',
  'fake profile': 'Fake Profile',
  harassment: 'Harassment',
  spam: 'Spam',
  inappropriateBehaviour: 'Inappropriate Behaviour',
  inappropriateContent: 'Inappropriate Content',
  'inappropriate content': 'Inappropriate Content',
  safetyConcern: 'Safety Concern',
  other: 'Other',
}

const ACTION_OPTIONS = [
  { value: 'warned',     label: 'Warn user' },
  { value: 'suspended',  label: 'Suspend account' },
  { value: 'banned',     label: 'Ban account' },
  { value: 'noAction',   label: 'Dismiss report' },
]

const STATUS_CONFIG = {
  pending:     { label: 'Pending',      cls: 'bg-yellow-100 text-yellow-700' },
  reviewed:    { label: 'Reviewed',     cls: 'bg-blue-100 text-blue-700' },
  underReview: { label: 'Under Review', cls: 'bg-blue-100 text-blue-700' },
  resolved:    { label: 'Resolved',     cls: 'bg-emerald-100 text-emerald-700' },
  dismissed:   { label: 'Dismissed',    cls: 'bg-sand-100 text-sand-600' },
}

function timeAgo(iso) {
  const diff = Date.now() - new Date(iso)
  const h = Math.floor(diff / 3600000)
  const d = Math.floor(diff / 86400000)
  if (h < 1) return 'Just now'
  if (h < 24) return `${h}h ago`
  return `${d}d ago`
}

export default function AdminReports() {
  const [reports, setReports] = useState([])
  const [filter, setFilter]       = useState('pending')
  const [selected, setSelected]   = useState(null)
  const [action, setAction]       = useState('')
  const [adminNotes, setAdminNotes] = useState('')
  const [loading, setLoading]     = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    ;(async () => {
      try {
        const res = await adminAPI.getReports()
        const list = res?.data?.reports || []
        setReports(list.map((r) => ({
          _id: r._id,
          type: r.tripId ? 'trip' : 'profile',
          reason: r.reason,
          reportedName: r.reportedUserId?.name || 'Unknown',
          reportedEmail: r.reportedUserId?.email || '—',
          reporterName: r.reporterId?.name || 'Unknown',
          reporterEmail: r.reporterId?.email || '—',
          description: r.description,
          status: r.status,
          actionTaken: r.actionTaken || null,
          createdAt: r.createdAt,
          resolvedAt: ['resolved', 'dismissed'].includes(r.status) ? r.updatedAt : null,
          adminNotes: r.adminNote || '',
        })))
      } catch (err) {
        setError(err.message || 'Could not load reports')
      }
    })()
  }, [])

  const filtered = reports.filter(r => filter === 'all' ? true : r.status === filter)

  const handleResolve = async () => {
    if (!selected || !action) return
    setLoading(true)
    try {
      const nextStatus = action === 'noAction' ? 'dismissed' : 'resolved'
      await adminAPI.resolveReport(selected._id, {
        status: nextStatus,
        actionTaken: action,
        adminNote: adminNotes,
      })
      setReports(rs => rs.map(r => r._id === selected._id
        ? { ...r, status: nextStatus, actionTaken: action, adminNotes, resolvedAt: new Date().toISOString() }
        : r
      ))
      setSelected(null)
      setAction('')
      setAdminNotes('')
    } catch (err) {
      setError(err.message || 'Could not update report')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col gap-5 w-full">
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-2">
          <p className="font-body text-xs text-red-600">{error}</p>
        </div>
      )}

      {/* Filter tabs */}
      <div className="flex gap-1 bg-sand-100 p-1 rounded-xl self-start flex-wrap">
        {[['pending', 'Pending'], ['reviewed', 'Reviewed'], ['resolved', 'Resolved'], ['dismissed', 'Dismissed'], ['all', 'All']].map(([id, label]) => {
          const count = id === 'all' ? reports.length : reports.filter(r => r.status === id).length
          return (
            <button key={id} onClick={() => setFilter(id)}
              className={`font-body text-sm font-medium px-4 py-1.5 rounded-lg transition-all ${filter === id ? 'bg-white text-forest-900 shadow-sm' : 'text-sand-600 hover:text-forest-800'}`}
            >
              {label} ({count})
            </button>
          )
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">

        {/* List */}
        <div className="lg:col-span-2 flex flex-col gap-3">
          {filtered.length === 0 ? (
            <div className="bg-white border border-sand-200 rounded-2xl p-8 text-center">
              <p className="font-body text-sm text-sand-400">No reports in this category.</p>
            </div>
          ) : filtered.map(r => {
            const status = STATUS_CONFIG[r.status]
            return (
              <button
                key={r._id}
                onClick={() => { setSelected(r); setAction(r.actionTaken || ''); setAdminNotes(r.adminNotes || '') }}
                className={`surface-lift w-full text-left bg-white border rounded-2xl p-4 transition-all ${selected?._id === r._id ? 'border-rust-400 ring-2 ring-rust-400/20' : 'border-sand-200'}`}
              >
                <div className="flex items-start gap-3">
                  <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 text-base ${r.type === 'profile' ? 'bg-orange-100' : 'bg-blue-100'}`}>
                    {r.type === 'profile' ? '👤' : '💬'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-body text-sm font-semibold text-forest-900 truncate">{r.reportedName}</p>
                    <p className="font-body text-xs text-sand-500 truncate">by {r.reporterName}</p>
                    <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                      <span className="font-mono text-[10px] bg-red-100 text-red-700 px-1.5 py-0.5 rounded-full">{REASON_LABELS[r.reason]}</span>
                      <span className={`font-mono text-[10px] px-1.5 py-0.5 rounded-full ${status.cls}`}>{status.label}</span>
                    </div>
                  </div>
                  <span className="font-mono text-[10px] text-sand-400 shrink-0">{timeAgo(r.createdAt)}</span>
                </div>
              </button>
            )
          })}
        </div>

        {/* Detail panel */}
        {selected ? (
          <div className="surface-lift lg:col-span-3 bg-white border border-sand-200 rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-sand-100 flex items-center justify-between">
              <div>
                <h3 className="font-display font-bold text-lg text-forest-900">{selected.reportedName}</h3>
                <p className="font-body text-xs text-sand-500 mt-0.5">{selected.reportedEmail}</p>
              </div>
              <div className="flex gap-2">
                <span className={`font-mono text-[10px] px-2 py-0.5 rounded-full ${selected.type === 'profile' ? 'bg-orange-100 text-orange-700' : 'bg-blue-100 text-blue-700'}`}>
                  {selected.type === 'profile' ? '👤 Profile Report' : '💬 Message Report'}
                </span>
              </div>
            </div>

            <div className="p-6 flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-sand-50 rounded-xl p-3">
                  <p className="font-mono text-[10px] text-sand-500 mb-0.5">Reason</p>
                  <p className="font-body text-sm font-medium text-forest-900">{REASON_LABELS[selected.reason]}</p>
                </div>
                <div className="bg-sand-50 rounded-xl p-3">
                  <p className="font-mono text-[10px] text-sand-500 mb-0.5">Reported by</p>
                  <p className="font-body text-sm font-medium text-forest-900">{selected.reporterName}</p>
                </div>
                <div className="bg-sand-50 rounded-xl p-3 col-span-2">
                  <p className="font-mono text-[10px] text-sand-500 mb-0.5">Reporter description</p>
                  <p className="font-body text-sm text-forest-800 leading-relaxed">{selected.description}</p>
                </div>
                {selected.resolvedAt && (
                  <div className="bg-sand-50 rounded-xl p-3">
                    <p className="font-mono text-[10px] text-sand-500 mb-0.5">Resolved at</p>
                    <p className="font-body text-sm font-medium text-forest-900">{timeAgo(selected.resolvedAt)}</p>
                  </div>
                )}
              </div>

              {selected.status === 'pending' && (
                <>
                  <div>
                    <p className="font-body text-sm font-medium text-forest-800 mb-2">Action to take</p>
                    <div className="grid grid-cols-2 gap-2">
                      {ACTION_OPTIONS.map(opt => (
                        <button
                          key={opt.value}
                          onClick={() => setAction(opt.value)}
                          className={`text-left px-4 py-2.5 rounded-xl border font-body text-sm transition-all ${action === opt.value ? 'border-rust-400 bg-rust-50 text-rust-700' : 'border-sand-200 text-forest-800 hover:bg-sand-50'}`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="font-body text-sm font-medium text-forest-800 mb-2">Admin notes (internal)</p>
                    <textarea
                      value={adminNotes}
                      onChange={e => setAdminNotes(e.target.value)}
                      placeholder="Notes about what action was taken and why..."
                      rows={2}
                      className="w-full border border-sand-200 rounded-xl px-4 py-3 font-body text-sm text-forest-900 outline-none focus:border-forest-700 focus:ring-2 focus:ring-forest-700/10 resize-none"
                    />
                  </div>

                  <button
                    onClick={handleResolve}
                    disabled={!action || loading}
                    className="w-full bg-forest-800 hover:bg-forest-900 disabled:opacity-50 text-cream font-body font-semibold text-sm rounded-xl py-3 transition-all flex items-center justify-center gap-2"
                  >
                    {loading ? 'Processing...' : 'Resolve Report'}
                  </button>
                </>
              )}

              {selected.status !== 'pending' && selected.adminNotes && (
                <div className="bg-sand-50 rounded-xl p-4">
                  <p className="font-mono text-[10px] text-sand-500 mb-1">Admin notes</p>
                  <p className="font-body text-sm text-forest-800">{selected.adminNotes}</p>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="surface-lift lg:col-span-3 bg-white border border-dashed border-sand-200 rounded-2xl flex items-center justify-center">
            <p className="font-body text-sm text-sand-400 py-16">Select a report to review</p>
          </div>
        )}
      </div>
    </div>
  )
}
