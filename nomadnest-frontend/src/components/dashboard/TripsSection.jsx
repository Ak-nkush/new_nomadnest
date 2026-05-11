import { useEffect, useState } from 'react'
import { BADGE_CONFIG, VERIFICATION_CONFIG, PURPOSE_LABELS } from '../../utils/dashboardMeta'
import { connectionAPI, reviewAPI, safetyAPI, tripAPI } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { emitDataChanged, onDataChanged } from '../../utils/dataSync'
import ReviewModal from './ReviewModal'

// ─── Helpers ──────────────────────────────────────────────────────────────────
const STATUS_CONFIG = {
  upcoming: { label: 'Upcoming', color: 'bg-blue-50 text-blue-700 border-blue-200', dot: 'bg-blue-500' },
  ongoing: { label: 'Ongoing', color: 'bg-emerald-50 text-emerald-700 border-emerald-200', dot: 'bg-emerald-500 animate-pulse' },
  completed: { label: 'Completed', color: 'bg-sand-100 text-sand-700 border-sand-200', dot: 'bg-sand-400' },
  cancelled: { label: 'Cancelled', color: 'bg-red-50 text-red-600 border-red-200', dot: 'bg-red-400' },
}

const MODE_ICONS = { flight: '✈️', train: '🚂', bus: '🚌', car: '🚗', bike: '🏍️', mixed: '🗺️' }

const PURPOSE_TO_API = {
  internship: 'internship',
  fieldVisit: 'fieldVisit',
  fellowship: 'fellowship',
  volunteer: 'fieldVisit',
  homeVisit: 'homeVisit',
  summerBreak: 'casualTrip',
  winterBreak: 'casualTrip',
  studyExchange: 'studyExchange',
  gapYear: 'gapYear',
  casual: 'casualTrip',
  casualTrip: 'casualTrip',
}

const normalizePurpose = (purpose) => PURPOSE_TO_API[purpose] || 'casualTrip'

function formatDate(d) {
  return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}
function formatDateTime(d) {
  return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}
function daysBetween(a, b) {
  return Math.max(0, Math.ceil((new Date(b) - new Date(a)) / (1000 * 60 * 60 * 24)))
}

// ─── Interactive Star Picker ──────────────────────────────────────────────────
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
              className={`w-7 h-7 transition-colors duration-100 ${i <= display ? 'text-amber-400' : 'text-sand-200'
                }`}
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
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

// ─── Static Star Display ──────────────────────────────────────────────────────
function StarRating({ rating }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map(i => (
        <svg key={i} className={`w-3.5 h-3.5 ${i <= Math.round(rating) ? 'text-amber-400' : 'text-sand-200'}`} fill="currentColor" viewBox="0 0 20 20">
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
        </svg>
      ))}
      <span className="font-mono text-xs text-forest-700 ml-1">{rating}</span>
    </div>
  )
}



// ─── Alert Toggle ─────────────────────────────────────────────────────────────
function AlertToggle({ enabled, onToggle, tripStatus }) {
  const [loading, setLoading] = useState(false)
  const [justChanged, setJustChanged] = useState(false)

 const handleToggle = async () => {
  setLoading(true)
  try {
    const nextValue = !enabled
    const success = await onToggle(nextValue)
    if (success) {
      setJustChanged(true)
      setTimeout(() => setJustChanged(false), 2000)
    }
  } catch (error) {
    console.error('Toggle failed:', error)
  } finally {
    setLoading(false)
  }
}

  // Cancelled trips can't change alerts
  const isDisabled = tripStatus === 'cancelled' || loading

  return (
    <div className={`flex items-center justify-between gap-3 rounded-xl px-4 py-3 border transition-all duration-300 ${enabled ? 'bg-amber-50 border-amber-200' : 'bg-sand-50 border-sand-200'
      }`}>
      <div className="flex items-center gap-2.5 min-w-0">
        <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-all ${enabled ? 'bg-amber-100' : 'bg-sand-100'
          }`}>
          {loading ? (
            <svg className="w-4 h-4 animate-spin text-sand-400" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
          ) : (
            <svg
              className={`w-4 h-4 transition-colors ${enabled ? 'text-amber-600' : 'text-sand-400'}`}
              fill="none" stroke="currentColor" viewBox="0 0 24 24"
            >
              {enabled ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              )}
            </svg>
          )}
        </div>
        <div className="min-w-0">
          <p className={`font-body text-xs font-semibold ${enabled ? 'text-amber-800' : 'text-sand-600'}`}>
            Emergency alerts {enabled ? 'on' : 'off'}
          </p>
          <p className={`font-body text-[11px] ${enabled ? 'text-amber-600/80' : 'text-sand-400'} truncate`}>
            {enabled
              ? 'Your contact is notified at trip start, end & overdue'
              : 'No alerts sent to your emergency contact'}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {justChanged && (
          <span className={`font-mono text-[10px] font-semibold ${enabled ? 'text-amber-600' : 'text-sand-500'}`}>
            {enabled ? 'Enabled' : 'Disabled'}
          </span>
        )}
        <button
          type="button"
          disabled={isDisabled}
          onClick={handleToggle}
          title={tripStatus === 'cancelled' ? 'Cannot change alerts for cancelled trips' : ''}
          className={`relative w-11 h-6 rounded-full transition-all duration-300 shrink-0 disabled:opacity-50 disabled:cursor-not-allowed ${enabled ? 'bg-amber-500' : 'bg-sand-300'
            }`}
        >
          <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow-sm transition-all duration-300 ${enabled ? 'translate-x-5' : 'translate-x-0'
            }`} />
        </button>
      </div>
    </div>
  )
}

// ─── Trip Timeline ────────────────────────────────────────────────────────────
function TripTimeline({ events }) {
  return (
    <div className="flex flex-col">
      {events.map((ev, i) => (
        <div key={i} className="flex items-start gap-3">
          <div className="flex flex-col items-center">
            <div className={`w-3 h-3 rounded-full border-2 shrink-0 mt-0.5 ${ev.done ? 'bg-emerald-500 border-emerald-500' : 'bg-white border-sand-300'}`} />
            {i < events.length - 1 && <div className={`w-px min-h-[18px] my-0.5 ${ev.done ? 'bg-emerald-300' : 'bg-sand-200'}`} />}
          </div>
          <div className="pb-2.5">
            <p className={`font-body text-xs font-medium ${ev.done ? 'text-forest-800' : 'text-sand-400'}`}>{ev.event}</p>
            <p className="font-mono text-[10px] text-sand-400">{formatDateTime(ev.date)}</p>
          </div>
        </div>
      ))}
    </div>
  )
}

