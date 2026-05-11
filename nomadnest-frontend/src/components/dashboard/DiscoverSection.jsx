import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import MatchCard from './MatchCard'
import { BADGE_CONFIG, VERIFICATION_CONFIG, PURPOSE_LABELS } from '../../utils/dashboardMeta'
import { connectionAPI, tripAPI } from '../../services/api'
import { emitDataChanged, onDataChanged } from '../../utils/dataSync'

const SORT_OPTIONS = [
  { value: 'score', label: 'Compatibility Score' },
  { value: 'date', label: 'Trip Date' },
  { value: 'trust', label: 'Trust Score' },
]

const PURPOSE_FILTERS = [
  { value: 'all', label: 'All Trips' },
  { value: 'internship', label: 'Internship' },
  { value: 'casualTrip', label: 'Casual' },
  { value: 'homeVisit', label: 'Home Visit' },
  { value: 'fieldVisit', label: 'Field Visit' },
  { value: 'fellowship', label: 'Fellowship' },
  { value: 'studyExchange', label: 'Study Exchange' },
  { value: 'gapYear', label: 'Gap Year' },
]

const BUDGET_LABELS = { low: 'Budget · Under ₹500/day', medium: 'Mid-range · ₹500–₹1500/day', high: 'Comfort · Above ₹1500/day' }
const STYLE_LABELS = { planned: 'Planned', spontaneous: 'Spontaneous' }

const TRUST_BADGES = new Set(['newMember', 'buildingTrust', 'trustedTraveller', 'verifiedCompanion'])

const getTrustMeta = (trustScoreObj) => {
  const badge = trustScoreObj?.badge
  const score = Number(trustScoreObj?.score ?? 0)
  if (TRUST_BADGES.has(badge)) return { trustBadge: badge, trustScore: score }
  if (score >= 80) return { trustBadge: 'verifiedCompanion', trustScore: score }
  if (score >= 60) return { trustBadge: 'trustedTraveller', trustScore: score }
  if (score >= 35) return { trustBadge: 'buildingTrust', trustScore: score }
  return { trustBadge: 'newMember', trustScore: score }
}

const normalizeMatch = (item) => {
  const { user, trip, compatibilityScore, breakdown } = item
  const trustMeta = getTrustMeta(user?.trustScore)

  return {
    _id: user?._id,
    fullName: user?.name || 'Unknown User',
    university: user?.university || 'Unknown University',
    course: user?.course || 'Student',
    yearOfStudy: user?.yearOfStudy || 'N/A',
    destination: trip?.destination || '',
    startDate: trip?.startDate,
    endDate: trip?.endDate,
    purpose: trip?.purpose,
    compatibilityScore: compatibilityScore ?? 0,
    verificationLevel: user?.verificationLevel || 'unverified',
    trustScore: trustMeta.trustScore,
    trustBadge: trustMeta.trustBadge,
    bio: user?.bio || '',
    interests: user?.preferences?.interests || [],
    travelStyle: user?.preferences?.travelStyle || 'planned',
    budget: user?.preferences?.budget || 'medium',
    languages: user?.preferences?.languages || [],
    scoreBreakdown: {
      travelPurpose: breakdown?.purpose ?? 0,
      budget: breakdown?.budget ?? 0,
      travelStyle: breakdown?.travelStyle ?? 0,
      interests: breakdown?.interests ?? 0,
      personality: breakdown?.personality ?? 0,
      accommodation: breakdown?.accommodation ?? 0,
      languages: breakdown?.languages ?? 0,
      trustScore: breakdown?.trustScore ?? 0,
    },
    status: 'pending',
  }
}

// ─── Score Ring (reused from MatchCard) ──────────────────────────────────────
function ScoreRing({ score, size = 72, dark = false }) {
  const radius = size * 0.38
  const circ = 2 * Math.PI * radius
  const offset = circ - (score / 100) * circ
  const color = score >= 85 ? '#10b981' : score >= 70 ? '#3b82f6' : score >= 55 ? '#f59e0b' : '#94a3b8'
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg className="w-full h-full -rotate-90" viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={dark ? 'rgba(255,255,255,0.12)' : '#f1ece3'} strokeWidth="5" />
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none"
          stroke={color} strokeWidth="5"
          strokeDasharray={circ} strokeDashoffset={offset}
          strokeLinecap="round" className="transition-all duration-700"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={`font-mono font-black leading-none ${dark ? 'text-cream' : 'text-forest-900'}`} style={{ fontSize: size * 0.22 }}>{score}</span>
        <span className={`font-mono ${dark ? 'text-cream/50' : 'text-sand-500'}`} style={{ fontSize: size * 0.13 }}>/ 100</span>
      </div>
    </div>
  )
}

