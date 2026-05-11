import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { tripAPI, userAPI } from '../../services/api'
import { normalizeAuthUser } from '../../utils/authUser'
import { emitDataChanged } from '../../utils/dataSync'

// ─── Data ─────────────────────────────────────────────────────────────────────

const TRAVEL_MODES = [
  { value: 'flight', label: 'Flight', icon: '✈️' },
  { value: 'train', label: 'Train', icon: '🚂' },
  { value: 'bus', label: 'Bus', icon: '🚌' },
  { value: 'car', label: 'Car / Cab', icon: '🚗' },
  { value: 'bike', label: 'Bike', icon: '🏍️' },
  { value: 'mixed', label: 'Mixed Mode', icon: '🗺️' },
]

const TRAVEL_PURPOSES = [
  { value: 'internship', label: 'Internship', icon: '💼' },
  { value: 'fieldVisit', label: 'Field Visit', icon: '🔬' },
  { value: 'fellowship', label: 'Fellowship', icon: '🎓' },
  { value: 'volunteer', label: 'Volunteer', icon: '🤝' },
  { value: 'homeVisit', label: 'Home Visit', icon: '🏠' },
  { value: 'summerBreak', label: 'Summer Break', icon: '☀️' },
  { value: 'winterBreak', label: 'Winter Break', icon: '❄️' },
  { value: 'studyExchange', label: 'Study Exchange', icon: '✈️' },
  { value: 'gapYear', label: 'Gap Year', icon: '🌍' },
  { value: 'casualTrip', label: 'Casual Trip', icon: '🎒' },
]

const BUDGET_OPTIONS = [
  { value: 'low', label: 'Budget', desc: 'Under ₹500/day', icon: '💰' },
  { value: 'medium', label: 'Mid-range', desc: '₹500–₹1500/day', icon: '💳' },
  { value: 'high', label: 'Comfort', desc: 'Above ₹1500/day', icon: '✨' },
]

const TRAVEL_STYLES = [
  { value: 'planned', label: 'Planned', desc: 'Itinerary, bookings in advance', icon: '📋' },
  { value: 'spontaneous', label: 'Spontaneous', desc: 'Go with the flow, decide on the spot', icon: '🎲' },
]

const ACCOMMODATION_OPTIONS = [
  { value: 'hostel', label: 'Hostel', icon: '🛏️' },
  { value: 'hotel', label: 'Hotel', icon: '🏨' },
  { value: 'airbnb', label: 'Airbnb', icon: '🏡' },
  { value: 'dormitory', label: 'Dormitory', icon: '🏫' },
  { value: 'couchsurfing', label: 'Couchsurfing', icon: '🛋️' },
]

const PERSONALITY_OPTIONS = [
  { value: 'introvert', label: 'Introvert', desc: 'Recharge alone, prefer quiet time', icon: '🌙' },
  { value: 'ambivert', label: 'Ambivert', desc: 'Balance of both — matches with everyone', icon: '⚡' },
  { value: 'extrovert', label: 'Extrovert', desc: 'Energised by social situations', icon: '☀️' },
]

const INTERESTS = [
  { value: 'food', label: 'Food', icon: '🍜' },
  { value: 'adventure', label: 'Adventure', icon: '🧗' },
  { value: 'culture', label: 'Culture', icon: '🏛️' },
  { value: 'nature', label: 'Nature', icon: '🌿' },
  { value: 'nightlife', label: 'Nightlife', icon: '🎉' },
  { value: 'history', label: 'History', icon: '📜' },
  { value: 'photography', label: 'Photography', icon: '📸' },
  { value: 'sports', label: 'Sports', icon: '⚽' },
  { value: 'shopping', label: 'Shopping', icon: '🛍️' },
  { value: 'music', label: 'Music', icon: '🎵' },
]

const HOBBIES = [
  { value: 'reading', label: 'Reading', icon: '📚' },
  { value: 'gaming', label: 'Gaming', icon: '🎮' },
  { value: 'cooking', label: 'Cooking', icon: '👨‍🍳' },
  { value: 'art', label: 'Art & Craft', icon: '🎨' },
  { value: 'yoga', label: 'Yoga', icon: '🧘' },
  { value: 'trekking', label: 'Trekking', icon: '🥾' },
  { value: 'cycling', label: 'Cycling', icon: '🚴' },
  { value: 'writing', label: 'Writing', icon: '✍️' },
  { value: 'dancing', label: 'Dancing', icon: '💃' },
  { value: 'volunteering', label: 'Volunteering', icon: '🌱' },
]