// ─── Companion Chip ───────────────────────────────────────────────────────────
function CompanionChip({ companion }) {
  const badge = BADGE_CONFIG[companion.trustBadge]
  const verif = VERIFICATION_CONFIG[companion.verificationLevel]
  return (
    <div className="flex items-center gap-2.5 bg-sand-50 border border-sand-200 rounded-xl px-3 py-2.5">
      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-rust-400 to-rust-600 flex items-center justify-center text-white font-display font-bold text-sm shrink-0">
        {companion.fullName[0]}
      </div>
      <div className="min-w-0">
        <p className="font-body text-sm font-semibold text-forest-900 truncate">{companion.fullName}</p>
        <p className="font-body text-xs text-forest-600/60 truncate">{companion.university}</p>
        <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
          <span className={`font-mono text-[9px] border rounded-full px-1.5 py-0.5 ${verif.bg} ${verif.color}`}>{verif.label}</span>
          <span className={`font-mono text-[9px] px-1.5 py-0.5 rounded-full ${badge.color}`}>{badge.label}</span>
        </div>
      </div>
    </div>
  )
}

// ─── Review Display Card ──────────────────────────────────────────────────────
function ReviewCard({ review, type }) {
  return (
    <div className={`rounded-xl p-4 border ${type === 'received' ? 'bg-amber-50 border-amber-100' : 'bg-sand-50 border-sand-200'}`}>
      <div className="flex items-center justify-between mb-2">
        <p className="font-mono text-[10px] uppercase tracking-wide text-sand-500">
          {type === 'received' ? `From ${review.from}` : `Your review for ${review.to}`}
        </p>
        <StarRating rating={review.rating} />
      </div>
      <p className="font-body text-sm text-forest-700/80 leading-relaxed italic">"{review.text}"</p>
    </div>
  )
}

// ─── Group Trip Modal ─────────────────────────────────────────────────────────
const MAX_MEMBERS = 8  // including yourself

const PURPOSE_OPTIONS = [
  { value: 'internship', label: 'Internship', icon: '💼' },
  { value: 'summerBreak', label: 'Summer Break', icon: '☀️' },
  { value: 'winterBreak', label: 'Winter Break', icon: '❄️' },
  { value: 'casualTrip', label: 'Casual Trip', icon: '🎒' },
  { value: 'volunteer', label: 'Volunteer', icon: '🤝' },
  { value: 'homeVisit', label: 'Home Visit', icon: '🏠' },
  { value: 'studyExchange', label: 'Study Exchange', icon: '✈️' },
  { value: 'fellowship', label: 'Fellowship', icon: '🎓' },
  { value: 'fieldVisit', label: 'Field Visit', icon: '🔬' },
]

const MODE_OPTIONS = [
  { value: 'flight', label: 'Flight', icon: '✈️' },
  { value: 'train', label: 'Train', icon: '🚂' },
  { value: 'bus', label: 'Bus', icon: '🚌' },
  { value: 'car', label: 'Car/Cab', icon: '🚗' },
  { value: 'bike', label: 'Bike', icon: '🏍️' },
  { value: 'mixed', label: 'Mixed', icon: '🗺️' },
]

const VISIBILITY_OPTIONS = [
  { value: 'public', label: 'Public', icon: '🌐' },
  { value: 'connectionsOnly', label: 'Connections', icon: '🤝' },
  { value: 'private', label: 'Private', icon: '🔒' },
]

