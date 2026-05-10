import { useEffect, useState } from 'react'
import { adminAPI } from '../../services/api'

const LEVEL_CONFIG = {
  unverified: { label: 'Unverified', cls: 'bg-red-100 text-red-700' },
  emailVerified: { label: 'Email Verified', cls: 'bg-yellow-100 text-yellow-700' },
  idVerified: { label: 'ID Verified', cls: 'bg-emerald-100 text-emerald-700' },
  fullyVerified: { label: 'Fully Verified', cls: 'bg-amber-100 text-amber-700' },
}

const STATUS_CONFIG = {
  active: { label: 'Active', cls: 'bg-emerald-100 text-emerald-700' },
  suspended: { label: 'Suspended', cls: 'bg-yellow-100 text-yellow-700' },
  banned: { label: 'Banned', cls: 'bg-red-100 text-red-700' },
}

function getStatus(user) {
  if (user?.isBanned) return 'banned'
  return 'active'
}

export default function AdminUsers() {
  const [users, setUsers] = useState([])
  const [search, setSearch] = useState('')
  const [filterLevel, setFilterLevel] = useState('all')
  const [selected, setSelected] = useState(null)
  const [selectedDetail, setSelectedDetail] = useState(null)
  const [banModal, setBanModal] = useState(null)
  const [banNote, setBanNote] = useState('')
  const [loading, setLoading] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    ;(async () => {
      try {
        const res = await adminAPI.getUsers('limit=200')
        setUsers(res?.data?.users || [])
      } catch (err) {
        setError(err.message || 'Could not load users')
      }
    })()
  }, [])

  useEffect(() => {
    if (!selected?._id) {
      setSelectedDetail(null)
      return
    }

    ;(async () => {
      try {
        const res = await adminAPI.getUserDetail(selected._id)
        setSelectedDetail(res?.data || null)
      } catch (err) {
        setError(err.message || 'Could not load user details')
      }
    })()
  }, [selected?._id])

  const filtered = users.filter((user) => {
    const q = search.toLowerCase()
    const matchSearch = !q
      || user.name?.toLowerCase().includes(q)
      || user.email?.toLowerCase().includes(q)
      || user.university?.toLowerCase().includes(q)
    const matchLevel = filterLevel === 'all' || user.verificationLevel === filterLevel
    return matchSearch && matchLevel
  })

  const doBan = async () => {
    if (!banModal) return
    setLoading(banModal._id)
    try {
      const reason = banNote || 'No reason provided'
      await adminAPI.banUser(banModal._id, reason)
      setUsers((items) => items.map((user) => user._id === banModal._id ? { ...user, isBanned: true, banReason: reason } : user))
      if (selected?._id === banModal._id) {
        setSelected((current) => current ? { ...current, isBanned: true, banReason: reason } : current)
        setSelectedDetail((current) => current ? {
          ...current,
          user: { ...current.user, isBanned: true, banReason: reason },
        } : current)
      }
      setBanModal(null)
      setBanNote('')
    } catch (err) {
      setError(err.message || 'Could not ban user')
    } finally {
      setLoading('')
    }
  }

  const doUnban = async (id) => {
    setLoading(id)
    try {
      await adminAPI.unbanUser(id)
      setUsers((items) => items.map((user) => user._id === id ? { ...user, isBanned: false, banReason: null } : user))
      if (selected?._id === id) {
        setSelected((current) => current ? { ...current, isBanned: false, banReason: null } : current)
        setSelectedDetail((current) => current ? {
          ...current,
          user: { ...current.user, isBanned: false, banReason: null },
        } : current)
      }
    } catch (err) {
      setError(err.message || 'Could not unban user')
    } finally {
      setLoading('')
    }
  }

  const detailUser = selectedDetail?.user || selected
  const detailStatus = STATUS_CONFIG[getStatus(detailUser || {})]

  return (
    <div className="flex flex-col gap-5 w-full">
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-2">
          <p className="font-body text-xs text-red-600">{error}</p>
        </div>
      )}

      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-sand-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            placeholder="Search by name, email, university..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-white border border-sand-200 rounded-xl pl-11 pr-4 py-2.5 font-body text-sm text-forest-900 outline-none focus:border-forest-700 focus:ring-2 focus:ring-forest-700/10"
          />
        </div>
        <select
          value={filterLevel}
          onChange={(e) => setFilterLevel(e.target.value)}
          className="bg-white border border-sand-200 rounded-xl px-4 py-2.5 font-body text-sm text-forest-900 outline-none focus:border-forest-700 cursor-pointer"
        >
          <option value="all">All verification levels</option>
          <option value="unverified">Unverified</option>
          <option value="emailVerified">Email Verified</option>
          <option value="idVerified">ID Verified</option>
          <option value="fullyVerified">Fully Verified</option>
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        <div className="surface-lift lg:col-span-3 bg-white border border-sand-200 rounded-2xl overflow-hidden">
          <div className="px-5 py-3 border-b border-sand-100">
            <p className="font-mono text-xs text-sand-500">{filtered.length} students</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-sand-50 border-b border-sand-100">
                  {['Name', 'University', 'Verification', 'Trust', 'Status'].map((heading) => (
                    <th key={heading} className="font-mono text-[10px] text-sand-500 uppercase tracking-wider text-left px-4 py-2.5">{heading}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-sand-100">
                {filtered.map((user) => {
                  const level = LEVEL_CONFIG[user.verificationLevel] || LEVEL_CONFIG.unverified
                  const status = STATUS_CONFIG[getStatus(user)]
                  return (
                    <tr
                      key={user._id}
                      onClick={() => setSelected(user)}
                      className={`cursor-pointer transition-colors ${selected?._id === user._id ? 'bg-rust-50' : 'hover:bg-sand-50/40'}`}
                    >
                      <td className="px-4 py-3">
                        <p className="font-body text-sm font-medium text-forest-900">{user.name}</p>
                        <p className="font-body text-xs text-sand-400">{user.email}</p>
                      </td>
                      <td className="px-4 py-3 font-body text-xs text-sand-600">{user.university || 'N/A'}</td>
                      <td className="px-4 py-3">
                        <span className={`font-mono text-[10px] px-1.5 py-0.5 rounded-full ${level.cls}`}>{level.label}</span>
                      </td>
                      <td className="px-4 py-3 font-mono text-sm font-bold text-forest-900">{user.trustScore || 0}</td>
                      <td className="px-4 py-3">
                        <span className={`font-mono text-[10px] px-1.5 py-0.5 rounded-full ${status.cls}`}>{status.label}</span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>

        {detailUser ? (
          <div className="surface-lift lg:col-span-2 bg-white border border-sand-200 rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-sand-100">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-sand-200 to-sand-400 flex items-center justify-center text-forest-800 font-display font-bold text-base shrink-0">
                  {(detailUser.name || 'U').split(' ').map((part) => part[0]).join('').slice(0, 2)}
                </div>
                <div>
                  <h3 className="font-display font-bold text-base text-forest-900">{detailUser.name}</h3>
                  <p className="font-body text-xs text-sand-500">{detailUser.email}</p>
                </div>
              </div>
            </div>

            <div className="p-5 flex flex-col gap-3">
              {[
                ['University', detailUser.university || 'N/A'],
                ['Course', detailUser.course || 'N/A'],
                ['Verification', (LEVEL_CONFIG[detailUser.verificationLevel] || LEVEL_CONFIG.unverified).label],
                ['Trust Score', `${detailUser.trustScore || 0} / 100`],
                ['Trips completed', detailUser.completedTrips ?? selectedDetail?.trips?.filter((trip) => trip.status === 'completed').length ?? 0],
                ['Joined', detailUser.createdAt ? new Date(detailUser.createdAt).toLocaleDateString() : 'N/A'],
                ['Account status', detailStatus.label],
              ].map(([key, value]) => (
                <div key={key} className="flex items-center justify-between py-1.5 border-b border-sand-100 last:border-0">
                  <span className="font-mono text-[11px] text-sand-500">{key}</span>
                  <span className="font-body text-sm font-medium text-forest-900 text-right">{value}</span>
                </div>
              ))}

              {detailUser.banReason && (
                <div className="bg-red-50 border border-red-100 rounded-xl p-3">
                  <p className="font-mono text-[10px] text-red-600 mb-1">Ban reason</p>
                  <p className="font-body text-sm text-red-700">{detailUser.banReason}</p>
                </div>
              )}

              <div className="flex flex-col gap-2 mt-2">
                {!detailUser.isBanned ? (
                  <button onClick={() => setBanModal(detailUser)} className="w-full bg-red-50 border border-red-200 hover:bg-red-100 text-red-700 font-body font-semibold text-sm rounded-xl py-2.5 transition-colors">
                    Ban Account
                  </button>
                ) : (
                  <button
                    onClick={() => doUnban(detailUser._id)}
                    disabled={loading === detailUser._id}
                    className="w-full bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 text-emerald-700 font-body font-semibold text-sm rounded-xl py-2.5 transition-colors disabled:opacity-60"
                  >
                    {loading === detailUser._id ? 'Unbanning...' : 'Unban Account'}
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="surface-lift lg:col-span-2 bg-white border border-dashed border-sand-200 rounded-2xl flex items-center justify-center">
            <p className="font-body text-sm text-sand-400 py-16">Click a student to view profile</p>
          </div>
        )}
      </div>

      {banModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setBanModal(null)}>
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-display font-bold text-lg text-forest-900 mb-1">Ban Account</h3>
            <p className="font-body text-sm text-sand-500 mb-4">
              Permanently ban <strong className="text-forest-900">{banModal.name}</strong>? They will not be able to log in or access NomadNest.
            </p>
            <textarea
              value={banNote}
              onChange={(e) => setBanNote(e.target.value)}
              placeholder="Reason for ban (internal notes)..."
              rows={3}
              className="w-full border border-sand-200 rounded-xl px-4 py-3 font-body text-sm text-forest-900 outline-none focus:border-forest-700 focus:ring-2 focus:ring-forest-700/10 resize-none mb-4"
            />
            <div className="flex gap-3">
              <button onClick={() => setBanModal(null)} className="flex-1 bg-sand-100 hover:bg-sand-200 text-forest-800 font-body font-semibold text-sm rounded-xl py-2.5 transition-colors">
                Cancel
              </button>
              <button onClick={doBan} disabled={loading !== ''} className="flex-1 bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white font-body font-semibold text-sm rounded-xl py-2.5 transition-colors">
                {loading ? 'Banning...' : 'Confirm Ban'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
