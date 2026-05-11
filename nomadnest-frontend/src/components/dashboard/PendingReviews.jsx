import { useEffect, useState } from 'react'
import { reviewAPI, userAPI } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import StarPicker from './StarPicker'
import { BADGE_CONFIG, VERIFICATION_CONFIG } from '../../utils/dashboardMeta'
import { emitDataChanged, onDataChanged } from '../../utils/dataSync'

const CRITERIA = [
  { key: 'reliability', label: 'Reliability', desc: 'Punctual, dependable, kept plans' },
  { key: 'communication', label: 'Communication', desc: 'Responsive, clear, friendly' },
  { key: 'safety', label: 'Safety', desc: 'Responsible, cautious behaviour' },
  { key: 'friendliness', label: 'Friendliness', desc: 'Warm, enjoyable to travel with' },
]

export default function PendingReviews({ className = '' }) {
  const { user } = useAuth()
  const [pending, setPending] = useState([])
  const [loading, setLoading] = useState(true)
  const [expanded, setExpanded] = useState(true)
  const [selected, setSelected] = useState(null)
  const [ratings, setRatings] = useState({})
  const [text, setText] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!user?._id) return
    fetchPending()
    const unsubscribe = onDataChanged(() => {
      fetchPending()
    })

    return unsubscribe
  }, [user?._id])

  const fetchPending = async () => {
    if (!user._id) return
    setLoading(true)
    setError('')
    try {
      const res = await reviewAPI.getPending()
      const pendingItems = Array.isArray(res?.data) ? res.data : []
      const pendingList = await Promise.all(
        pendingItems.map(async (item) => {
          try {
            const companionRes = await userAPI.getPublicProfile(item.otherUserId)
            const trip = item.trip || { origin: 'Unknown', destination: 'Unknown', endDate: new Date() }
            return { ...item, companion: companionRes?.data || null, trip }
          } catch {
            return item
          }
        })
      )
      setPending(pendingList)
    } catch (err) {
      setError('Failed to load pending reviews')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleRate = (criterion, value) => {
    setRatings(prev => ({ ...prev, [criterion]: value }))
    setError('')
  }

  const handleSubmit = async () => {
    if (!selected || Object.values(ratings).some(v => v === 0 || v === undefined)) {
      setError('Please rate all criteria')
      return
    }
    if (!text.trim()) {
      setError('Please add a short comment')
      return
    }
    setSubmitting(true)
    setError('')
    try {
      await reviewAPI.submit({
        tripId: selected.trip._id,
        revieweeId: selected.otherUserId,
        reliability: ratings.reliability,
        communication: ratings.communication,
        safety: ratings.safety,
        friendliness: ratings.friendliness,
        overallRating: Object.values(ratings).reduce((sum, v) => sum + v, 0) / 4,
        text: text.trim(),
      })
      await fetchPending()
      emitDataChanged({ scope: 'reviews' })
      setSelected(null)
      setRatings({})
      setText('')
    } catch (err) {
      setError(err.message || 'Failed to submit review')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className={`bg-white border border-sand-200 rounded-2xl p-8 text-center ${className}`}>
        <p className="text-sm text-sand-500">Loading pending reviews...</p>
      </div>
    )
  }

  return (
    <div className={`flex flex-col gap-4 bg-white border border-sand-200 rounded-2xl p-6 ${className}`}>
      <div className="flex items-center justify-between">
        <h3 className="font-display font-bold text-lg text-forest-900">
          Pending Reviews ({pending.length})
        </h3>
        <button
          onClick={() => setExpanded(!expanded)}
          className="w-9 h-9 rounded-full bg-sand-100 hover:bg-sand-200 flex items-center justify-center text-forest-600 transition-all group"
          title={expanded ? 'Collapse' : 'Expand'}
        >
          <svg className={`w-4 h-4 transition-transform duration-200 ${expanded ? 'rotate-0' : 'rotate-180'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
          </svg>
        </button>
      </div>

      {expanded ? (
        <>
          {pending.length === 0 ? (
            <div className="border-2 border-dashed border-sand-200 rounded-2xl p-12 text-center bg-sand-50/50">
              <svg className="w-16 h-16 text-sand-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <h4 className="font-display font-bold text-xl text-forest-900 mb-1">No pending reviews</h4>
              <p className="font-body text-sm text-sand-500 max-w-sm mx-auto">
                All completed trips reviewed. You're all caught up!
              </p>
            </div>
          ) : (
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {pending.map((item) => (
                <div key={item._id} className="group bg-sand-50 border border-sand-200 rounded-xl p-5 hover:shadow-md hover:border-forest-200 transition-all overflow-hidden">
                  <div className="flex items-start gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-rust-400 to-rust-500 flex items-center justify-center text-white font-display font-bold text-xl shrink-0 mt-0.5 shadow-md">
                      {item.companion?.name?.[0]?.toUpperCase() || '?'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-display font-bold text-base text-forest-900 line-clamp-1 mb-1">
                        {item.companion?.name || 'Travel companion'}
                      </h4>
                      <div className="flex flex-wrap gap-1.5 mb-2">
                        <span className="font-mono text-xs px-2 py-0.5 bg-white border rounded-lg text-forest-700 font-semibold">
                          {VERIFICATION_CONFIG[item.companion?.verificationLevel || 'unverified']?.label || 'Unverified'}
                        </span>
                        {item.companion?.trustBadge && (
                          <span className={`font-mono text-xs px-2 py-0.5 rounded-lg font-semibold ${BADGE_CONFIG[item.companion.trustBadge]?.color}`}>
                            {BADGE_CONFIG[item.companion.trustBadge]?.label}
                          </span>
                        )}
                      </div>
                      <p className="font-body text-sm text-sand-600 mb-1">
                        {item.trip?.origin} → {item.trip?.destination}
                      </p>
                      <p className="font-body text-xs text-sand-500">
                        Ended {item.trip?.endDate ? new Date(item.trip.endDate).toLocaleDateString('en-IN') : 'Recently'}
                      </p>
                    </div>
                    <button
                      onClick={() => setSelected(item)}
                      className="font-body font-semibold bg-forest-600 hover:bg-forest-700 text-cream px-6 py-2.5 rounded-xl text-sm transition-all whitespace-nowrap shadow-sm hover:shadow-md ml-auto"
                    >
                      Write Review
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        <div className="h-20 bg-sand-50 border border-sand-200 rounded-xl flex items-center px-5 text-sand-500">
          <span className="font-body text-sm">{pending.length} pending review{pending.length !== 1 ? 's' : ''} hidden</span>
        </div>
      )}

      {selected && (
        <div className="border-t pt-5 border-sand-200">
          <h4 className="font-display font-bold text-base text-forest-900 mb-4">
            Review <span className="text-forest-700 font-normal">{selected.companion?.name || 'companion'}</span>
          </h4>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-2.5 rounded-xl font-body text-sm mb-4">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
            {CRITERIA.map((c) => (
              <StarPicker
                key={c.key}
                label={c.label}
                desc={c.desc}
                value={ratings[c.key] || 0}
                onChange={(v) => handleRate(c.key, v)}
              />
            ))}
          </div>

          <div className="flex flex-col gap-1.5 mb-5">
            <label className="font-body text-sm font-medium text-forest-800">
              Written feedback <span className="text-rust-500">*</span>
            </label>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value.slice(0, 500))}
              placeholder="Share your honest experience with this travel companion (required)..."
              rows={3}
              className="w-full font-body text-sm resize-none bg-white border border-sand-200 rounded-xl px-4 py-3 placeholder:text-sand-400 focus:border-forest-700 focus:ring-2 focus:ring-forest-700/10 transition-all"
            />
            <div className="flex justify-between text-xs font-mono text-sand-400">
              <span>Required</span>
              <span>{text.length}/500</span>
            </div>
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => {
                setSelected(null)
                setRatings({})
                setText('')
                setError('')
              }}
              className="flex-1 font-body font-medium text-forest-700 border border-sand-200 px-5 py-2.5 rounded-xl hover:bg-sand-50 transition-all"
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={submitting}
              className="flex-1 font-body font-semibold bg-forest-600 hover:bg-forest-700 disabled:opacity-60 disabled:cursor-not-allowed text-cream px-5 py-2.5 rounded-xl shadow-sm hover:shadow-md transition-all flex items-center justify-center gap-2"
            >
              {submitting ? (
                <>
                  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                  </svg>
                  Submitting...
                </>
              ) : (
                'Submit Review'
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
