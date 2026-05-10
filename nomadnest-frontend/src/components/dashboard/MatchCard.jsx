import { useState } from 'react'
import { BADGE_CONFIG, VERIFICATION_CONFIG, PURPOSE_LABELS } from '../../utils/dashboardMeta'

function ScoreRing({ score }) {
  const radius = 22
  const circ = 2 * Math.PI * radius
  const offset = circ - (score / 100) * circ
  const color = score >= 85 ? '#10b981' : score >= 70 ? '#3b82f6' : score >= 55 ? '#f59e0b' : '#94a3b8'

  return (
    <div className="relative w-14 h-14 shrink-0">
      <svg className="w-full h-full -rotate-90" viewBox="0 0 56 56">
        <circle cx="28" cy="28" r={radius} fill="none" stroke="#f1ece3" strokeWidth="4" />
        <circle
          cx="28" cy="28" r={radius} fill="none"
          stroke={color} strokeWidth="4"
          strokeDasharray={circ} strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-all duration-700"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-mono font-black text-sm text-forest-900 leading-none">{score}</span>
        <span className="font-mono text-[8px] text-sand-500">/ 100</span>
      </div>
    </div>
  )
}

export default function MatchCard({ match, onConnect, onViewProfile }) {
  const [status, setStatus] = useState(match.status)
  const badge = BADGE_CONFIG[match.trustBadge]
  const verif = VERIFICATION_CONFIG[match.verificationLevel]

  const scoreLabel =
    match.compatibilityScore >= 85 ? { text: 'Excellent Match', color: 'text-emerald-600 bg-emerald-50 border-emerald-200' } :
    match.compatibilityScore >= 70 ? { text: 'Great Match', color: 'text-blue-600 bg-blue-50 border-blue-200' } :
    match.compatibilityScore >= 55 ? { text: 'Good Match', color: 'text-amber-600 bg-amber-50 border-amber-200' } :
    { text: 'Possible Match', color: 'text-slate-600 bg-slate-50 border-slate-200' }

  const handleConnect = () => {
    setStatus('requested')
    onConnect?.(match._id)
  }

  return (
    <div className="bg-white border border-sand-200 rounded-2xl overflow-hidden hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300 flex flex-col group">
      {/* Card header */}
      <div className="bg-gradient-to-br from-sand-50 to-sand-100 px-5 pt-5 pb-4">
        <div className="flex items-start justify-between gap-3">
          {/* Avatar + name */}
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-rust-400 to-rust-600 flex items-center justify-center text-white font-display font-bold text-lg shrink-0 shadow-sm">
              {match.fullName[0]}
            </div>
            <div>
              <h3 className="font-display font-bold text-base text-forest-900 leading-tight">{match.fullName}</h3>
              <p className="font-body text-xs text-forest-600/70 truncate max-w-[140px]">{match.university}</p>
              <p className="font-mono text-[10px] text-sand-500">{match.course} · {match.yearOfStudy} yr</p>
            </div>
          </div>

          {/* Score ring */}
          <ScoreRing score={match.compatibilityScore} />
        </div>

        {/* Match label */}
        <div className={`mt-3 inline-flex items-center gap-1.5 text-[10px] font-mono font-semibold border rounded-full px-2.5 py-1 ${scoreLabel.color}`}>
          <span className="w-1.5 h-1.5 rounded-full bg-current opacity-70" />
          {scoreLabel.text}
        </div>
      </div>

      {/* Card body */}
      <div className="px-5 py-4 flex-1 flex flex-col gap-3">
        {/* Trip info */}
        <div className="flex items-center gap-4 text-xs font-body text-forest-700">
          <span className="flex items-center gap-1">
            <svg className="w-3.5 h-3.5 text-rust-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            {match.destination}
          </span>
          <span className="flex items-center gap-1">
            <svg className="w-3.5 h-3.5 text-rust-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            {new Date(match.startDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} –{' '}
            {new Date(match.endDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
          </span>
        </div>

        {/* Purpose */}
        <div className="flex items-center gap-2">
          <span className="font-mono text-[10px] bg-forest-800/8 text-forest-800 px-2 py-0.5 rounded-full">
            {PURPOSE_LABELS[match.purpose] || match.purpose}
          </span>
          <span className={`font-mono text-[10px] border rounded-full px-2 py-0.5 ${verif.bg} ${verif.color}`}>
            {verif.label}
          </span>
        </div>

        {/* Bio */}
        {match.bio && (
          <p className="font-body text-xs text-forest-600/70 leading-relaxed line-clamp-2">{match.bio}</p>
        )}

        {/* Interests */}
        <div className="flex flex-wrap gap-1.5">
          {match.interests.slice(0, 4).map(interest => (
            <span key={interest} className="font-body text-[10px] text-forest-700 bg-sand-100 px-2 py-0.5 rounded-full capitalize">
              {interest}
            </span>
          ))}
        </div>

        {/* Trust badge */}
        <div className={`flex items-center gap-1.5 w-fit rounded-full px-2.5 py-1 ${badge.color}`}>
          <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
          <span className="font-mono text-[10px] font-semibold">{badge.label}</span>
        </div>
      </div>

      {/* Action buttons */}
      <div className="px-5 pb-5 flex gap-2">
        <button
          onClick={() => onViewProfile?.(match)}
          className="flex-1 border border-sand-200 text-forest-700 font-body text-xs font-medium py-2.5 rounded-xl hover:bg-sand-50 hover:border-forest-700/30 transition-all"
        >
          View Profile
        </button>

        {status === 'pending' && (
          <button
            onClick={handleConnect}
            className="flex-[2] bg-forest-800 text-cream font-body text-xs font-semibold py-2.5 rounded-xl hover:bg-rust-500 transition-all duration-300 flex items-center justify-center gap-1.5"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
            </svg>
            Connect
          </button>
        )}
        {status === 'requested' && (
          <div className="flex-[2] bg-sand-100 text-sand-600 font-body text-xs font-medium py-2.5 rounded-xl flex items-center justify-center gap-1.5">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            Request Sent
          </div>
        )}
        {status === 'connected' && (
          <button className="flex-[2] bg-emerald-500 text-white font-body text-xs font-semibold py-2.5 rounded-xl flex items-center justify-center gap-1.5">
            <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
            </svg>
            Connected
          </button>
        )}
      </div>
    </div>
  )
}