function GroupTripModal({ onClose, onSubmit, connections, currentUser }) {
  const [step, setStep] = useState(1)  // 1 = trip details, 2 = invite members, 3 = review & confirm

  // Step 1 form state
  const [form, setForm] = useState({
    destination: '', origin: '', startDate: '', endDate: '',
    purpose: '', visibility: 'public', modeOfTravel: '', description: '',
  })
  const [formErrors, setFormErrors] = useState({})

  // Step 2 invite state
  const [search, setSearch] = useState('')
  const [invited, setInvited] = useState([])  // array of connection objects
  const slotsLeft = MAX_MEMBERS - 1 - invited.length  // -1 for yourself

  // Step 3 submit state
  const [loading, setLoading] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [submitError, setSubmitError] = useState('')

  const setField = (k, v) => {
    setForm(f => ({ ...f, [k]: v }))
    setFormErrors(e => ({ ...e, [k]: '' }))
  }

  const validateStep1 = () => {
    const e = {}
    if (!form.destination.trim()) e.destination = 'Required'
    if (!form.origin.trim()) e.origin = 'Required'
    if (!form.startDate) e.startDate = 'Required'
    if (!form.endDate) e.endDate = 'Required'
    if (form.startDate && form.endDate && form.endDate < form.startDate) e.endDate = 'Must be after start date'
    if (!form.purpose) e.purpose = 'Select a purpose'
    if (!form.modeOfTravel) e.modeOfTravel = 'Select travel mode'
    setFormErrors(e)
    return Object.keys(e).length === 0
  }

  const filteredConnections = connections.filter(c => {
    const q = search.toLowerCase()
    return c.fullName.toLowerCase().includes(q) || c.university.toLowerCase().includes(q)
  })

  const toggleInvite = (conn) => {
    if (invited.find(i => i._id === conn._id)) {
      setInvited(invited.filter(i => i._id !== conn._id))
    } else {
      if (slotsLeft <= 0) return
      setInvited([...invited, conn])
    }
  }

  const handleSubmit = async () => {
    setLoading(true)
    setSubmitError('')

    try {
      const result = await onSubmit({ ...form, invited })

      if (result?.success !== false) {
        setSubmitted(true)
        setTimeout(() => onClose(), 2000)
      } else {
        setSubmitError(result?.message || 'Failed to create trip')
      }
    } catch (error) {
      console.error('Submit error:', error)
      setSubmitError('Failed to submit. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const STEPS = ['Trip Details', 'Invite Members', 'Review & Confirm']

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-forest-900/60 backdrop-blur-sm"
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-lg bg-white rounded-3xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">

        {/* ── Header ── */}
        <div className="bg-gradient-to-br from-forest-800 to-forest-900 px-6 py-5 shrink-0">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-rust-500 flex items-center justify-center shrink-0">
                <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </div>
              <div>
                <h2 className="font-display font-bold text-lg text-cream leading-tight">Plan a Group Trip</h2>
                <p className="font-mono text-[10px] text-cream/50">Up to {MAX_MEMBERS} members including you</p>
              </div>
            </div>
            <button onClick={onClose} className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/70 hover:text-white transition-all">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Step progress */}
          <div className="flex items-center gap-0">
            {STEPS.map((label, i) => {
              const idx = i + 1
              const done = step > idx
              const active = step === idx
              return (
                <div key={i} className="flex items-center flex-1">
                  <div className="flex flex-col items-center gap-1">
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-mono font-bold transition-all duration-300 ${done ? 'bg-emerald-500 text-white' :
                        active ? 'bg-rust-500 text-white ring-4 ring-rust-500/30' :
                          'bg-white/15 text-cream/50'
                      }`}>
                      {done ? (
                        <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                      ) : idx}
                    </div>
                    <span className={`font-mono text-[9px] whitespace-nowrap ${active ? 'text-cream font-semibold' : 'text-cream/40'}`}>{label}</span>
                  </div>
                  {i < STEPS.length - 1 && (
                    <div className={`flex-1 h-px mx-2 mb-4 transition-all duration-300 ${done ? 'bg-emerald-500' : 'bg-white/15'}`} />
                  )}
                </div>
              )
            })}
          </div>
        </div>

        {/* ── Scrollable body ── */}
        <div className="flex-1 overflow-y-auto">

          {/* ── Step 1: Trip Details ── */}
          {step === 1 && (
            <div className="px-6 py-5 flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-3">
                {/* Origin */}
                <div className="flex flex-col gap-1.5">
                  <label className="font-body text-xs font-medium text-forest-700">From <span className="text-rust-500">*</span></label>
                  <input value={form.origin} onChange={e => setField('origin', e.target.value)}
                    placeholder="Your city"
                    className={`w-full font-body text-sm text-forest-900 bg-white border rounded-xl px-3.5 py-2.5 placeholder:text-sand-400 outline-none transition-all ${formErrors.origin ? 'border-red-300 focus:ring-2 focus:ring-red-100' : 'border-sand-200 focus:border-forest-700 focus:ring-2 focus:ring-forest-700/10'}`}
                  />
                  {formErrors.origin && <p className="font-body text-[11px] text-red-500">{formErrors.origin}</p>}
                </div>
                {/* Destination */}
                <div className="flex flex-col gap-1.5">
                  <label className="font-body text-xs font-medium text-forest-700">To <span className="text-rust-500">*</span></label>
                  <input value={form.destination} onChange={e => setField('destination', e.target.value)}
                    placeholder="Destination"
                    className={`w-full font-body text-sm text-forest-900 bg-white border rounded-xl px-3.5 py-2.5 placeholder:text-sand-400 outline-none transition-all ${formErrors.destination ? 'border-red-300 focus:ring-2 focus:ring-red-100' : 'border-sand-200 focus:border-forest-700 focus:ring-2 focus:ring-forest-700/10'}`}
                  />
                  {formErrors.destination && <p className="font-body text-[11px] text-red-500">{formErrors.destination}</p>}
                </div>
                {/* Start date */}
                <div className="flex flex-col gap-1.5">
                  <label className="font-body text-xs font-medium text-forest-700">Start Date <span className="text-rust-500">*</span></label>
                  <input type="date" value={form.startDate} onChange={e => setField('startDate', e.target.value)}
                    className={`w-full font-body text-sm text-forest-900 bg-white border rounded-xl px-3.5 py-2.5 outline-none transition-all ${formErrors.startDate ? 'border-red-300 focus:ring-2 focus:ring-red-100' : 'border-sand-200 focus:border-forest-700 focus:ring-2 focus:ring-forest-700/10'}`}
                  />
                  {formErrors.startDate && <p className="font-body text-[11px] text-red-500">{formErrors.startDate}</p>}
                </div>
                {/* End date */}
                <div className="flex flex-col gap-1.5">
                  <label className="font-body text-xs font-medium text-forest-700">End Date <span className="text-rust-500">*</span></label>
                  <input type="date" value={form.endDate} onChange={e => setField('endDate', e.target.value)}
                    className={`w-full font-body text-sm text-forest-900 bg-white border rounded-xl px-3.5 py-2.5 outline-none transition-all ${formErrors.endDate ? 'border-red-300 focus:ring-2 focus:ring-red-100' : 'border-sand-200 focus:border-forest-700 focus:ring-2 focus:ring-forest-700/10'}`}
                  />
                  {formErrors.endDate && <p className="font-body text-[11px] text-red-500">{formErrors.endDate}</p>}
                </div>
              </div>

              {/* Purpose */}
              <div className="flex flex-col gap-1.5">
                <label className="font-body text-xs font-medium text-forest-700">Trip Purpose <span className="text-rust-500">*</span></label>
                <div className="grid grid-cols-4 gap-2">
                  {PURPOSE_OPTIONS.map(p => (
                    <button key={p.value} type="button" onClick={() => setField('purpose', p.value)}
                      className={`flex flex-col items-center gap-1 px-2 py-2.5 rounded-xl border text-center transition-all duration-150 ${form.purpose === p.value ? 'bg-forest-800 border-forest-800 text-cream' : 'bg-white border-sand-200 text-forest-700 hover:border-forest-700/40'
                        }`}>
                      <span className="text-base leading-none">{p.icon}</span>
                      <span className="font-body text-[10px] font-medium leading-tight">{p.label}</span>
                    </button>
                  ))}
                </div>
                {formErrors.purpose && <p className="font-body text-[11px] text-red-500">{formErrors.purpose}</p>}
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="font-body text-xs font-medium text-forest-700">Visibility</label>
                <div className="grid grid-cols-3 gap-2">
                  {VISIBILITY_OPTIONS.map(option => (
                    <button key={option.value} type="button" onClick={() => setField('visibility', option.value)}
                      className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border transition-all duration-150 ${form.visibility === option.value ? 'bg-forest-800 border-forest-800 text-cream' : 'bg-white border-sand-200 text-forest-700 hover:border-forest-700/40'
                        }`}>
                      <span className="text-sm">{option.icon}</span>
                      <span className="font-body text-xs font-medium">{option.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Mode of travel */}
              <div className="flex flex-col gap-1.5">
                <label className="font-body text-xs font-medium text-forest-700">Mode of Travel <span className="text-rust-500">*</span></label>
                <div className="grid grid-cols-3 gap-2">
                  {MODE_OPTIONS.map(m => (
                    <button key={m.value} type="button" onClick={() => setField('modeOfTravel', m.value)}
                      className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border transition-all duration-150 ${form.modeOfTravel === m.value ? 'bg-forest-800 border-forest-800 text-cream' : 'bg-white border-sand-200 text-forest-700 hover:border-forest-700/40'
                        }`}>
                      <span className="text-sm">{m.icon}</span>
                      <span className="font-body text-xs font-medium">{m.label}</span>
                    </button>
                  ))}
                </div>
                {formErrors.modeOfTravel && <p className="font-body text-[11px] text-red-500">{formErrors.modeOfTravel}</p>}
              </div>

              {/* Description */}
              <div className="flex flex-col gap-1.5">
                <label className="font-body text-xs font-medium text-forest-700">Trip Notes <span className="font-normal text-sand-400">(optional)</span></label>
                <textarea value={form.description} onChange={e => setField('description', e.target.value.slice(0, 300))}
                  placeholder="What's the plan? Share context for your invitees..."
                  rows={2}
                  className="w-full font-body text-sm text-forest-900 bg-white border border-sand-200 rounded-xl px-3.5 py-2.5 placeholder:text-sand-400 outline-none resize-none focus:border-forest-700 focus:ring-2 focus:ring-forest-700/10 transition-all"
                />
                <p className="font-mono text-[10px] text-sand-400 text-right">{form.description.length}/300</p>
              </div>
              {submitError && <p className="font-body text-[11px] text-red-500">{submitError}</p>}
            </div>
          )}

          {/* ── Step 2: Invite Members ── */}
          {step === 2 && (
            <div className="px-6 py-5 flex flex-col gap-4">
              {/* Slot counter */}
              <div className="flex items-center justify-between bg-forest-800/5 border border-forest-800/10 rounded-2xl px-4 py-3">
                <div className="flex items-center gap-2">
                  {/* Member dots */}
                  <div className="flex items-center gap-1">
                    {/* You (always filled) */}
                    <div className="w-7 h-7 rounded-full bg-gradient-to-br from-rust-400 to-rust-600 flex items-center justify-center text-white font-display font-bold text-xs shrink-0 ring-2 ring-white">
                      {currentUser?.name?.[0] || 'Y'}
                    </div>
                    {/* Invited */}
                    {invited.map(c => (
                      <div key={c._id} className="w-7 h-7 rounded-full bg-gradient-to-br from-forest-600 to-forest-800 flex items-center justify-center text-white font-display font-bold text-xs shrink-0 ring-2 ring-white">
                        {c.fullName[0]}
                      </div>
                    ))}
                    {/* Empty slots */}
                    {Array.from({ length: slotsLeft }).map((_, i) => (
                      <div key={i} className="w-7 h-7 rounded-full bg-sand-100 border-2 border-dashed border-sand-300 shrink-0" />
                    ))}
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-mono text-xs font-bold text-forest-900">{invited.length + 1} / {MAX_MEMBERS}</p>
                  <p className="font-mono text-[10px] text-sand-400">{slotsLeft} slot{slotsLeft !== 1 ? 's' : ''} left</p>
                </div>
              </div>

              {/* Search */}
              <div className="relative">
                <svg className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-sand-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <input type="text" value={search} onChange={e => setSearch(e.target.value)}
                  placeholder="Search your connections..."
                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-sand-200 rounded-xl font-body text-sm text-forest-900 placeholder:text-sand-400 outline-none focus:border-forest-700 focus:ring-2 focus:ring-forest-700/10 transition-all"
                />
              </div>

              {/* Connection list */}
              <div className="flex flex-col gap-2">
                {filteredConnections.length === 0 && (
                  <p className="font-body text-sm text-sand-400 text-center py-6">No connections found</p>
                )}
                {filteredConnections.map(conn => {
                  const badge = BADGE_CONFIG[conn.trustBadge]
                  const verif = VERIFICATION_CONFIG[conn.verificationLevel]
                  const isInvited = !!invited.find(i => i._id === conn._id)
                  const isFull = slotsLeft <= 0 && !isInvited

                  return (
                    <div key={conn._id} className={`flex items-center gap-3 px-4 py-3 rounded-2xl border transition-all duration-150 ${isInvited ? 'bg-forest-800/5 border-forest-800/20' : 'bg-white border-sand-200'
                      }`}>
                      {/* Avatar */}
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-rust-400 to-rust-600 flex items-center justify-center text-white font-display font-bold text-sm shrink-0">
                        {conn.fullName[0]}
                      </div>
                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <p className="font-body text-sm font-semibold text-forest-900 truncate">{conn.fullName}</p>
                        <p className="font-body text-xs text-forest-600/60 truncate">{conn.university}</p>
                        <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                          <span className={`font-mono text-[9px] border rounded-full px-1.5 py-0.5 ${verif.bg} ${verif.color}`}>{verif.label}</span>
                          <span className={`font-mono text-[9px] px-1.5 py-0.5 rounded-full ${badge.color}`}>{badge.label}</span>
                          <span className="font-mono text-[9px] text-sand-400">Trust {conn.trustScore}</span>
                        </div>
                      </div>
                      {/* Toggle button */}
                      <button
                        onClick={() => toggleInvite(conn)}
                        disabled={isFull}
                        className={`shrink-0 w-8 h-8 rounded-full flex items-center justify-center transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed ${isInvited
                            ? 'bg-forest-800 text-cream hover:bg-red-500'
                            : 'bg-sand-100 text-sand-500 hover:bg-forest-800 hover:text-cream border border-sand-200'
                          }`}
                        title={isInvited ? 'Remove' : isFull ? 'Group is full' : 'Invite'}
                      >
                        {isInvited ? (
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          </svg>
                        ) : (
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                          </svg>
                        )}
                      </button>
                    </div>
                  )
                })}
              </div>

              {slotsLeft <= 0 && (
                <div className="bg-amber-50 border border-amber-100 rounded-xl px-4 py-2.5 flex gap-2 items-center">
                  <svg className="w-4 h-4 text-amber-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <p className="font-body text-[11px] text-amber-700">Group is full — max {MAX_MEMBERS} members including you. Remove someone to add another.</p>
                </div>
              )}
            </div>
          )}

          {/* ── Step 3: Review & Confirm ── */}
          {step === 3 && (
            <div className="px-6 py-5 flex flex-col gap-5">
              {submitted ? (
                <div className="flex flex-col items-center text-center py-6">
                  <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center mb-4">
                    <svg className="w-8 h-8 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <h3 className="font-display font-bold text-xl text-forest-900 mb-2">Group Trip Created!</h3>
                  <p className="font-body text-sm text-forest-600/70 max-w-xs">
                    Invitations sent to {invited.length} member{invited.length !== 1 ? 's' : ''}. They'll appear in your Requests tab.
                  </p>
                </div>
              ) : (
                <>
                  {/* Trip summary */}
                  <div className="bg-sand-50 border border-sand-200 rounded-2xl overflow-hidden">
                    <div className="bg-gradient-to-r from-forest-800/5 to-transparent px-5 py-3 border-b border-sand-200">
                      <p className="font-mono text-[10px] uppercase tracking-widest text-sand-400">Trip Summary</p>
                    </div>
                    <div className="px-5 py-4 flex flex-col gap-2.5">
                      <div className="flex items-center gap-2">
                        <span className="font-display font-bold text-lg text-forest-900">{form.origin}</span>
                        <svg className="w-4 h-4 text-rust-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                        </svg>
                        <span className="font-display font-bold text-lg text-forest-900">{form.destination}</span>
                      </div>
                      <div className="flex flex-wrap gap-2 text-xs">
                        <span className="font-body text-forest-700 bg-white border border-sand-200 px-2.5 py-1 rounded-full">
                          📅 {new Date(form.startDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })} – {new Date(form.endDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </span>
                        <span className="font-body text-forest-700 bg-white border border-sand-200 px-2.5 py-1 rounded-full">
                          🎯 {PURPOSE_LABELS[form.purpose] || form.purpose}
                        </span>
                        <span className="font-body text-forest-700 bg-white border border-sand-200 px-2.5 py-1 rounded-full">
                          {MODE_OPTIONS.find(m => m.value === form.modeOfTravel)?.icon} {MODE_OPTIONS.find(m => m.value === form.modeOfTravel)?.label}
                        </span>
                        <span className="font-body text-forest-700 bg-white border border-sand-200 px-2.5 py-1 rounded-full">
                          {VISIBILITY_OPTIONS.find(option => option.value === form.visibility)?.icon} {VISIBILITY_OPTIONS.find(option => option.value === form.visibility)?.label}
                        </span>
                      </div>
                      {form.description && (
                        <p className="font-body text-xs text-forest-600/70 italic">"{form.description}"</p>
                      )}
                    </div>
                  </div>

                  {submitError && <p className="font-body text-sm text-red-500">{submitError}</p>}

                  {/* Members */}
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-widest text-sand-400 mb-3">
                      Group Members ({invited.length + 1} / {MAX_MEMBERS})
                    </p>
                    <div className="flex flex-col gap-2">
                      {/* You */}
                      <div className="flex items-center gap-3 px-4 py-2.5 bg-rust-50 border border-rust-200/60 rounded-xl">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-rust-400 to-rust-600 flex items-center justify-center text-white font-display font-bold text-sm shrink-0">
                          {currentUser?.name?.[0] || 'Y'}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-body text-sm font-semibold text-forest-900 truncate">{currentUser?.name || 'You'}</p>
                          <p className="font-body text-[11px] text-rust-600">Trip organiser · You</p>
                        </div>
                        <span className="font-mono text-[9px] text-rust-600 bg-rust-100 px-2 py-0.5 rounded-full">You</span>
                      </div>
                      {/* Invited members */}
                      {invited.length === 0 ? (
                        <p className="font-body text-xs text-sand-400 text-center py-3">No members invited yet — this will be a solo trip.</p>
                      ) : invited.map(conn => {
                        const verif = VERIFICATION_CONFIG[conn.verificationLevel]
                        return (
                          <div key={conn._id} className="flex items-center gap-3 px-4 py-2.5 bg-white border border-sand-200 rounded-xl">
                            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-forest-600 to-forest-800 flex items-center justify-center text-white font-display font-bold text-sm shrink-0">
                              {conn.fullName[0]}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-body text-sm font-semibold text-forest-900 truncate">{conn.fullName}</p>
                              <p className="font-body text-[11px] text-forest-600/60 truncate">{conn.university}</p>
                            </div>
                            <span className={`font-mono text-[9px] border rounded-full px-1.5 py-0.5 ${verif.bg} ${verif.color}`}>{verif.label}</span>
                          </div>
                        )
                      })}
                    </div>
                  </div>

                  <div className="bg-blue-50 border border-blue-100 rounded-xl px-4 py-3 flex gap-2.5">
                    <svg className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <p className="font-body text-[11px] text-blue-700 leading-relaxed">
                      Each invited member gets a <span className="font-semibold">connection request</span>. They can accept or decline. The trip appears in your timeline immediately.
                    </p>
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* ── Sticky footer ── */}
        {!submitted && (
          <div className="px-6 py-4 border-t border-sand-100 bg-white flex items-center justify-between gap-3 shrink-0">
            <button
              onClick={() => step > 1 ? setStep(s => s - 1) : onClose()}
              className="font-body text-sm text-forest-600/70 hover:text-forest-800 transition-colors px-4 py-2.5 flex items-center gap-1.5"
            >
              {step > 1 && (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16l-4-4m0 0l4-4m-4 4h18" />
                </svg>
              )}
              {step > 1 ? 'Back' : 'Cancel'}
            </button>

            {step < 3 ? (
              <button
                onClick={() => {
                  if (step === 1 && !validateStep1()) return
                  setStep(s => s + 1)
                }}
                className="flex items-center gap-2 bg-forest-800 hover:bg-rust-500 text-cream font-body text-sm font-semibold px-6 py-2.5 rounded-xl transition-all duration-200 shadow-sm hover:shadow-md"
              >
                {step === 1 ? 'Next: Invite Members' : 'Review Trip'}
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                </svg>
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                disabled={loading}
                className="flex items-center gap-2 bg-forest-800 hover:bg-rust-500 text-cream font-body text-sm font-semibold px-6 py-2.5 rounded-xl transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed shadow-sm hover:shadow-md"
              >
                {loading ? (
                  <>
                    <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Creating...
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    Create Group Trip
                  </>
                )}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Single Trip Card ─────────────────────────────────────────────────────────
function TripCard({ trip, isLast, onWriteReview, onToggleAlerts, onCheckIn, onTriggerUrgentAlert, onDeleteTrip }) {
  const [expanded, setExpanded] = useState(trip.status === 'completed' || trip.status === 'ongoing' || trip.status === 'upcoming')
  const [alertEnabled, setAlertEnabled] = useState(trip.alertEnabled ?? trip.alertsEnabled ?? true)
  const [checkedIn, setCheckedIn] = useState(Boolean(trip.checkedIn))
  const [urgentLoading, setUrgentLoading] = useState(false)
  const [deleteLoading, setDeleteLoading] = useState(false)
  // Track which companions have been reviewed (seed from mock data)
  const [reviewedIds, setReviewedIds] = useState(
    () => new Set(trip.reviewedCompanionIds || (trip.reviewGiven ? trip.companions.map(c => c._id) : []))
  )

  const markReviewed = (companionId) => setReviewedIds(prev => new Set([...prev, companionId]))

  const status = STATUS_CONFIG[trip.status]
  const duration = daysBetween(trip.startDate, trip.endDate)

  return (
    <div className="flex gap-4 sm:gap-6">
      {/* Timeline connector dot */}
      <div className="flex flex-col items-center shrink-0 w-4">
        <div className={`w-4 h-4 rounded-full border-2 border-white shadow-md shrink-0 mt-5 z-10 ${trip.status === 'ongoing' ? 'bg-emerald-500 ring-4 ring-emerald-100' :
            trip.status === 'upcoming' ? 'bg-blue-500 ring-4 ring-blue-100' :
              'bg-sand-300'
          }`} />
        {!isLast && <div className="w-px flex-1 bg-sand-200 mt-1 min-h-[2rem]" />}
      </div>

      {/* Card */}
      <div className={`flex-1 mb-8 bg-white border rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-300 ${trip.status === 'ongoing' ? 'border-emerald-200' :
          trip.status === 'upcoming' ? 'border-blue-200' :
            'border-sand-200'
        }`}>

        {/* Header */}
        <div className={`px-5 py-4 flex items-start justify-between gap-4 ${trip.status === 'ongoing' ? 'bg-gradient-to-r from-emerald-50 to-white' :
            trip.status === 'upcoming' ? 'bg-gradient-to-r from-blue-50 to-white' :
              'bg-sand-50/50'
          }`}>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-2">
              <span className="font-display font-bold text-xl text-forest-900">{trip.origin}</span>
              <svg className="w-4 h-4 text-rust-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
              </svg>
              <span className="font-display font-bold text-xl text-forest-900">{trip.destination}</span>
              {trip.checkpoints.length > 0 && (
                <span className="font-body text-xs text-sand-500 italic">via {trip.checkpoints.join(' → ')}</span>
              )}
            </div>

            <div className="flex flex-wrap gap-2 items-center">
              <span className={`inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold border rounded-full px-2.5 py-1 ${status.color}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${status.dot}`} />
                {status.label}
              </span>
              <span className="font-body text-xs text-forest-700 bg-white border border-sand-200 px-2.5 py-1 rounded-full">
                {MODE_ICONS[trip.modeOfTravel]} {trip.modeOfTravel.charAt(0).toUpperCase() + trip.modeOfTravel.slice(1)}
              </span>
              <span className="font-body text-xs text-forest-700 bg-white border border-sand-200 px-2.5 py-1 rounded-full">
                🎯 {PURPOSE_LABELS[trip.purpose]}
              </span>
              <span className="font-body text-xs text-forest-700 bg-white border border-sand-200 px-2.5 py-1 rounded-full">
                {VISIBILITY_OPTIONS.find(option => option.value === trip.visibility)?.icon} {VISIBILITY_OPTIONS.find(option => option.value === trip.visibility)?.label}
              </span>
              <span className="font-mono text-xs text-sand-500">
                {formatDate(trip.startDate)} – {formatDate(trip.endDate)} · {duration}d
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 mt-1">
            <button
              type="button"
              disabled={deleteLoading}
              onClick={async () => {
                const confirmed = window.confirm(`Delete your trip from ${trip.origin} to ${trip.destination}?`)
                if (!confirmed) return

                setDeleteLoading(true)
                try {
                  await onDeleteTrip?.(trip._id)
                } finally {
                  setDeleteLoading(false)
                }
              }}
              className="rounded-full border border-red-200 bg-white px-3 py-1.5 font-body text-xs font-semibold text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {deleteLoading ? 'Deleting...' : 'Delete Trip'}
            </button>

            <button
              onClick={() => setExpanded(e => !e)}
              className="w-8 h-8 rounded-full bg-white border border-sand-200 flex items-center justify-center text-forest-700 hover:bg-sand-50 transition-colors"
            >
              <svg className={`w-4 h-4 transition-transform duration-300 ${expanded ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
          </div>
        </div>

        {/* Expanded body */}
        {expanded && (
          <div className="px-5 py-5 border-t border-sand-100">
            <div className="grid sm:grid-cols-2 gap-6">

              {/* Left col */}
              <div className="flex flex-col gap-5">
                {trip.description && (
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-wide text-sand-500 mb-1.5">Trip Notes</p>
                    <p className="font-body text-sm text-forest-700/80 leading-relaxed">{trip.description}</p>
                  </div>
                )}

                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wide text-sand-500 mb-3">Trip Timeline</p>
                  <TripTimeline events={trip.timeline} />
                </div>

                {/* ── Alert Toggle ── */}
                <div className="flex flex-col gap-3">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-wide text-sand-500 mb-2">Safety Alerts</p>
                    <AlertToggle
                      enabled={alertEnabled}
                      onToggle={async (nextValue) => {
                        const ok = await onToggleAlerts?.(trip._id, nextValue)
                        if (ok) setAlertEnabled(nextValue)
                        return ok
                      }}
                      tripStatus={trip.status}
                    />
                  </div>

                  {trip.status !== 'completed' && trip.status !== 'cancelled' && (
                    <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-body text-xs font-semibold text-red-800">Emergency SOS</p>
                          <p className="font-body text-[11px] text-red-700/80 mt-1">
                            Sends an urgent danger email directly to your emergency contact.
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={urgentLoading}
                          onClick={async () => {
                            setUrgentLoading(true)
                            try {
                              const ok = await onTriggerUrgentAlert?.(trip._id)
                              if (!ok) return
                            } finally {
                              setUrgentLoading(false)
                            }
                          }}
                          className="shrink-0 rounded-full bg-red-600 px-4 py-2 font-body text-xs font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {urgentLoading ? 'Sending...' : 'I am in danger'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Right col */}
              <div className="flex flex-col gap-5">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wide text-sand-500 mb-3">
                    Travel Companions ({trip.companions.length})
                  </p>
                  {trip.companions.length > 0 ? (
                    <div className="flex flex-col gap-2">
                      {trip.companions.map(c => <CompanionChip key={c._id} companion={c} />)}
                    </div>
                  ) : (
                    <div className="bg-sand-50 border border-sand-200 rounded-xl px-4 py-3 text-center">
                      <p className="font-body text-sm text-sand-500">Solo trip — no companion matched</p>
                    </div>
                  )}
                </div>

                {/* ── Reviews (completed) ── */}
                {trip.status === 'completed' && (
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-wide text-sand-500 mb-3">Reviews</p>

                    {trip.companions.length === 0 ? (
                      <p className="font-body text-xs text-sand-400">Solo trip — no companion to review.</p>
                    ) : (
                      <div className="flex flex-col gap-3">

                        {/* Received review (shown if available) */}
                        {trip.reviews?.received && (
                          <ReviewCard review={trip.reviews.received} type="received" />
                        )}
                        {trip.reviews?.given && (
                          <ReviewCard review={trip.reviews.given} type="given" />
                        )}

                        {/* Per-companion review buttons */}
                        {trip.companions.map(companion => {
                          const hasReviewed = reviewedIds.has(companion._id)

                          if (hasReviewed) {
                            return (
                              <div key={companion._id} className="bg-emerald-50 border border-emerald-200 rounded-2xl px-4 py-3 flex items-center gap-3">
                                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-rust-400 to-rust-600 flex items-center justify-center text-white font-display font-bold text-sm shrink-0">
                                  {companion.fullName[0]}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="font-body text-xs font-semibold text-emerald-800 truncate">{companion.fullName}</p>
                                  <p className="font-body text-[11px] text-emerald-600/80">Review submitted — waiting for theirs to unlock</p>
                                </div>
                                <div className="w-7 h-7 rounded-full bg-emerald-500 flex items-center justify-center shrink-0">
                                  <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                  </svg>
                                </div>
                              </div>
                            )
                          }

                          return (
                            <div key={companion._id} className="bg-sand-50 border border-dashed border-sand-300 rounded-2xl px-4 py-4">
                              <div className="flex items-center gap-3 mb-3">
                                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-rust-400 to-rust-600 flex items-center justify-center text-white font-display font-bold text-sm shrink-0">
                                  {companion.fullName[0]}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="font-body text-sm font-semibold text-forest-900 truncate">{companion.fullName}</p>
                                  <p className="font-body text-[11px] text-sand-500 truncate">{companion.university}</p>
                                </div>
                                <div className="flex gap-0.5 shrink-0">
                                  {[1, 2, 3, 4, 5].map(i => (
                                    <svg key={i} className="w-4 h-4 text-sand-300" fill="currentColor" viewBox="0 0 20 20">
                                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                                    </svg>
                                  ))}
                                </div>
                              </div>
                              <p className="font-body text-[11px] text-sand-500 mb-3 leading-relaxed">
                                Rate your trip with <span className="font-semibold text-forest-700">{companion.fullName.split(' ')[0]}</span>. Your review stays hidden until they submit theirs too.
                              </p>
                              <button
                                onClick={() => onWriteReview(trip, companion, markReviewed)}
                                className="w-full font-body text-xs font-semibold bg-forest-800 text-cream py-2.5 rounded-xl hover:bg-rust-500 transition-all duration-200 flex items-center justify-center gap-2"
                              >
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                </svg>
                                Write a Review for {companion.fullName.split(' ')[0]}
                              </button>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* Upcoming: countdown */}
                {trip.status === 'upcoming' && (
                  <div className="bg-blue-50 border border-blue-100 rounded-xl px-4 py-3">
                    <p className="font-body text-sm font-semibold text-blue-800 mb-1">
                      🗓 Starts in {daysBetween(new Date().toISOString(), trip.startDate)} days
                    </p>
                    <p className="font-body text-xs text-blue-600/80">
                      Confirm plans with your companion before departure.
                    </p>
                  </div>
                )}

                {/* Ongoing: check-in */}
                {trip.status === 'ongoing' && (
                  <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3">
                    <p className="font-body text-sm font-semibold text-emerald-800 mb-1">🟢 Trip in progress</p>
                    <p className="font-body text-xs text-emerald-700/80 mb-3">
                      {checkedIn ? 'You are checked in for this trip.' : 'Your emergency contact has been notified. Stay safe!'}
                    </p>
                    <button
                      disabled={!trip.alertId || checkedIn}
                      onClick={async () => {
                        if (!trip.alertId || checkedIn) return
                        const ok = await onCheckIn?.(trip.alertId)
                        if (ok) setCheckedIn(true)
                      }}
                      className="font-body text-xs font-semibold bg-emerald-600 text-white px-4 py-2 rounded-full hover:bg-emerald-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {checkedIn ? 'Checked In' : 'Check In Now'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function TripsSection({ onNavigate }) {
  const { user } = useAuth()
  const [filter, setFilter] = useState('all')
  const [reviewTarget, setReviewTarget] = useState(null)
  const [groupTripOpen, setGroupTripOpen] = useState(false)
  const [trips, setTrips] = useState([])
  const [connections, setConnections] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const loadData = async () => {
      setLoading(true)
      setError('')
      try {
        const [tripsRes, connectionsRes, pendingReviewsRes, alertsRes] = await Promise.all([
          tripAPI.getAll(),
          connectionAPI.getAll(),
          reviewAPI.getPending(),
          safetyAPI.getAlerts(),
        ])

        const rawTrips = tripsRes?.data || []
        const acceptedConnections = connectionsRes?.data || []
        const pendingReviews = pendingReviewsRes?.data || []
        const alerts = alertsRes?.data || []

        const pendingMap = new Map()
        pendingReviews.forEach((item) => {
          const key = item.trip?._id
          if (!key) return
          const arr = pendingMap.get(key) || []
          arr.push(String(item.otherUserId))
          pendingMap.set(key, arr)
        })

        const normalizedConnections = acceptedConnections.map((conn) => {
          const isSender = conn.senderId?._id === user?._id
          const person = isSender ? conn.receiverId : conn.senderId
          const trustBadge = person?.verificationLevel === 'fullyVerified'
            ? 'verifiedCompanion'
            : person?.verificationLevel === 'idVerified'
              ? 'trustedTraveller'
              : 'buildingTrust'
          return {
            _id: person?._id,
            fullName: person?.name || 'Unknown User',
            university: person?.university || 'Unknown University',
            verificationLevel: person?.verificationLevel || 'unverified',
            trustBadge,
            trustScore: conn.compatibilityScore || 0,
            origin: conn.tripId?.origin || '',
            destination: conn.tripId?.destination || '',
            startDate: conn.tripId?.startDate,
            endDate: conn.tripId?.endDate,
            purpose: conn.tripId?.purpose || '',
            connectionId: conn._id,
            tripId: conn.tripId?._id,
          }
        })
        setConnections(normalizedConnections)

        const now = new Date()
        const normalizedTrips = rawTrips.map((trip) => {
          const start = new Date(trip.startDate)
          const end = new Date(trip.endDate)
          let status = 'upcoming'
          if (trip.status === 'cancelled') status = 'cancelled'
          else if (trip.status === 'completed' || end < now) status = 'completed'
          else if (start <= now && end >= now) status = 'ongoing'
          else status = 'upcoming'

          const companions = normalizedConnections.filter((c) => c.tripId === trip._id)
          const alert = alerts.find((item) => item.tripId?._id === trip._id)
          return {
            ...trip,
            purpose: trip.purpose,
            modeOfTravel: trip.modeOfTravel || 'mixed',
            visibility: trip.visibility || 'public',
            alertEnabled: trip.alertsEnabled ?? true,
            alertId: alert?._id || null,
            checkedIn: Boolean(alert?.isCheckedIn),
            checkpoints: trip.checkpoints || [],
            description: trip.description || '',
            companions,
            timeline: [
              { event: 'Trip Posted', date: trip.createdAt || trip.startDate, done: true },
              { event: 'Trip Starts', date: trip.startDate, done: now >= start },
              { event: 'Trip Ends', date: trip.endDate, done: now >= end },
            ],
            status,
            reviewedCompanionIds: pendingMap.has(trip._id)
              ? companions.map((c) => c._id).filter((id) => !pendingMap.get(trip._id).includes(String(id)))
              : [],
          }
        })

        setTrips(normalizedTrips)
      } catch (err) {
        setError(err.message || 'Could not load trips')
      } finally {
        setLoading(false)
      }
    }

    if (user?._id) loadData()
    const unsubscribe = onDataChanged(() => {
      if (user?._id) loadData()
    })

    return unsubscribe
  }, [user?._id])

  const counts = {
    all: trips.length,
    ongoing: trips.filter(t => t.status === 'ongoing').length,
    upcoming: trips.filter(t => t.status === 'upcoming').length,
    completed: trips.filter(t => t.status === 'completed').length,
  }

  const sorted = trips
    .filter(t => filter === 'all' || t.status === filter)
    .sort((a, b) => {
      const order = { ongoing: 0, upcoming: 1, completed: 2, cancelled: 3 }
      return order[a.status] - order[b.status]
    })

  const handleWriteReview = (trip, companion, markReviewed) => {
    setReviewTarget({ trip, companion, markReviewed })
  }

  const handleReviewSubmit = async ({ tripId, companionId, ratings, overall, text }) => {
    try {
      await reviewAPI.submit({
        tripId,
        revieweeId: companionId,
        reliability: ratings.reliability,
        communication: ratings.communication,
        safety: ratings.safety,
        friendliness: ratings.friendliness,
        overallRating: overall,
        text,
      })
      reviewTarget?.markReviewed(companionId)
      emitDataChanged({ scope: 'reviews' })
      return true
    } catch (err) {
      setError(err.message || 'Could not submit review')
      return false
    }
  }

  const handleGroupTripSubmit = async ({ destination, origin, startDate, endDate, purpose, visibility, modeOfTravel, description, invited }) => {
    try {
      const tripRes = await tripAPI.create({
        origin,
        destination,
        startDate,
        endDate,
        purpose: normalizePurpose(purpose),
        visibility: visibility || 'public',
        modeOfTravel: modeOfTravel || 'mixed',
        description: description || '',
        groupSize: invited.length + 1,
      })
      const createdTrip = tripRes?.data
      if (!createdTrip?._id) return

      await Promise.all(invited.map((member) => connectionAPI.send({
        receiverId: member._id,
        tripId: createdTrip._id,
        compatibilityScore: member.compatibilityScore || 70,
      })))

      setTrips((prev) => [{
        ...createdTrip,
        modeOfTravel: createdTrip.modeOfTravel || modeOfTravel || 'mixed',
        visibility: createdTrip.visibility || visibility || 'public',
        alertEnabled: createdTrip.alertsEnabled ?? true,
        checkpoints: [],
        description: createdTrip.description || description || '',
        companions: [],
        timeline: [
          { event: 'Trip Posted', date: createdTrip.createdAt || createdTrip.startDate, done: true },
          { event: 'Trip Starts', date: createdTrip.startDate, done: false },
          { event: 'Trip Ends', date: createdTrip.endDate, done: false },
        ],
        status: 'upcoming',
      }, ...prev])
      emitDataChanged({ scope: 'trips' })
      return { success: true }
    } catch (err) {
      setError(err.message || 'Could not create group trip')
      return { success: false, message: err.message || 'Could not create group trip' }
    }
  }

 

  const handleToggleAlerts = async (tripId, nextValue) => {
    try {
      await tripAPI.update(tripId, { alertsEnabled: nextValue })
      const alertsRes = await safetyAPI.getAlerts()
      const alerts = alertsRes?.data || []
      const tripAlert = alerts.find((alert) => alert.tripId?._id === tripId)
      setTrips((prev) => prev.map((trip) => trip._id === tripId
        ? {
          ...trip,
          alertEnabled: nextValue,
          alertsEnabled: nextValue,
          alertId: tripAlert?._id || null,
          checkedIn: Boolean(tripAlert?.isCheckedIn),
        }
        : trip))
      return true
    } catch (err) {
      setError(err.message || 'Could not update safety alerts')
      return false
    }
  }

  const handleCheckIn = async (alertId) => {
    try {
      await safetyAPI.checkIn(alertId)
      setTrips((prev) => prev.map((trip) => trip.alertId === alertId
        ? { ...trip, checkedIn: true }
        : trip))
      return true
    } catch (err) {
      setError(err.message || 'Could not complete check-in')
      return false
    }
  }

  const handleTriggerUrgentAlert = async (tripId) => {
    try {
      const response = await safetyAPI.triggerUrgentAlert({
        tripId,
        message: 'This is an urgent emergency alert from NomadNest. I may be in danger and need help immediately.',
      })
      setError(response?.message || 'Urgent emergency email sent to your emergency contact')
      return true
    } catch (err) {
      setError(err.message || 'Could not send urgent emergency email')
      return false
    }
  }

  const handleDeleteTrip = async (tripId) => {
    try {
      await tripAPI.delete(tripId)
      setTrips((prev) => prev.filter((trip) => trip._id !== tripId))
      emitDataChanged({ scope: 'trips' })
      return true
    } catch (err) {
      setError(err.message || 'Could not delete trip')
      return false
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-2.5">
          <p className="font-body text-sm text-red-600">{error}</p>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Total Trips', value: counts.all, icon: '✈️', color: 'text-forest-900' },
          { label: 'Ongoing', value: counts.ongoing, icon: '🟢', color: 'text-emerald-600' },
          { label: 'Upcoming', value: counts.upcoming, icon: '📅', color: 'text-blue-600' },
          { label: 'Completed', value: counts.completed, icon: '✅', color: 'text-sand-600' },
        ].map(s => (
          <div key={s.label} className="bg-white border border-sand-200 rounded-2xl px-4 py-3 flex items-center gap-3">
            <span className="text-2xl">{s.icon}</span>
            <div>
              <p className={`font-display font-black text-2xl leading-none ${s.color}`}>{s.value}</p>
              <p className="font-mono text-[10px] text-sand-500 mt-0.5">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Filters + Plan button */}
      <div className="flex items-center gap-2 flex-wrap">
        {[
          { value: 'all', label: 'All Trips', count: counts.all },
          { value: 'ongoing', label: 'Ongoing', count: counts.ongoing },
          { value: 'upcoming', label: 'Upcoming', count: counts.upcoming },
          { value: 'completed', label: 'Completed', count: counts.completed },
        ].map(f => (
          <button key={f.value} onClick={() => setFilter(f.value)}
            className={`flex items-center gap-2 font-body text-sm px-4 py-2 rounded-full border transition-all duration-200 ${filter === f.value
                ? 'bg-forest-800 border-forest-800 text-cream'
                : 'bg-white border-sand-200 text-forest-700 hover:border-forest-700/30'
              }`}>
            {f.label}
            <span className={`font-mono text-[10px] w-4 h-4 rounded-full flex items-center justify-center ${filter === f.value ? 'bg-white/20 text-cream' : 'bg-sand-100 text-sand-600'
              }`}>{f.count}</span>
          </button>
        ))}

        <button
          onClick={() => setGroupTripOpen(true)}
          className="ml-auto flex items-center gap-2 bg-rust-500 hover:bg-rust-400 text-white font-body text-sm font-semibold px-5 py-2 rounded-full transition-all shadow-sm hover:shadow-md">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Plan New Trip
        </button>
      </div>

      {/* Timeline */}
      {loading ? (
        <div className="bg-white border border-sand-200 rounded-2xl px-5 py-8 text-center">
          <p className="font-body text-sm text-sand-500">Loading your trips...</p>
        </div>
      ) : sorted.length > 0 ? (
        <div className="relative pl-2">
          <div className="absolute left-[15px] top-6 bottom-10 w-px bg-sand-200" />
          {sorted.map((trip, i) => (
            <TripCard
              key={trip._id}
              trip={trip}
              isLast={i === sorted.length - 1}
              onWriteReview={handleWriteReview}
              onToggleAlerts={handleToggleAlerts}
              onCheckIn={handleCheckIn}
              onTriggerUrgentAlert={handleTriggerUrgentAlert}
              onDeleteTrip={handleDeleteTrip}
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <span className="text-5xl mb-4">🗺️</span>
          <p className="font-display font-bold text-lg text-forest-800 mb-2">No trips found</p>
          <p className="font-body text-sm text-sand-500 mb-5">
            {filter === 'all' ? "You haven't planned any trips yet." : `No ${filter} trips.`}
          </p>
          <button
            onClick={() => onNavigate?.('preferences')}
            className="font-body text-sm font-semibold bg-forest-800 text-cream px-6 py-3 rounded-full hover:bg-rust-500 transition-all">
            Plan Your First Trip
          </button>
        </div>
      )}

      {/* Review Modal */}
      {reviewTarget && (
        <ReviewModal
          trip={reviewTarget.trip}
          companion={reviewTarget.companion}
          onClose={() => setReviewTarget(null)}
          onSubmit={handleReviewSubmit}
        />
      )}


      {/* Group Trip Modal */}
      {groupTripOpen && (
        <GroupTripModal
          onClose={() => setGroupTripOpen(false)}
          onSubmit={handleGroupTripSubmit}
          connections={connections}
          currentUser={user}
        />
      )}
    </div>
  )
}