// ─── Score Breakdown Bar ──────────────────────────────────────────────────────
const SCORE_META = {
  travelPurpose: { label: 'Travel Purpose', max: 20 },
  budget: { label: 'Budget', max: 20 },
  travelStyle: { label: 'Travel Style', max: 15 },
  interests: { label: 'Interests', max: 15 },
  personality: { label: 'Personality', max: 10 },
  accommodation: { label: 'Accommodation', max: 10 },
  languages: { label: 'Languages', max: 5 },
  trustScore: { label: 'Trust Score', max: 5 },
}

function ScoreBreakdown({ breakdown }) {
  return (
    <div className="flex flex-col gap-2">
      {Object.entries(breakdown).map(([key, val]) => {
        const meta = SCORE_META[key]
        if (!meta) return null
        const pct = (val / meta.max) * 100
        const barColor = pct === 100 ? 'bg-emerald-500' : pct >= 60 ? 'bg-blue-400' : pct >= 30 ? 'bg-amber-400' : 'bg-sand-300'
        return (
          <div key={key} className="flex items-center gap-3">
            <span className="font-body text-[11px] text-forest-600/70 w-28 shrink-0">{meta.label}</span>
            <div className="flex-1 h-1.5 bg-sand-100 rounded-full overflow-hidden">
              <div className={`h-full rounded-full transition-all duration-500 ${barColor}`} style={{ width: `${pct}%` }} />
            </div>
            <span className="font-mono text-[11px] text-forest-800 w-10 text-right shrink-0">{val}/{meta.max}</span>
          </div>
        )
      })}
    </div>
  )
}

