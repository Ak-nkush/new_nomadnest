import { useEffect, useState } from 'react'
import { adminAPI } from '../../services/api'

// ─── Banned Accounts ─────────────────────────────────────────────────────────

function timeAgo(iso) {
  const d = Math.floor((Date.now() - new Date(iso)) / 86400000)
  return d === 0 ? 'Today' : `${d}d ago`
}

export function AdminBanned() {
  const [banned, setBanned] = useState([])
  const [unbanModal, setUnbanModal] = useState(null)
  const [loading, setLoading]   = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    ;(async () => {
      try {
        const res = await adminAPI.getUsers('limit=200')
        const users = res?.data?.users || []
        setBanned(users.filter((u) => u.isBanned).map((u) => ({
          _id: u._id,
          fullName: u.name,
          email: u.email,
          university: u.university || 'N/A',
          bannedAt: u.updatedAt || u.createdAt,
          reason: u.banReason || 'No reason provided',
        })))
      } catch (err) {
        setError(err.message || 'Could not load banned users')
      }
    })()
  }, [])

  const doUnban = async () => {
    if (!unbanModal) return
    setLoading(unbanModal._id)
    await adminAPI.unbanUser(unbanModal._id)
    setBanned(b => b.filter(u => u._id !== unbanModal._id))
    setUnbanModal(null)
    setLoading('')
  }

  return (
    <div className="flex flex-col gap-5 w-full">
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-2">
          <p className="font-body text-xs text-red-600">{error}</p>
        </div>
      )}
      {banned.length === 0 ? (
        <div className="bg-white border border-sand-200 rounded-2xl p-12 text-center">
          <p className="font-body text-sm text-sand-400">No banned accounts on record.</p>
        </div>
      ) : (
        <div className="surface-lift bg-white border border-sand-200 rounded-2xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-sand-100 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-red-500" />
            <p className="font-mono text-xs text-sand-500">{banned.length} banned account{banned.length !== 1 ? 's' : ''}</p>
          </div>
          <div className="divide-y divide-sand-100">
            {banned.map(u => (
              <div key={u._id} className="px-5 py-4 flex items-start gap-4">
                <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center text-red-600 font-display font-bold text-sm shrink-0">
                  {u.fullName.split(' ').map(n => n[0]).join('').slice(0, 2)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <p className="font-body text-sm font-semibold text-forest-900">{u.fullName}</p>
                    <span className="font-mono text-[10px] bg-red-100 text-red-700 px-1.5 py-0.5 rounded-full">Banned</span>
                  </div>
                  <p className="font-body text-xs text-sand-500">{u.email} · {u.university}</p>
                  <p className="font-body text-xs text-sand-600 mt-1.5 leading-relaxed">{u.reason}</p>
                  <p className="font-mono text-[10px] text-sand-400 mt-1">Banned {timeAgo(u.bannedAt)}</p>
                </div>
                <button
                  onClick={() => setUnbanModal(u)}
                  className="font-body text-xs text-forest-700 hover:text-forest-900 border border-sand-200 hover:border-forest-400 bg-white rounded-xl px-3 py-1.5 transition-all shrink-0"
                >
                  Unban
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {unbanModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setUnbanModal(null)}>
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-xl" onClick={e => e.stopPropagation()}>
            <h3 className="font-display font-bold text-lg text-forest-900 mb-2">Unban Account</h3>
            <p className="font-body text-sm text-sand-500 mb-5">
              Are you sure you want to restore access for <strong className="text-forest-900">{unbanModal.fullName}</strong>? Their account will become active again.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setUnbanModal(null)} className="flex-1 bg-sand-100 hover:bg-sand-200 text-forest-800 font-body font-semibold text-sm rounded-xl py-2.5 transition-colors">
                Cancel
              </button>
              <button onClick={doUnban} disabled={loading !== ''} className="flex-1 bg-forest-800 hover:bg-forest-900 disabled:opacity-60 text-cream font-body font-semibold text-sm rounded-xl py-2.5 transition-colors">
                {loading ? 'Processing...' : 'Yes, Unban'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default AdminBanned