const LANGUAGES = [
  'English', 'Hindi', 'Marathi', 'Tamil', 'Telugu', 'Kannada',
  'Malayalam', 'Bengali', 'Gujarati', 'Punjabi', 'Urdu', 'Odia',
  'French', 'German', 'Spanish', 'Japanese',
]

const GENDER_PREFS = [
  { value: 'any', label: 'No Preference', desc: 'Show all verified students', icon: '🌐' },
  { value: 'sameGender', label: 'Same Gender', desc: 'Only same-gender companions', icon: '🔒' },
]

// ─── Small reusable components ────────────────────────────────────────────────

function SectionHeader({ number, title, subtitle, score }) {
  return (
    <div className="flex items-start gap-4 mb-5">
      <div className="w-9 h-9 rounded-xl bg-forest-800 flex items-center justify-center shrink-0">
        <span className="font-mono text-xs font-bold text-cream">{number}</span>
      </div>
      <div>
        <div className="flex items-center gap-3 flex-wrap">
          <h2 className="font-display font-bold text-xl text-forest-900">{title}</h2>
          {score && (
            <span className="font-mono text-[10px] bg-rust-500/10 text-rust-600 border border-rust-200 px-2 py-0.5 rounded-full">
              {score} pts
            </span>
          )}
        </div>
        {subtitle && <p className="font-body text-sm text-forest-600/70 mt-0.5">{subtitle}</p>}
      </div>
    </div>
  )
}