// ─── Profile Modal ────────────────────────────────────────────────────────────
function ProfileModal({ match, onClose, onConnect }) {
  const badge = BADGE_CONFIG[match.trustBadge]
  const verif = VERIFICATION_CONFIG[match.verificationLevel]
  const [status, setStatus] = useState(match.status)

  const scoreLabel =
    match.compatibilityScore >= 85 ? { text: 'Excellent Match', color: 'text-emerald-700 bg-emerald-50 border-emerald-200' } :
      match.compatibilityScore >= 70 ? { text: 'Great Match', color: 'text-blue-700 bg-blue-50 border-blue-200' } :
        match.compatibilityScore >= 55 ? { text: 'Good Match', color: 'text-amber-700 bg-amber-50 border-amber-200' } :
          { text: 'Possible Match', color: 'text-slate-600 bg-slate-50 border-slate-200' }

  const handleConnect = () => {
    setStatus('requested')
    onConnect?.(match._id)
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-forest-900/60 backdrop-blur-sm"
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-lg bg-white rounded-3xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">

        {/* ── Hero header ── */}
        <div className="relative bg-gradient-to-br from-forest-800 to-forest-900 px-6 pt-6 pb-5 shrink-0">
          {/* Close */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/70 hover:text-white transition-all"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          {/* Avatar + name + score */}
          <div className="flex items-start gap-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-rust-400 to-rust-600 flex items-center justify-center text-white font-display font-black text-2xl shrink-0 shadow-lg">
              {match.fullName[0]}
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="font-display font-bold text-xl text-cream leading-tight">{match.fullName}</h2>
              <p className="font-body text-xs text-cream/70 mt-0.5">{match.university}</p>
              <p className="font-mono text-[10px] text-cream/50 mt-0.5">{match.course} · {match.yearOfStudy} yr</p>

              {/* Badges row */}
              <div className="flex items-center gap-2 flex-wrap mt-2">
                <span className={`font-mono text-[10px] font-semibold border rounded-full px-2.5 py-0.5 ${verif.bg} ${verif.color}`}>
                  {verif.label}
                </span>
                <span className={`inline-flex items-center gap-1 font-mono text-[10px] font-semibold px-2.5 py-0.5 rounded-full ${badge.color}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
                  {badge.label}
                </span>
              </div>
            </div>

            {/* Score ring */}
            <div className="flex flex-col items-center gap-1 shrink-0">
              <ScoreRing score={match.compatibilityScore} size={64} dark />
              <span className={`font-mono text-[9px] font-semibold border rounded-full px-2 py-0.5 ${scoreLabel.color}`}>
                {scoreLabel.text}
              </span>
            </div>
          </div>

          {/* Trust score bar */}
          <div className="mt-4 bg-white/10 rounded-xl px-4 py-2.5 flex items-center gap-3">
            <span className="font-body text-xs text-cream/70 shrink-0">Trust Score</span>
            <div className="flex-1 h-1.5 bg-white/20 rounded-full overflow-hidden">
              <div className="h-full bg-amber-400 rounded-full transition-all duration-700" style={{ width: `${match.trustScore}%` }} />
            </div>
            <span className="font-mono text-xs font-bold text-cream shrink-0">{match.trustScore}/100</span>
          </div>
        </div>

        {/* ── Scrollable body ── */}
        <div className="flex-1 overflow-y-auto">

          {/* Trip details */}
          <div className="px-6 py-5 border-b border-sand-100">
            <p className="font-mono text-[10px] uppercase tracking-widest text-sand-400 mb-3">Trip Details</p>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-sand-50 rounded-xl px-3 py-2.5">
                <p className="font-mono text-[9px] uppercase text-sand-400 mb-1">Destination</p>
                <p className="font-body text-sm font-semibold text-forest-900 flex items-center gap-1">
                  <svg className="w-3.5 h-3.5 text-rust-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  {match.destination}
                </p>
              </div>
              <div className="bg-sand-50 rounded-xl px-3 py-2.5">
                <p className="font-mono text-[9px] uppercase text-sand-400 mb-1">Purpose</p>
                <p className="font-body text-sm font-semibold text-forest-900">
                  {PURPOSE_LABELS[match.purpose] || match.purpose}
                </p>
              </div>
              <div className="bg-sand-50 rounded-xl px-3 py-2.5">
                <p className="font-mono text-[9px] uppercase text-sand-400 mb-1">Dates</p>
                <p className="font-body text-xs font-medium text-forest-800">
                  {new Date(match.startDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                  {' – '}
                  {new Date(match.endDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                </p>
              </div>
              <div className="bg-sand-50 rounded-xl px-3 py-2.5">
                <p className="font-mono text-[9px] uppercase text-sand-400 mb-1">Budget</p>
                <p className="font-body text-xs font-medium text-forest-800">
                  {BUDGET_LABELS[match.budget] || match.budget}
                </p>
              </div>
            </div>
          </div>

          {/* About */}
          {match.bio && (
            <div className="px-6 py-5 border-b border-sand-100">
              <p className="font-mono text-[10px] uppercase tracking-widest text-sand-400 mb-2">About</p>
              <p className="font-body text-sm text-forest-700/80 leading-relaxed">{match.bio}</p>
            </div>
          )}

          {/* Travel style + interests + languages */}
          <div className="px-6 py-5 border-b border-sand-100 flex flex-col gap-4">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-widest text-sand-400 mb-2">Travel Style</p>
              <span className="inline-flex items-center gap-1.5 font-body text-xs font-medium text-forest-800 bg-forest-800/6 px-3 py-1.5 rounded-full">
                {match.travelStyle === 'planned' ? '📋' : '🎲'} {STYLE_LABELS[match.travelStyle]}
              </span>
            </div>

            <div>
              <p className="font-mono text-[10px] uppercase tracking-widest text-sand-400 mb-2">Interests</p>
              <div className="flex flex-wrap gap-1.5">
                {match.interests.map(i => (
                  <span key={i} className="font-body text-xs text-forest-700 bg-sand-100 px-2.5 py-1 rounded-full capitalize">
                    {i}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <p className="font-mono text-[10px] uppercase tracking-widest text-sand-400 mb-2">Languages</p>
              <div className="flex flex-wrap gap-1.5">
                {match.languages.map(l => (
                  <span key={l} className="font-body text-xs text-forest-700 bg-sand-100 px-2.5 py-1 rounded-full">
                    {l}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Compatibility breakdown */}
          <div className="px-6 py-5">
            <p className="font-mono text-[10px] uppercase tracking-widest text-sand-400 mb-3">Compatibility Breakdown</p>
            <ScoreBreakdown breakdown={match.scoreBreakdown} />
          </div>
        </div>

        {/* ── Sticky footer actions ── */}
        <div className="px-6 py-4 border-t border-sand-100 bg-white flex items-center gap-3 shrink-0">
          <button
            onClick={onClose}
            className="flex-1 border border-sand-200 text-forest-700 font-body text-sm font-medium py-3 rounded-xl hover:bg-sand-50 hover:border-forest-700/30 transition-all"
          >
            Close
          </button>

          {status === 'pending' && (
            <button
              onClick={handleConnect}
              className="flex-[2] bg-forest-800 text-cream font-body text-sm font-semibold py-3 rounded-xl hover:bg-rust-500 transition-all duration-300 flex items-center justify-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
              </svg>
              Connect with {match.fullName.split(' ')[0]}
            </button>
          )}
          {status === 'requested' && (
            <div className="flex-[2] bg-sand-100 text-sand-600 font-body text-sm font-medium py-3 rounded-xl flex items-center justify-center gap-2">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Request Sent
            </div>
          )}
          {status === 'connected' && (
            <div className="flex-[2] bg-emerald-50 border border-emerald-200 text-emerald-700 font-body text-sm font-semibold py-3 rounded-xl flex items-center justify-center gap-2">
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
              Already Connected
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function DiscoverSection({ onNavigate }) {
  const [trips, setTrips] = useState([])
  const [selectedTripId, setSelectedTripId] = useState('')
  const [matches, setMatches] = useState([])
  const [loadingTrips, setLoadingTrips] = useState(true)
  const [loadingMatches, setLoadingMatches] = useState(false)
  const [error, setError] = useState('')
  const [requestingIds, setRequestingIds] = useState({})
  const [matchStatuses, setMatchStatuses] = useState({})

  const [sort, setSort] = useState('score')
  const [purpose, setPurpose] = useState('all')
  const [search, setSearch] = useState('')
  const [verifiedOnly, setVerifiedOnly] = useState(false)
  const [profileMatch, setProfileMatch] = useState(null) // match being viewed

  useEffect(() => {
    const fetchTrips = async () => {
      setLoadingTrips(true)
      setError('')
      try {
        const response = await tripAPI.getAll()
        const fetchedTrips = response?.data || []
        setTrips(fetchedTrips)

        if (!fetchedTrips.length) {
          setSelectedTripId('')
          return
        }

        const stillExists = fetchedTrips.some((trip) => trip._id === selectedTripId)
        if (stillExists) return

        const activeTrip = fetchedTrips.find((trip) => trip.status === 'active')
        setSelectedTripId(activeTrip?._id || fetchedTrips[0]._id)
      } catch (err) {
        setError(err.message || 'Could not load trips')
      } finally {
        setLoadingTrips(false)
      }
    }

    fetchTrips()
    const unsubscribe = onDataChanged(() => {
      fetchTrips()
    })

    return unsubscribe
  }, [])

  useEffect(() => {
    const fetchMatches = async () => {
      if (!selectedTripId) {
        setMatches([])
        return
      }

      setLoadingMatches(true)
      setError('')
      try {
        const response = await tripAPI.getMatches(selectedTripId)
        const rawMatches = response?.data || []
        setMatches(rawMatches.map(normalizeMatch))
      } catch (err) {
        setError(err.message || 'Could not load matches')
      } finally {
        setLoadingMatches(false)
      }
    }

    fetchMatches()
  }, [selectedTripId])

  const handleSendConnection = async (match) => {
    if (!selectedTripId || matchStatuses[match._id] === 'requested') return
    setRequestingIds((prev) => ({ ...prev, [match._id]: true }))
    setError('')
    try {
      await connectionAPI.send({
        receiverId: match._id,
        tripId: selectedTripId,
        compatibilityScore: match.compatibilityScore,
      })
      setMatchStatuses((prev) => ({ ...prev, [match._id]: 'requested' }))
      emitDataChanged({ scope: 'connections' })
    } catch (err) {
      setError(err.message || 'Could not send connection request')
    } finally {
      setRequestingIds((prev) => ({ ...prev, [match._id]: false }))
    }
  }

  const filtered = useMemo(() => {
    let list = matches.map((match) => ({
      ...match,
      status: matchStatuses[match._id] || match.status,
    }))
    if (purpose !== 'all') list = list.filter(m => m.purpose === purpose)
    if (verifiedOnly) list = list.filter(m => ['idVerified', 'fullyVerified'].includes(m.verificationLevel))
    if (search.trim()) {
      const q = search.toLowerCase()
      list = list.filter(m =>
        m.fullName.toLowerCase().includes(q) ||
        m.destination.toLowerCase().includes(q) ||
        m.university.toLowerCase().includes(q)
      )
    }
    if (sort === 'score') list.sort((a, b) => b.compatibilityScore - a.compatibilityScore)
    if (sort === 'trust') list.sort((a, b) => b.trustScore - a.trustScore)
    if (sort === 'date') list.sort((a, b) => new Date(a.startDate) - new Date(b.startDate))
    return list
  }, [matches, matchStatuses, sort, purpose, search, verifiedOnly])

  return (
    <div className="flex flex-col gap-6">

      {/* Filters bar */}
      {loadingTrips ? (
        <div className="bg-white border border-sand-200 rounded-2xl px-4 py-3">
          <p className="font-body text-sm text-sand-500">Loading your trips...</p>
        </div>
      ) : trips.length > 0 ? (
        <div className="bg-white border border-sand-200 rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-3">
          <p className="font-mono text-xs text-sand-500 shrink-0">Find matches for</p>
          <select
            value={selectedTripId}
            onChange={(e) => setSelectedTripId(e.target.value)}
            className="bg-sand-50 border border-sand-200 rounded-xl px-4 py-2.5 font-body text-sm text-forest-800 outline-none focus:border-forest-700 cursor-pointer"
          >
            {trips.map((trip) => (
              <option key={trip._id} value={trip._id}>
                {trip.origin} → {trip.destination} ({new Date(trip.startDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })})
              </option>
            ))}
          </select>
        </div>
      ) : (
        <div className="bg-white border border-sand-200 rounded-2xl px-4 py-4">
          <p className="font-body text-sm text-forest-700">
            Create your first trip to start discovering compatible travellers.
          </p>
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-2.5">
          <p className="font-body text-sm text-red-600">{error}</p>
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <svg className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-sand-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            placeholder="Search by name, destination, university..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-sand-200 rounded-xl font-body text-sm text-forest-900 placeholder:text-sand-400 outline-none focus:border-forest-700 focus:ring-2 focus:ring-forest-700/10 transition-all"
          />
        </div>
        <select
          value={sort}
          onChange={e => setSort(e.target.value)}
          className="bg-white border border-sand-200 rounded-xl px-4 py-2.5 font-body text-sm text-forest-800 outline-none focus:border-forest-700 cursor-pointer"
        >
          {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <button
          onClick={() => setVerifiedOnly(v => !v)}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border font-body text-sm font-medium transition-all ${verifiedOnly ? 'bg-forest-800 border-forest-800 text-cream' : 'bg-white border-sand-200 text-forest-700 hover:border-forest-700/30'
            }`}
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
          </svg>
          Verified Only
        </button>
      </div>

      {/* Purpose chips */}
      <div className="flex gap-2 flex-wrap">
        {PURPOSE_FILTERS.map(f => (
          <button
            key={f.value}
            onClick={() => setPurpose(f.value)}
            className={`font-body text-xs px-3.5 py-1.5 rounded-full border transition-all duration-200 ${purpose === f.value
              ? 'bg-forest-800 border-forest-800 text-cream'
              : 'bg-white border-sand-200 text-forest-700 hover:border-forest-800/30'
              }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Results count + Plan a Trip CTA */}
      <div className="flex items-center justify-between gap-4">
        <p className="font-mono text-xs text-sand-500">
          {filtered.length} match{filtered.length !== 1 ? 'es' : ''} found
          {verifiedOnly && ' · verified only'}
          {filtered.length > 0 && (
            <span className="text-sand-400"> · Showing highest compatibility first</span>
          )}
        </p>
        <button
          onClick={() => onNavigate?.('preferences')}
          className="flex items-center gap-2 bg-rust-500 hover:bg-rust-600 text-white font-body text-sm font-semibold px-5 py-2.5 rounded-full transition-all duration-200 shadow-sm hover:shadow-md shrink-0"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
           Plan a Trip
        </button>
      </div>

      {/* Match grid */}
      {loadingMatches ? (
        <div className="bg-white border border-sand-200 rounded-2xl px-5 py-8 text-center">
          <p className="font-body text-sm text-sand-500">Finding best matches for your trip...</p>
        </div>
      ) : filtered.length > 0 ? (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map(match => (
            <MatchCard
              key={match._id}
              match={match}
              onConnect={() => handleSendConnection(match)}
              onViewProfile={(m) => setProfileMatch(m)}
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <span className="text-5xl mb-4">🔍</span>
          <p className="font-display font-bold text-lg text-forest-800 mb-2">No matches found</p>
          <p className="font-body text-sm text-sand-500 mb-4">
            Try adjusting your filters or{' '}
            <Link to="/onboarding" className="text-rust-500 hover:underline">update your preferences</Link>
            {' '}to see more matches.
          </p>
          <button
            onClick={() => { setSearch(''); setPurpose('all'); setVerifiedOnly(false) }}
            className="font-body text-sm font-medium text-forest-800 border border-sand-200 px-5 py-2.5 rounded-full hover:bg-sand-50 transition-all"
          >
            Clear filters
          </button>
        </div>
      )}

      {/* Profile Modal */}
      {profileMatch && (
        <ProfileModal
          match={profileMatch}
          onClose={() => setProfileMatch(null)}
          onConnect={async () => {
            if (requestingIds[profileMatch._id]) return
            await handleSendConnection(profileMatch)
            setProfileMatch(null)
          }}
        />
      )}
    </div>
  )
}
