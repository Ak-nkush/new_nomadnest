import { useEffect, useState } from 'react'
import { adminAPI } from '../../services/api'

function timeAgo(iso) {
  const diff = Date.now() - new Date(iso)
  const h = Math.floor(diff / 3600000)
  const d = Math.floor(diff / 86400000)
  if (h < 1) return 'Just now'
  if (h < 24) return `${h}h ago`
  return `${d}d ago`
}

function submissionTypeLabel(type) {
  return type === 'reverification' ? 'Annual Re-verification' : 'Initial Verification'
}

export default function AdminVerifications() {
  const [pending, setPending] = useState([])
  const [reviewed, setReviewed] = useState([])
  const [selected, setSelected] = useState(null)
  const [actionLoading, setActionLoading] = useState('')
  const [rejectModal, setRejectModal] = useState(null)
  const [rejectReason, setRejectReason] = useState('')
  const [tab, setTab] = useState('pending')
  const [error, setError] = useState('')

  useEffect(() => {
    ;(async () => {
      try {
        const res = await adminAPI.getVerifications()
        const users = res?.data?.users || []
        setPending(users.map((user) => ({
          _id: user._id,
          fullName: user.name,
          university: user.university,
          email: user.email,
          course: user.course || 'N/A',
          yearOfStudy: user.yearOfStudy || 'N/A',
          docType: 'Student ID',
          submissionType: user.studentIdSubmissionType || 'initial',
          submittedAt: user.verificationRequestedAt || user.createdAt,
          verificationLevel: user.verificationLevel || 'emailVerified',
          trustScore: user.trustScore || 0,
          studentIdUrl: user.studentIdUrl || '',
        })))
      } catch (err) {
        setError(err.message || 'Could not load verifications')
      }
    })()
  }, [])

  const doApprove = async (id) => {
    setActionLoading(id)
    try {
      await adminAPI.reviewStudentId(id, { status: 'approved' })
      const item = pending.find((entry) => entry._id === id)
      setPending((items) => items.filter((entry) => entry._id !== id))
      setReviewed((items) => [{ ...item, reviewedAt: new Date().toISOString(), action: 'approved' }, ...items])
      setSelected(null)
    } catch (err) {
      setError(err.message || 'Could not approve verification')
    } finally {
      setActionLoading('')
    }
  }

  const doReject = async () => {
    if (!rejectModal) return
    setActionLoading(rejectModal._id)
    try {
      await adminAPI.reviewStudentId(rejectModal._id, { status: 'rejected', adminNote: rejectReason || 'Not specified' })
      const item = pending.find((entry) => entry._id === rejectModal._id)
      setPending((items) => items.filter((entry) => entry._id !== rejectModal._id))
      setReviewed((items) => [{ ...item, reviewedAt: new Date().toISOString(), action: 'rejected', rejectReason: rejectReason || 'Not specified' }, ...items])
      setSelected(null)
      setRejectModal(null)
      setRejectReason('')
    } catch (err) {
      setError(err.message || 'Could not reject verification')
    } finally {
      setActionLoading('')
    }
  }

  return (
    <div className="flex flex-col gap-5 w-full">
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-2">
          <p className="font-body text-xs text-red-600">{error}</p>
        </div>
      )}

      <div className="flex gap-1 bg-sand-100 p-1 rounded-xl self-start">
        {[['pending', `Pending (${pending.length})`], ['reviewed', 'Reviewed']].map(([id, label]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`font-body text-sm font-medium px-4 py-1.5 rounded-lg transition-all ${tab === id ? 'bg-white text-forest-900 shadow-sm' : 'text-sand-600 hover:text-forest-800'}`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'pending' && (
        pending.length === 0 ? (
          <div className="bg-white border border-sand-200 rounded-2xl p-12 text-center">
            <div className="text-4xl mb-4">OK</div>
            <p className="font-display font-bold text-lg text-forest-900 mb-1">All caught up!</p>
            <p className="font-body text-sm text-sand-500">No pending ID verifications.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
            <div className="lg:col-span-2 flex flex-col gap-3">
              {pending.map((item) => (
                <button
                  key={item._id}
                  onClick={() => setSelected(item)}
                  className={`surface-lift w-full text-left bg-white border rounded-2xl p-4 transition-all ${selected?._id === item._id ? 'border-rust-400 ring-2 ring-rust-400/20' : 'border-sand-200'}`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-sand-200 to-sand-400 flex items-center justify-center text-forest-800 font-display font-bold text-sm shrink-0">
                      {item.fullName.split(' ').map((part) => part[0]).join('').slice(0, 2)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-body text-sm font-semibold text-forest-900 truncate">{item.fullName}</p>
                      <p className="font-body text-xs text-sand-500 truncate">{item.university}</p>
                    </div>
                    <span className="font-mono text-[10px] text-sand-400 shrink-0">{timeAgo(item.submittedAt)}</span>
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <span className="font-mono text-[10px] bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">{item.docType}</span>
                    <span className={`font-mono text-[10px] px-2 py-0.5 rounded-full ${
                      item.submissionType === 'reverification'
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-emerald-100 text-emerald-700'
                    }`}>
                      {submissionTypeLabel(item.submissionType)}
                    </span>
                  </div>
                </button>
              ))}
            </div>

            {selected ? (
              <div className="surface-lift lg:col-span-3 bg-white border border-sand-200 rounded-2xl overflow-hidden">
                <div className="px-6 py-5 border-b border-sand-100">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-sand-200 to-sand-400 flex items-center justify-center text-forest-800 font-display font-black text-xl">
                      {selected.fullName.split(' ').map((part) => part[0]).join('').slice(0, 2)}
                    </div>
                    <div>
                      <h3 className="font-display font-bold text-xl text-forest-900">{selected.fullName}</h3>
                      <p className="font-body text-sm text-sand-500">{selected.email}</p>
                    </div>
                  </div>
                </div>

                <div className="p-6 flex flex-col gap-4">
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      ['University', selected.university],
                      ['Course', selected.course],
                      ['Year of Study', selected.yearOfStudy],
                      ['Document Type', selected.docType],
                      ['Request Type', submissionTypeLabel(selected.submissionType)],
                      ['Trust Score', `${selected.trustScore} / 100`],
                      ['Submitted', timeAgo(selected.submittedAt)],
                    ].map(([key, value]) => (
                      <div key={key} className="bg-sand-50 rounded-xl p-3">
                        <p className="font-mono text-[10px] text-sand-500 mb-0.5">{key}</p>
                        <p className="font-body text-sm font-medium text-forest-900">{value}</p>
                      </div>
                    ))}
                  </div>

                  <div className="bg-sand-100 border-2 border-dashed border-sand-300 rounded-2xl h-36 overflow-hidden flex flex-col items-center justify-center gap-2">
                    {selected.studentIdUrl ? (
                      <img src={selected.studentIdUrl} alt={`${selected.fullName} student ID`} className="w-full h-full object-contain rounded-2xl" />
                    ) : (
                      <>
                        <p className="font-body text-sm text-sand-500">Document image preview unavailable</p>
                        <p className="font-mono text-[10px] text-sand-400">{selected.docType} · uploaded by student</p>
                      </>
                    )}
                  </div>

                  <div className="flex gap-3 mt-1">
                    <button
                      onClick={() => doApprove(selected._id)}
                      disabled={actionLoading === selected._id}
                      className="flex-1 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-body font-semibold text-sm rounded-xl py-3 transition-all"
                    >
                      {actionLoading === selected._id ? 'Approving...' : 'Approve'}
                    </button>
                    <button
                      onClick={() => setRejectModal(selected)}
                      disabled={actionLoading === selected._id}
                      className="flex-1 bg-red-50 border border-red-200 hover:bg-red-100 disabled:opacity-60 text-red-700 font-body font-semibold text-sm rounded-xl py-3 transition-all"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="surface-lift lg:col-span-3 bg-white border border-dashed border-sand-200 rounded-2xl flex items-center justify-center">
                <div className="text-center py-16">
                  <p className="font-body text-sm text-sand-400">Select a submission to review</p>
                </div>
              </div>
            )}
          </div>
        )
      )}

      {tab === 'reviewed' && (
        <div className="surface-lift bg-white border border-sand-200 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-sand-50 border-b border-sand-100">
                  {['Student', 'University', 'Request Type', 'Document', 'Reviewed', 'Action', 'Notes'].map((heading) => (
                    <th key={heading} className="font-mono text-[10px] text-sand-500 uppercase tracking-wider text-left px-5 py-2.5">{heading}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-sand-100">
                {reviewed.map((item) => (
                  <tr key={item._id} className="hover:bg-sand-50/40 transition-colors">
                    <td className="px-5 py-3 font-body text-sm font-medium text-forest-900">{item.fullName}</td>
                    <td className="px-5 py-3 font-body text-sm text-sand-600">{item.university}</td>
                    <td className="px-5 py-3 font-mono text-xs text-sand-500">{submissionTypeLabel(item.submissionType)}</td>
                    <td className="px-5 py-3 font-mono text-xs text-sand-500">{item.docType}</td>
                    <td className="px-5 py-3 font-mono text-xs text-sand-500">{timeAgo(item.reviewedAt)}</td>
                    <td className="px-5 py-3">
                      <span className={`font-mono text-[10px] px-2 py-0.5 rounded-full ${item.action === 'approved' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                        {item.action === 'approved' ? 'Approved' : 'Rejected'}
                      </span>
                    </td>
                    <td className="px-5 py-3 font-body text-xs text-sand-500">{item.rejectReason || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {rejectModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setRejectModal(null)}>
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-display font-bold text-lg text-forest-900 mb-1">Reject Submission</h3>
            <p className="font-body text-sm text-sand-500 mb-4">Rejecting ID for <strong className="text-forest-900">{rejectModal.fullName}</strong>. Please provide a reason.</p>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="e.g. Document not readable, ID expired, Name mismatch..."
              rows={3}
              className="w-full border border-sand-200 rounded-xl px-4 py-3 font-body text-sm text-forest-900 outline-none focus:border-forest-700 focus:ring-2 focus:ring-forest-700/10 resize-none mb-4"
            />
            <div className="flex gap-3">
              <button onClick={() => setRejectModal(null)} className="flex-1 bg-sand-100 hover:bg-sand-200 text-forest-800 font-body font-semibold text-sm rounded-xl py-2.5 transition-colors">
                Cancel
              </button>
              <button onClick={doReject} disabled={actionLoading !== ''} className="flex-1 bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white font-body font-semibold text-sm rounded-xl py-2.5 transition-colors">
                {actionLoading ? 'Rejecting...' : 'Confirm Reject'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
