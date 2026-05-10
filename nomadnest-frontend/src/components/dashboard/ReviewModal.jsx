import { useState } from 'react'
import { reviewAPI } from '../../services/api'

function StarPicker({ value, onChange, label }) {
  const [hovered, setHovered] = useState(0)
  const display = hovered || value

  const LABELS = { 1: 'Poor', 2: 'Fair', 3: 'Good', 4: 'Great', 5: 'Excellent' }

  return (
    <div className="flex flex-col gap-1.5">
      <p className="font-body text-xs font-medium text-forest-700">{label}</p>
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map(i => (
          <button
            key={i}
            type="button"
            onClick={() => onChange(i)}
            onMouseEnter={() => setHovered(i)}
            onMouseLeave={() => setHovered(0)}
            className="p-0.5 transition-transform duration-100 hover:scale-110 active:scale-95"
          >
            <svg
              className={`w-7 h-7 transition-colors duration-100 ${
                i <= display ? 'text-amber-400' : 'text-sand-200'
              }`}
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3 .921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
            </svg>
          </button>
        ))}
        {display > 0 && (
          <span className="font-mono text-xs text-amber-600 ml-1">{LABELS[display]}</span>
        )}
      </div>
    </div>
  )
}

export default function ReviewModal({ trip, companion, onClose, onSubmit }) {
  const CRITERIA = [
    { key: 'reliability',    label: 'Reliability',    desc: 'Punctual, dependable, kept plans' },
    { key: 'communication',  label: 'Communication',  desc: 'Responsive, clear, friendly' },
    { key: 'safety',         label: 'Safety',         desc: 'Responsible, cautious behaviour' },
    { key: 'friendliness',   label: 'Friendliness',   desc: 'Warm, enjoyable to travel with' },
  ]

  const [ratings, setRatings] = useState({ reliability: 0, communication: 0, safety: 0, friendliness: 0 })
  const [text, setText] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})

  const overall = (() => {
    const vals = Object.values(ratings).filter(v => v > 0)
    if (!vals.length) return 0
    return (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1)
  })()

  const validate = () => {
    const e = {}
    CRITERIA.forEach(c => {
      if (!ratings[c.key]) e[c.key] = 'Please rate this'
    })
    if (text.trim().length < 50) e.text = 'Write at least 50 characters'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = async () => {
    if (!validate()) return
    setLoading(true)
    const ok = await onSubmit({
      tripId: trip._id,
      companionId: companion._id,
      ratings,
      overall: parseFloat(overall),
      text,
    })
    setLoading(false)
    if (!ok) return
    setSubmitted(true)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-forest-900/60 backdrop-blur-sm"
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-lg bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[60vh]">
        <div className="bg-gradient-to-br from-forest-800 to-forest-900 px-6 py-5 shrink-0">
          <button onClick={onClose} className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/70 hover:text-white transition-all">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-rust-400 to-rust-600 flex items-center justify-center text-white font-display font-bold text-xl shrink-0 shadow-lg">
              {companion.fullName[0]}
            </div>
            <div>
              <p className="font-mono text-[10px] text-cream/50 uppercase tracking-widest mb-0.5">Rate your companion</p>
              <h2 className="font-display font-bold text-xl text-cream">{companion.fullName}</h2>
              <p className="font-body text-xs text-cream/60">{trip.origin} → {trip.destination}</p>
            </div>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {submitted ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center mb-4">
                <svg className="w-8 h-8 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h3 className="font-display font-bold text-xl text-forest-900 mb-2">Review Submitted!</h3>
              <p className="font-body text-sm text-forest-600/70 max-w-xs">
                Your review is saved. It'll be visible once {companion.fullName.split(' ')[0]} submits their review too.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {CRITERIA.map(c => (
                  <div key={c.key} className={`p-4 rounded-2xl border transition-all ${errors[c.key] ? 'border-red-200 bg-red-50/40' : 'border-sand-200 bg-sand-50/50'}`}>
                    <StarPicker
                      value={ratings[c.key]}
                      onChange={val => {
                        setRatings(r => ({ ...r, [c.key]: val }))
                        setErrors(e => ({ ...e, [c.key]: '' }))
                      }}
                      label={c.label}
                    />
                    <p className="font-body text-[11px] text-forest-600/50 mt-1">{c.desc}</p>
                    {errors[c.key] && <p className="font-body text-[11px] text-red-500 mt-1">{errors[c.key]}</p>}
                  </div>
                ))}
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="font-body text-xs font-medium text-forest-700">
                  Write your review <span className="text-rust-500">*</span> <span className="text-sand-400 font-normal">({text.length}/500)</span>
                </label>
                <textarea
                  value={text}
                  onChange={e => {
                    if (e.target.value.length <= 500) setText(e.target.value)
                    setErrors(e => ({ ...e, text: '' }))
                  }}
                  placeholder={`Share your honest experience travelling with ${companion.fullName.split(' ')[0]}...`}
                  rows={4}
                  className={`w-full font-body text-sm text-forest-900 bg-white border rounded-2xl px-4 py-3 placeholder:text-sand-400 outline-none resize-none transition-all leading-relaxed ${
                    errors.text ? 'border-red-300 focus:border-red-400 focus:ring-2 focus:ring-red-100' : 'border-sand-200 focus:border-forest-700 focus:ring-2 focus:ring-forest-700/10'
                  }`}
                />
                {errors.text && <p className="font-body text-xs text-red-500">{errors.text}</p>}
              </div>
              {!submitted && (
                <div className="px-6 py-4 border-t border-sand-100 flex items-center justify-between bg-sand-50/50 sticky bottom-0">
                  <button onClick={onClose} className="font-body text-sm text-forest-600/70 hover:text-forest-800 transition-colors px-4 py-2.5">Cancel</button>
                  <button onClick={handleSubmit} disabled={loading}
                    className="flex items-center gap-2 bg-forest-800 hover:bg-rust-500 text-cream font-body text-sm font-semibold px-6 py-2.5 rounded-xl transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed shadow-sm hover:shadow-md">
                    {loading ? (
                      <>
                        <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                        </svg>
                        Submitting...
                      </>
                    ) : (
                      <>
                        Submit Review
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                        </svg>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