function ChipGrid({ options, selected, onToggle, multi = true, cols = 'grid-cols-2 sm:grid-cols-3' }) {
  return (
    <div className={`grid ${cols} gap-2.5`}>
      {options.map(opt => {
        const isSelected = multi ? selected.includes(opt.value) : selected === opt.value
        return (
          <button key={opt.value} type="button" onClick={() => onToggle(opt.value)}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl border text-left transition-all duration-200 ${isSelected
                ? 'bg-forest-800 border-forest-800 text-cream shadow-md'
                : 'bg-white border-sand-200 text-forest-800 hover:border-forest-700/40 hover:bg-sand-50'
              }`}>
            <span className="text-xl shrink-0">{opt.icon}</span>
            <div className="min-w-0 flex-1">
              <p className={`font-body text-sm font-medium leading-tight ${isSelected ? 'text-cream' : 'text-forest-900'}`}>{opt.label}</p>
              {opt.desc && <p className={`font-body text-xs mt-0.5 ${isSelected ? 'text-cream/60' : 'text-forest-600/60'}`}>{opt.desc}</p>}
            </div>
            {isSelected && (
              <svg className="w-4 h-4 shrink-0 text-rust-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
            )}
          </button>
        )
      })}
    </div>
  )
}

function InputField({ label, id, type = 'text', placeholder, value, onChange, icon, required, hint }) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={id} className="font-body text-sm font-medium text-forest-800">
          {label}{required && <span className="text-rust-500 ml-0.5">*</span>}
        </label>
      )}
      <div className="relative">
        {icon && <div className="absolute left-4 top-1/2 -translate-y-1/2 text-sand-400 pointer-events-none">{icon}</div>}
        <input id={id} type={type} placeholder={placeholder} value={value} onChange={onChange}
          className={`w-full font-body text-sm text-forest-900 bg-white border border-sand-200 rounded-xl py-3 placeholder:text-sand-400 outline-none focus:border-forest-700 focus:ring-2 focus:ring-forest-700/10 transition-all ${icon ? 'pl-11 pr-4' : 'px-4'}`}
        />
      </div>
      {hint && <p className="font-body text-xs text-forest-600/60">{hint}</p>}
    </div>
  )
}

function ErrorMsg({ error }) {
  if (!error) return null
  return (
    <p data-error="true" className="font-body text-xs text-red-500 mt-2 flex items-center gap-1">
      <svg className="w-3 h-3 shrink-0" fill="currentColor" viewBox="0 0 20 20">
        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
      </svg>
      {error}
    </p>
  )
}

function LanguageSelector({ selected, onToggle }) {
  const [search, setSearch] = useState('')
  const filtered = LANGUAGES.filter(l => l.toLowerCase().includes(search.toLowerCase()))
  return (
    <div>
      <div className="relative mb-3">
        <svg className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-sand-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
        <input type="text" placeholder="Search languages..." value={search} onChange={e => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 bg-white border border-sand-200 rounded-xl font-body text-sm placeholder:text-sand-400 outline-none focus:border-forest-700 focus:ring-2 focus:ring-forest-700/10 transition-all" />
      </div>
      <div className="flex flex-wrap gap-2">
        {filtered.map(lang => {
          const isSelected = selected.includes(lang)
          return (
            <button key={lang} type="button" onClick={() => onToggle(lang)}
              className={`font-body text-sm px-3.5 py-1.5 rounded-full border transition-all duration-200 ${isSelected ? 'bg-forest-800 border-forest-800 text-cream' : 'bg-white border-sand-200 text-forest-700 hover:border-forest-700/40'
                }`}>
              {lang}
            </button>
          )
        })}
      </div>
      {selected.length > 0 && <p className="font-mono text-xs text-forest-600/60 mt-3">Selected: {selected.join(', ')}</p>}
    </div>
  )
}

// ─── Score preview sidebar ────────────────────────────────────────────────────
function ScorePreview({ prefs }) {
  const criteria = [
    { label: 'Travel Purpose', max: 20, filled: !!prefs.purpose },
    { label: 'Budget', max: 20, filled: !!prefs.budgetRange },
    { label: 'Travel Style', max: 15, filled: !!prefs.travelStyle },
    { label: 'Interests', max: 15, filled: prefs.interests.length > 0 },
    { label: 'Personality', max: 10, filled: !!prefs.personality },
    { label: 'Accommodation', max: 10, filled: !!prefs.accommodation },
    { label: 'Languages', max: 5, filled: prefs.languages.length > 0 },
    { label: 'Preference', max: 5, filled: !!prefs.genderPreference },
  ]
  const filledMax = criteria.filter(c => c.filled).reduce((acc, c) => acc + c.max, 0)
  const pct = Math.round((criteria.filter(c => c.filled).length / criteria.length) * 100)

  return (
    <div className="bg-forest-900 rounded-2xl p-5">
      <p className="font-mono text-xs tracking-widest uppercase text-rust-400 mb-1">Match Score Potential</p>
      <div className="flex items-end gap-1 mb-4">
        <span className="font-display font-black text-4xl text-cream">{filledMax}</span>
        <span className="font-mono text-sm text-cream/40 mb-1">/ 100 pts</span>
      </div>
      <div className="w-full bg-white/10 rounded-full h-1.5 mb-5">
        <div className="h-1.5 bg-gradient-to-r from-rust-500 to-rust-400 rounded-full transition-all duration-500" style={{ width: `${pct}%` }} />
      </div>
      <div className="space-y-2.5">
        {criteria.map(c => (
          <div key={c.label} className="flex items-center gap-2.5">
            <div className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 transition-all duration-300 ${c.filled ? 'bg-emerald-500' : 'bg-white/10'}`}>
              {c.filled && (
                <svg className="w-2.5 h-2.5 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              )}
            </div>
            <span className={`font-body text-xs flex-1 ${c.filled ? 'text-cream/80' : 'text-cream/30'}`}>{c.label}</span>
            <span className={`font-mono text-xs font-semibold ${c.filled ? 'text-emerald-400' : 'text-cream/20'}`}>+{c.max}</span>
          </div>
        ))}
      </div>
      <div className="mt-5 pt-4 border-t border-white/10">
        <p className="font-body text-xs text-cream/40 leading-relaxed">Fill all sections to maximise your compatibility score.</p>
      </div>
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────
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

const VISIBILITY_OPTIONS = [
  { value: 'public', label: 'Public', icon: '🌐' },
  { value: 'connectionsOnly', label: 'Connections Only', icon: '🤝' },
  { value: 'private', label: 'Private', icon: '🔒' },
]

const BUDGET_TO_API = {
  low: 'budget',
  medium: 'moderate',
  high: 'comfort',
}

const STYLE_TO_API = {
  planned: 'cultural',
  spontaneous: 'backpacking',
}

const GENDER_TO_API = {
  any: 'any',
  sameGender: 'any',
}

const ACCOMMODATION_TO_API = {
  couchSurf: 'couchsurfing',
}

export default function OnboardingPage({ embedded, onNavigate }) {
  const navigate = useNavigate()
  const { user, setUser } = useAuth()
  const [loading, setLoading] = useState(false)
  const [saved, setSaved] = useState(false)
  const [errors, setErrors] = useState({})
  const [checkpoints, setCheckpoints] = useState([''])

  const [prefs, setPrefs] = useState({
    // Trip details
    origin: '',
    destination: '',
    startDate: '',
    endDate: '',
    purpose: '',
    visibility: 'public',
    modeOfTravel: '',
    // Travel preferences
    budgetRange: '',
    dailyBudget: '',
    travelStyle: '',
    accommodation: '',
    personality: '',
    interests: [],
    hobbies: [],
    languages: [],
    genderPreference: '',
  })

  const set = (field) => (e) => {
    setPrefs(p => ({ ...p, [field]: e.target.value }))
    setErrors(er => ({ ...er, [field]: '' }))
  }

  const toggleMulti = (field, value) => {
    setPrefs(p => ({
      ...p,
      [field]: p[field].includes(value) ? p[field].filter(v => v !== value) : [...p[field], value],
    }))
    setErrors(er => ({ ...er, [field]: '' }))
  }

  const setSingle = (field, value) => {
    setPrefs(p => ({ ...p, [field]: p[field] === value ? '' : value }))
    setErrors(er => ({ ...er, [field]: '' }))
  }

  // Checkpoints helpers
  const addCheckpoint = () => setCheckpoints(c => [...c, ''])
  const removeCheckpoint = (i) => setCheckpoints(c => c.filter((_, idx) => idx !== i))
  const updateCheckpoint = (i, val) => setCheckpoints(c => c.map((v, idx) => idx === i ? val : v))

  const validate = () => {
    const e = {}
    if (!prefs.origin.trim()) e.origin = 'Enter your departure city'
    if (!prefs.destination.trim()) e.destination = 'Enter your destination'
    if (!prefs.startDate) e.startDate = 'Select trip start date'
    if (!prefs.endDate) e.endDate = 'Select trip end date'
    if (!prefs.purpose) e.purpose = 'Select trip purpose'
    if (!prefs.modeOfTravel) e.modeOfTravel = 'Select mode of travel'
    if (!prefs.budgetRange) e.budgetRange = 'Select your budget range'
    if (!prefs.travelStyle) e.travelStyle = 'Select your travel style'
    if (!prefs.accommodation) e.accommodation = 'Select accommodation preference'
    if (!prefs.personality) e.personality = 'Select your personality type'
    if (prefs.interests.length === 0) e.interests = 'Select at least one interest'
    if (prefs.languages.length === 0) e.languages = 'Select at least one language'
    if (!prefs.genderPreference) e.genderPreference = 'Select companion preference'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleReset = () => {
    setPrefs({
      origin: '', destination: '', startDate: '', endDate: '',
      purpose: '', visibility: 'public', modeOfTravel: '', budgetRange: '', dailyBudget: '',
      travelStyle: '', accommodation: '', personality: '',
      interests: [], hobbies: [], languages: [], genderPreference: '',
    })
    setCheckpoints([''])
    setErrors({})
  }

  const handleSave = async () => {
    if (!validate()) {
      document.querySelector('[data-error="true"]')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }

    setLoading(true)
    setErrors({})

    try {
      const cleanedCheckpoints = checkpoints.map((item) => item.trim()).filter(Boolean)

      await userAPI.updatePreferences({
        budget: BUDGET_TO_API[prefs.budgetRange] || 'moderate',
        travelStyle: STYLE_TO_API[prefs.travelStyle] || 'leisure',
        accommodation: ACCOMMODATION_TO_API[prefs.accommodation] || prefs.accommodation,
        personality: prefs.personality,
        interests: prefs.interests,
        languages: prefs.languages,
        genderPreference: GENDER_TO_API[prefs.genderPreference] || 'any',
      })

      await tripAPI.create({
        origin: prefs.origin.trim(),
        destination: prefs.destination.trim(),
        startDate: prefs.startDate,
        endDate: prefs.endDate,
        purpose: PURPOSE_TO_API[prefs.purpose] || 'casualTrip',
        visibility: prefs.visibility || 'public',
        modeOfTravel: prefs.modeOfTravel,
        checkpoints: cleanedCheckpoints,
        groupSize: 1,
      })

      const meRes = await userAPI.getMe()
      setUser(normalizeAuthUser(meRes.data))
      emitDataChanged({ scope: 'trips' })

      setSaved(true)
      setTimeout(() => {
        if (embedded && onNavigate) onNavigate('discover')
        else navigate('/dashboard')
      }, 1200)
    } catch (err) {
      setErrors((prev) => ({
        ...prev,
        submit: err.message || 'Could not save your trip and preferences',
      }))
    } finally {
      setLoading(false)
    }
  }

  const LocationIcon = () => (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  )

  const CalIcon = () => (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
    </svg>
  )

  return (
    <div className="bg-cream">

      {/* ── Sticky header — only shown when not embedded in dashboard ── */}
      {!embedded && (
        <div className="sticky top-0 z-40 bg-cream/95 backdrop-blur-sm border-b border-sand-200">
          <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-4">

            {/* Back to dashboard */}
            <Link
              to="/dashboard"
              className="flex items-center gap-2 group font-body text-sm font-medium text-forest-700 hover:text-forest-900 transition-colors"
            >
              <div className="w-8 h-8 rounded-full bg-sand-100 border border-sand-200 flex items-center justify-center group-hover:bg-forest-800 group-hover:border-forest-800 transition-all">
                <svg className="w-4 h-4 text-forest-700 group-hover:text-cream transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16l-4-4m0 0l4-4m-4 4h18" />
                </svg>
              </div>
              <span className="hidden sm:block">Back to Dashboard</span>
            </Link>

            {/* Title */}
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 bg-forest-800 rounded-full flex items-center justify-center">
                <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
                  <path d="M8 1L14 5V11L8 15L2 11V5L8 1Z" fill="#fdf6ec" />
                  <circle cx="8" cy="8" r="2.5" fill="#1e3a2f" />
                </svg>
              </div>
              <span className="font-display font-bold text-base text-forest-900">Travel Preferences</span>
            </div>

            {/* Save button */}
            <button
              onClick={handleSave}
              disabled={loading || saved}
              className={`flex items-center gap-2 font-body text-sm font-semibold px-5 py-2.5 rounded-full transition-all duration-300 disabled:opacity-70 ${saved ? 'bg-emerald-500 text-white' : 'bg-forest-800 text-cream hover:bg-rust-500 shadow-sm hover:shadow-md'
                }`}
            >
              {saved ? (
                <><svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>Saved!</>
              ) : loading ? (
                <><svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>Saving...</>
              ) : (
                <>Save & Find Matches <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" /></svg></>
              )}
            </button>
          </div>
        </div>
      )}

      {/* ── Main content ── */}
      <div className="max-w-6xl mx-auto px-6 py-3">
         <div className="grid lg:grid-cols-[1fr_280px] gap-10 items-start">
          <div className="flex flex-col gap-10">

            {/* Page title */}
            <div>
              <span className="font-mono text-xs tracking-widest uppercase text-rust-500 mb-2 block">Trip + Preferences</span>
              <h1 className="font-display font-black text-4xl text-forest-900 leading-tight mb-2">
                Plan your trip &<span className="italic text-rust-500"> find your match.</span>
              </h1>
              <p className="font-body text-sm text-forest-600/70 max-w-lg leading-relaxed">
                First tell us about your upcoming trip, then set your travel preferences. Together these power the compatibility algorithm to find your ideal travel companion.
              </p>
            </div>

            {/* ════════════════════════════════════════
                PART A — TRIP DETAILS
            ════════════════════════════════════════ */}
            <div className="bg-white border border-sand-200 rounded-3xl p-6 sm:p-8">
              <div className="flex items-center gap-3 mb-6 pb-5 border-b border-sand-100">
                <div className="w-10 h-10 rounded-2xl bg-rust-500/10 flex items-center justify-center">
                  <span className="text-xl">✈️</span>
                </div>
                <div>
                  <h2 className="font-display font-bold text-xl text-forest-900">Trip Details</h2>
                  <p className="font-body text-xs text-forest-600/60">Tell us about your upcoming trip</p>
                </div>
              </div>

              <div className="flex flex-col gap-5">

                {/* Origin → Destination */}
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <InputField
                      label="From (Origin)" id="origin" placeholder="e.g. Pune"
                      value={prefs.origin} onChange={set('origin')} required
                      icon={<LocationIcon />}
                    />
                    <ErrorMsg error={errors.origin} />
                  </div>
                  <div>
                    <InputField
                      label="To (Destination)" id="destination" placeholder="e.g. Mumbai"
                      value={prefs.destination} onChange={set('destination')} required
                      icon={<LocationIcon />}
                    />
                    <ErrorMsg error={errors.destination} />
                  </div>
                </div>

                {/* Travel Dates */}
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <InputField
                      label="Start Date" id="startDate" type="date"
                      value={prefs.startDate} onChange={set('startDate')} required
                      icon={<CalIcon />}
                    />
                    <ErrorMsg error={errors.startDate} />
                  </div>
                  <div>
                    <InputField
                      label="End Date" id="endDate" type="date"
                      value={prefs.endDate} onChange={set('endDate')} required
                      icon={<CalIcon />}
                    />
                    <ErrorMsg error={errors.endDate} />
                  </div>
                </div>

                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <label className="font-body text-sm font-medium text-forest-800">Trip Visibility</label>
                    <span className="font-mono text-[10px] bg-sand-100 text-sand-500 border border-sand-200 px-2 py-0.5 rounded-full">Override</span>
                  </div>
                  <ChipGrid
                    options={VISIBILITY_OPTIONS}
                    selected={prefs.visibility}
                    onToggle={v => setSingle('visibility', v)}
                    multi={false}
                    cols="grid-cols-1 sm:grid-cols-3"
                  />
                </div>

                {/* Checkpoints */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="font-body text-sm font-medium text-forest-800">
                      Checkpoints / Stopovers
                      <span className="text-sand-400 font-normal ml-1">(optional)</span>
                    </label>
                    <button
                      type="button"
                      onClick={addCheckpoint}
                      className="flex items-center gap-1 font-body text-xs text-forest-700 border border-sand-200 px-3 py-1.5 rounded-full hover:bg-sand-50 hover:border-forest-700/30 transition-all"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                      </svg>
                      Add stop
                    </button>
                  </div>
                  <div className="flex flex-col gap-2">
                    {checkpoints.map((cp, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <div className="relative flex-1">
                          <div className="absolute left-4 top-1/2 -translate-y-1/2 text-sand-400">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                            </svg>
                          </div>
                          <input
                            type="text"
                            placeholder={`Stop ${i + 1} — e.g. Nashik`}
                            value={cp}
                            onChange={e => updateCheckpoint(i, e.target.value)}
                            className="w-full pl-11 pr-4 py-3 bg-white border border-sand-200 rounded-xl font-body text-sm text-forest-900 placeholder:text-sand-400 outline-none focus:border-forest-700 focus:ring-2 focus:ring-forest-700/10 transition-all"
                          />
                        </div>
                        {checkpoints.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeCheckpoint(i)}
                            className="w-9 h-9 rounded-full bg-red-50 border border-red-100 flex items-center justify-center text-red-400 hover:bg-red-100 transition-colors shrink-0"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                  <p className="font-body text-xs text-sand-400 mt-2">Add cities you'll pass through or spend time in</p>
                </div>

                {/* Mode of Travel */}
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <label className="font-body text-sm font-medium text-forest-800">
                      Mode of Travel <span className="text-rust-500">*</span>
                    </label>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {TRAVEL_MODES.map(mode => {
                      const sel = prefs.modeOfTravel === mode.value
                      return (
                        <button
                          key={mode.value}
                          type="button"
                          onClick={() => { setSingle('modeOfTravel', mode.value); setErrors(e => ({ ...e, modeOfTravel: '' })) }}
                          className={`flex items-center gap-3 px-4 py-3 rounded-xl border transition-all duration-200 ${sel ? 'bg-forest-800 border-forest-800 text-cream shadow-md' : 'bg-white border-sand-200 hover:border-forest-700/40 hover:bg-sand-50'
                            }`}
                        >
                          <span className="text-xl">{mode.icon}</span>
                          <span className={`font-body text-sm font-medium ${sel ? 'text-cream' : 'text-forest-900'}`}>{mode.label}</span>
                          {sel && <svg className="w-4 h-4 ml-auto text-rust-400" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>}
                        </button>
                      )
                    })}
                  </div>
                  <ErrorMsg error={errors.modeOfTravel} />
                </div>

                {/* Trip Purpose */}
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <label className="font-body text-sm font-medium text-forest-800">
                      Trip Purpose <span className="text-rust-500">*</span>
                    </label>
                    <span className="font-mono text-[10px] bg-rust-500/10 text-rust-600 border border-rust-200 px-2 py-0.5 rounded-full">20 pts</span>
                  </div>
                  <ChipGrid
                    options={TRAVEL_PURPOSES}
                    selected={prefs.purpose}
                    onToggle={v => { setSingle('purpose', v); setErrors(e => ({ ...e, purpose: '' })) }}
                    multi={false}
                    cols="grid-cols-2 sm:grid-cols-3 lg:grid-cols-4"
                  />
                  <ErrorMsg error={errors.purpose} />
                </div>

              </div>
            </div>

            {/* ════════════════════════════════════════
                PART B — TRAVEL PREFERENCES
            ════════════════════════════════════════ */}
            <div className="flex flex-col gap-8">

              <div className="flex items-center gap-3">
                <div className="flex-1 h-px bg-sand-200" />
                <span className="font-mono text-xs tracking-widest uppercase text-sand-500 px-3">Travel Preferences</span>
                <div className="flex-1 h-px bg-sand-200" />
              </div>

              {/* Budget */}
              <div id="budget">
                <SectionHeader number="01" title="Budget Range" subtitle="Your general travel budget level." score="20 pts" />
                <div className="grid sm:grid-cols-3 gap-3">
                  {BUDGET_OPTIONS.map(opt => {
                    const sel = prefs.budgetRange === opt.value
                    return (
                      <button key={opt.value} type="button" onClick={() => setSingle('budgetRange', opt.value)}
                        className={`flex flex-col items-center gap-2 p-5 rounded-2xl border-2 text-center transition-all duration-200 ${sel ? 'bg-forest-800 border-forest-800 shadow-lg' : 'bg-white border-sand-200 hover:border-forest-700/40 hover:bg-sand-50'}`}>
                        <span className="text-3xl">{opt.icon}</span>
                        <p className={`font-display font-bold text-base ${sel ? 'text-cream' : 'text-forest-900'}`}>{opt.label}</p>
                        <p className={`font-mono text-xs ${sel ? 'text-cream/60' : 'text-sand-500'}`}>{opt.desc}</p>
                      </button>
                    )
                  })}
                </div>
                <div className="mt-4">
                  <label className="font-body text-xs text-forest-600/60 mb-1.5 block">Daily estimate (optional)</label>
                  <div className="relative w-44">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-sm text-sand-500">₹</span>
                    <input type="number" placeholder="e.g. 800" value={prefs.dailyBudget} onChange={set('dailyBudget')}
                      className="w-full pl-8 pr-4 py-2.5 bg-white border border-sand-200 rounded-xl font-body text-sm placeholder:text-sand-400 outline-none focus:border-forest-700 focus:ring-2 focus:ring-forest-700/10 transition-all" />
                  </div>
                </div>
                <ErrorMsg error={errors.budgetRange} />
              </div>

              {/* Travel Style */}
              <div id="style">
                <SectionHeader number="02" title="Travel Style" subtitle="How do you prefer to plan your trips?" score="15 pts" />
                <div className="grid sm:grid-cols-2 gap-3">
                  {TRAVEL_STYLES.map(opt => {
                    const sel = prefs.travelStyle === opt.value
                    return (
                      <button key={opt.value} type="button" onClick={() => setSingle('travelStyle', opt.value)}
                        className={`flex items-start gap-4 p-5 rounded-2xl border-2 text-left transition-all duration-200 ${sel ? 'bg-forest-800 border-forest-800 shadow-lg' : 'bg-white border-sand-200 hover:border-forest-700/40 hover:bg-sand-50'}`}>
                        <span className="text-3xl shrink-0 mt-0.5">{opt.icon}</span>
                        <div>
                          <p className={`font-display font-bold text-lg mb-1 ${sel ? 'text-cream' : 'text-forest-900'}`}>{opt.label}</p>
                          <p className={`font-body text-xs leading-relaxed ${sel ? 'text-cream/60' : 'text-forest-600/60'}`}>{opt.desc}</p>
                        </div>
                      </button>
                    )
                  })}
                </div>
                <ErrorMsg error={errors.travelStyle} />
              </div>

              {/* Accommodation */}
              <div id="accommodation">
                <SectionHeader number="03" title="Accommodation" subtitle="What's your preferred place to stay?" score="10 pts" />
                <ChipGrid options={ACCOMMODATION_OPTIONS} selected={prefs.accommodation} onToggle={v => setSingle('accommodation', v)} multi={false} cols="grid-cols-2 sm:grid-cols-3" />
                <ErrorMsg error={errors.accommodation} />
              </div>

              {/* Personality */}
              <div id="personality">
                <SectionHeader number="04" title="Personality Type" subtitle="How would you describe yourself socially?" score="10 pts" />
                <div className="grid sm:grid-cols-3 gap-3">
                  {PERSONALITY_OPTIONS.map(opt => {
                    const sel = prefs.personality === opt.value
                    return (
                      <button key={opt.value} type="button" onClick={() => setSingle('personality', opt.value)}
                        className={`flex flex-col items-center gap-2 p-5 rounded-2xl border-2 text-center transition-all duration-200 ${sel ? 'bg-forest-800 border-forest-800 shadow-lg' : 'bg-white border-sand-200 hover:border-forest-700/40 hover:bg-sand-50'}`}>
                        <span className="text-3xl">{opt.icon}</span>
                        <p className={`font-display font-bold text-base ${sel ? 'text-cream' : 'text-forest-900'}`}>{opt.label}</p>
                        <p className={`font-body text-xs leading-relaxed ${sel ? 'text-cream/60' : 'text-forest-600/60'}`}>{opt.desc}</p>
                      </button>
                    )
                  })}
                </div>
                <ErrorMsg error={errors.personality} />
              </div>

              {/* Interests */}
              <div id="interests">
                <SectionHeader number="05" title="Travel Interests" subtitle="What do you love doing while travelling? Each shared interest = 3 pts (max 10)" score="15 pts" />
                <ChipGrid
                  options={INTERESTS}
                  selected={prefs.interests}
                  onToggle={v => {
                    if (!prefs.interests.includes(v) && prefs.interests.length >= 10) return
                    toggleMulti('interests', v)
                  }}
                  cols="grid-cols-2 sm:grid-cols-4 lg:grid-cols-5"
                />
                <p className="font-mono text-xs text-sand-400 mt-2">{prefs.interests.length}/10 selected</p>
                <ErrorMsg error={errors.interests} />
              </div>

              {/* Hobbies */}
              <div id="hobbies">
                <SectionHeader number="06" title="Hobbies" subtitle="What do you enjoy in your free time? Helps find like-minded companions." />
                <ChipGrid options={HOBBIES} selected={prefs.hobbies} onToggle={v => toggleMulti('hobbies', v)} cols="grid-cols-2 sm:grid-cols-4 lg:grid-cols-5" />
                <p className="font-mono text-xs text-sand-400 mt-2">{prefs.hobbies.length} selected</p>
              </div>

              {/* Languages */}
              <div id="languages">
                <SectionHeader number="07" title="Languages Spoken" subtitle="At least 1 common language with a match = 5 pts." score="5 pts" />
                <LanguageSelector selected={prefs.languages} onToggle={v => toggleMulti('languages', v)} />
                <ErrorMsg error={errors.languages} />
              </div>

              {/* Gender Preference */}
              <div id="gender">
                <SectionHeader number="08" title="Companion Preference" subtitle="Applied as a hard filter before compatibility scoring." score="5 pts" />
                <div className="grid sm:grid-cols-2 gap-3">
                  {GENDER_PREFS.map(opt => {
                    const sel = prefs.genderPreference === opt.value
                    return (
                      <button key={opt.value} type="button" onClick={() => setSingle('genderPreference', opt.value)}
                        className={`flex items-start gap-4 p-5 rounded-2xl border-2 text-left transition-all duration-200 ${sel ? 'bg-forest-800 border-forest-800 shadow-lg' : 'bg-white border-sand-200 hover:border-forest-700/40 hover:bg-sand-50'}`}>
                        <span className="text-3xl shrink-0 mt-0.5">{opt.icon}</span>
                        <div>
                          <p className={`font-display font-bold text-base mb-1 ${sel ? 'text-cream' : 'text-forest-900'}`}>{opt.label}</p>
                          <p className={`font-body text-xs ${sel ? 'text-cream/60' : 'text-forest-600/60'}`}>{opt.desc}</p>
                        </div>
                      </button>
                    )
                  })}
                </div>
                <ErrorMsg error={errors.genderPreference} />
              </div>

            </div>

            {/* Bottom save bar */}
            <div className="bg-white border border-sand-200 rounded-2xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <p className="font-display font-bold text-lg text-forest-900">Ready to find your match?</p>
                <p className="font-body text-sm text-forest-600/70">Save your trip details and preferences to start discovering companions.</p>
                {errors.submit && (
                  <p className="font-body text-sm text-red-500 mt-2">{errors.submit}</p>
                )}
              </div>
              <div className="flex gap-3 shrink-0">
                <button onClick={handleReset}
                  className="flex items-center gap-2 border border-sand-200 text-forest-700 font-body text-sm font-medium px-5 py-3.5 rounded-full hover:bg-red-50 hover:border-red-200 hover:text-red-600 transition-all">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                  Reset Preferences
                </button>
                <button onClick={handleSave} disabled={loading || saved}
                  className={`flex items-center gap-2 font-body text-sm font-semibold px-8 py-3.5 rounded-full transition-all duration-300 disabled:opacity-70 ${saved ? 'bg-emerald-500 text-white' : 'bg-forest-800 text-cream hover:bg-rust-500 shadow-md hover:shadow-xl hover:-translate-y-0.5'
                    }`}>
                  {saved ? '✓ Saved! Going to Discover...' : loading ? 'Saving...' : 'Save & Discover Matches →'}
                </button>
              </div>
            </div>

          </div>

          {/* Sticky score preview */}
           <div className="hidden lg:block" style={{ position: 'fixed', top: '90px', right: '45px', width: '280px', zIndex: 20 }}>
            <ScorePreview prefs={prefs} />
          </div>
        </div>
      </div>
    </div>
  )
}
