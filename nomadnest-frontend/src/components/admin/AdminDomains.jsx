import { useEffect, useMemo, useState } from 'react'
import { adminAPI } from '../../services/api'

function timeAgo(iso) {
  if (!iso) return 'Just now'
  const diff = Date.now() - new Date(iso)
  const h = Math.floor(diff / 3600000)
  const d = Math.floor(diff / 86400000)
  if (h < 1) return 'Just now'
  if (h < 24) return `${h}h ago`
  return `${d}d ago`
}

const STATUS_STYLES = {
  approved: 'bg-emerald-100 text-emerald-700',
  rejected: 'bg-red-100 text-red-700',
  pending: 'bg-amber-100 text-amber-700',
}

export default function AdminDomains() {
  const [tab, setTab] = useState('pending')
  const [reviews, setReviews] = useState([])
  const [domains, setDomains] = useState([])
  const [selectedReview, setSelectedReview] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({
    institutionName: '',
    adminNotes: '',
  })
  const [newDomain, setNewDomain] = useState({
    domain: '',
    institutionName: '',
    status: 'approved',
    notes: '',
  })

  const loadData = async () => {
    setLoading(true)
    setError('')
    try {
      const [reviewRes, domainRes] = await Promise.all([
        adminAPI.getInstitutionDomainReviews('status=pending'),
        adminAPI.getInstitutionDomains(),
      ])
      const pendingReviews = reviewRes?.data?.reviews || []
      setReviews(pendingReviews)
      setDomains(domainRes?.data?.domains || [])

      if (pendingReviews.length > 0) {
        const activeReview = pendingReviews[0]
        setSelectedReview(activeReview)
        setForm({
          institutionName: activeReview.claimedInstitutionName || '',
          adminNotes: activeReview.adminNotes || '',
        })
      } else {
        setSelectedReview(null)
      }
    } catch (err) {
      setError(err.message || 'Could not load institution domains')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const groupedDomains = useMemo(() => ({
    approved: domains.filter((item) => item.status === 'approved'),
    rejected: domains.filter((item) => item.status === 'rejected'),
  }), [domains])

  const chooseReview = (review) => {
    setSelectedReview(review)
    setForm({
      institutionName: review.claimedInstitutionName || '',
      adminNotes: review.adminNotes || '',
    })
  }

  const handleReview = async (status) => {
    if (!selectedReview) return
    setSaving(true)
    setError('')
    try {
      await adminAPI.reviewInstitutionDomain(selectedReview._id, {
        status,
        institutionName: form.institutionName,
        adminNotes: form.adminNotes,
      })
      await loadData()
    } catch (err) {
      setError(err.message || 'Could not save domain review')
    } finally {
      setSaving(false)
    }
  }

  const handleCreateDomain = async () => {
    setSaving(true)
    setError('')
    try {
      await adminAPI.createInstitutionDomain(newDomain)
      setNewDomain({ domain: '', institutionName: '', status: 'approved', notes: '' })
      await loadData()
      setTab('registry')
    } catch (err) {
      setError(err.message || 'Could not save institution domain')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div>Loading...</div>

  return (
    <div className="flex flex-col gap-5 w-full">
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-2">
          <p className="font-body text-xs text-red-600">{error}</p>
        </div>
      )}

      <div className="flex gap-1 bg-sand-100 p-1 rounded-xl self-start">
        {[
          ['pending', `Pending Reviews (${reviews.length})`],
          ['registry', `Approved Domains (${groupedDomains.approved.length})`],
          ['rejected', `Rejected Domains (${groupedDomains.rejected.length})`],
        ].map(([id, label]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`font-body text-sm font-medium px-4 py-1.5 rounded-lg transition-all ${tab === id ? 'bg-white text-forest-900 shadow-sm' : 'text-sand-600 hover:text-forest-800'}`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="surface-lift bg-white border border-sand-200 rounded-2xl p-5">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <input
            value={newDomain.domain}
            onChange={(e) => setNewDomain((current) => ({ ...current, domain: e.target.value }))}
            placeholder="college.ac.in"
            className="border border-sand-200 rounded-xl px-4 py-3 font-body text-sm text-forest-900 outline-none focus:border-forest-700"
          />
          <input
            value={newDomain.institutionName}
            onChange={(e) => setNewDomain((current) => ({ ...current, institutionName: e.target.value }))}
            placeholder="Institution name"
            className="border border-sand-200 rounded-xl px-4 py-3 font-body text-sm text-forest-900 outline-none focus:border-forest-700"
          />
          <select
            value={newDomain.status}
            onChange={(e) => setNewDomain((current) => ({ ...current, status: e.target.value }))}
            className="border border-sand-200 rounded-xl px-4 py-3 font-body text-sm text-forest-900 outline-none focus:border-forest-700"
          >
            <option value="approved">Approve domain</option>
            <option value="rejected">Reject domain</option>
          </select>
          <button
            onClick={handleCreateDomain}
            disabled={saving}
            className="bg-forest-800 text-cream font-body font-semibold text-sm rounded-xl py-3 hover:bg-rust-500 transition-colors disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Add Domain'}
          </button>
        </div>
      </div>

      {tab === 'pending' && (
        reviews.length === 0 ? (
          <div className="bg-white border border-sand-200 rounded-2xl p-12 text-center">
            <p className="font-display font-bold text-lg text-forest-900 mb-1">No pending domain reviews</p>
            <p className="font-body text-sm text-sand-500">Unknown institution emails will land here for approval.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
            <div className="lg:col-span-2 flex flex-col gap-3">
              {reviews.map((review) => (
                <button
                  key={review._id}
                  onClick={() => chooseReview(review)}
                  className={`surface-lift w-full text-left bg-white border rounded-2xl p-4 transition-all ${selectedReview?._id === review._id ? 'border-rust-400 ring-2 ring-rust-400/20' : 'border-sand-200'}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-body text-sm font-semibold text-forest-900 truncate">{review.domain}</p>
                      <p className="font-body text-xs text-sand-500 truncate">{review.claimedInstitutionName || 'Institution not provided'}</p>
                    </div>
                    <span className="font-mono text-[10px] text-sand-400 shrink-0">{timeAgo(review.updatedAt || review.createdAt)}</span>
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <span className="font-mono text-[10px] bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">{review.requestCount || 1} requests</span>
                    <span className={`font-mono text-[10px] px-2 py-0.5 rounded-full ${STATUS_STYLES[review.status]}`}>{review.status}</span>
                  </div>
                </button>
              ))}
            </div>

            <div className="surface-lift lg:col-span-3 bg-white border border-sand-200 rounded-2xl p-6 flex flex-col gap-4">
              {selectedReview && (
                <>
                  <div>
                    <h3 className="font-display font-bold text-xl text-forest-900">{selectedReview.domain}</h3>
                    <p className="font-body text-sm text-sand-500">Latest sample email: {selectedReview.sampleEmail || 'N/A'}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    {[
                      ['Claimed institution', selectedReview.claimedInstitutionName || 'Not provided'],
                      ['Requests', selectedReview.requestCount || 1],
                      ['Source', selectedReview.source || 'register'],
                      ['Updated', timeAgo(selectedReview.updatedAt || selectedReview.createdAt)],
                    ].map(([label, value]) => (
                      <div key={label} className="bg-sand-50 rounded-xl p-3">
                        <p className="font-mono text-[10px] text-sand-500 mb-0.5">{label}</p>
                        <p className="font-body text-sm font-medium text-forest-900 break-words">{value}</p>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 gap-3">
                    <input
                      value={form.institutionName}
                      onChange={(e) => setForm((current) => ({ ...current, institutionName: e.target.value }))}
                      placeholder="Approved institution name"
                      className="border border-sand-200 rounded-xl px-4 py-3 font-body text-sm text-forest-900 outline-none focus:border-forest-700"
                    />
                    <textarea
                      value={form.adminNotes}
                      onChange={(e) => setForm((current) => ({ ...current, adminNotes: e.target.value }))}
                      placeholder="Admin notes"
                      rows={4}
                      className="border border-sand-200 rounded-xl px-4 py-3 font-body text-sm text-forest-900 outline-none focus:border-forest-700 resize-none"
                    />
                  </div>

                  <div className="flex gap-3 mt-1">
                    <button
                      onClick={() => handleReview('approved')}
                      disabled={saving}
                      className="flex-1 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-body font-semibold text-sm rounded-xl py-3 transition-all"
                    >
                      {saving ? 'Saving...' : 'Approve Domain'}
                    </button>
                    <button
                      onClick={() => handleReview('rejected')}
                      disabled={saving}
                      className="flex-1 bg-red-50 border border-red-200 hover:bg-red-100 disabled:opacity-60 text-red-700 font-body font-semibold text-sm rounded-xl py-3 transition-all"
                    >
                      Reject Domain
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )
      )}

      {(tab === 'registry' || tab === 'rejected') && (
        <div className="surface-lift bg-white border border-sand-200 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-sand-50 border-b border-sand-100">
                  {['Domain', 'Institution', 'Status', 'Source', 'Updated'].map((heading) => (
                    <th key={heading} className="font-mono text-[10px] text-sand-500 uppercase tracking-wider text-left px-5 py-2.5">{heading}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-sand-100">
                {(tab === 'registry' ? groupedDomains.approved : groupedDomains.rejected).map((item) => (
                  <tr key={item._id} className="hover:bg-sand-50/40 transition-colors">
                    <td className="px-5 py-3 font-body text-sm font-medium text-forest-900">{item.domain}</td>
                    <td className="px-5 py-3 font-body text-sm text-sand-600">{item.institutionName}</td>
                    <td className="px-5 py-3">
                      <span className={`font-mono text-[10px] px-2 py-0.5 rounded-full ${STATUS_STYLES[item.status]}`}>{item.status}</span>
                    </td>
                    <td className="px-5 py-3 font-mono text-xs text-sand-500">{item.source || 'manual'}</td>
                    <td className="px-5 py-3 font-mono text-xs text-sand-500">{timeAgo(item.updatedAt || item.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
