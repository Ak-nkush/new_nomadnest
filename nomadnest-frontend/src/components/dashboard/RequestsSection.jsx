import { useEffect, useMemo, useState } from 'react'
import { BADGE_CONFIG, VERIFICATION_CONFIG, PURPOSE_LABELS } from '../../utils/dashboardMeta'
import { connectionAPI, tripAPI } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { emitDataChanged, onDataChanged } from '../../utils/dataSync'

function MergeTripModal({ connections, currentUser, onClose, onMerge, preselect }) {
  const [selected, setSelected] = useState(preselect ? [preselect._id] : [])
  const [tripName, setTripName] = useState(preselect ? `${preselect.destination} Crew` : '')
  const [nameError, setNameError] = useState('')
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)
  const [chosenRoute, setChosenRoute] = useState(null)
  const [submitError, setSubmitError] = useState('')

  const routeGroups = useMemo(() => {
    const map = {}
    connections.forEach(c => {
      const key = c.destination
      if (!map[key]) map[key] = { destination: c.destination, purpose: c.purpose, members: [] }
      map[key].members.push(c)
    })
    return Object.values(map)
  }, [connections])

  const toggle = (id) => setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])

  const handlePickRoute = (group) => {
    setChosenRoute(group)
    setSubmitError('')
    setStep(2)
    setSelected(group.members.map(m => m._id))
    const label = group.purpose === 'summerBreak' ? 'Summer' : group.purpose === 'internship' ? 'Internship' : ''
    setTripName(`${group.destination} ${label} Crew`.trim())
  }

  const handleCreate = async () => {
    if (!tripName.trim()) { setNameError('Enter a trip name'); return }
    if (!chosenRoute?.members?.length) { setSubmitError('Pick a route before creating a merged trip'); return }

    const selectedConnections = chosenRoute.members.filter(member => selected.includes(member._id))
    const selectedTripIds = selectedConnections.map(member => member.tripId).filter(Boolean)
    const uniqueTripIds = [...new Set(selectedTripIds.map(String))]
    const memberIds = [
      currentUser?._id,
      ...selectedConnections.map(member => member.userId).filter(Boolean),
    ]
    const uniqueMemberIds = [...new Set(memberIds.map(String))]

    if (uniqueTripIds.length !== 2) {
      setSubmitError('Merge currently requires exactly two trips with valid trip IDs.')
      return
    }

    setSubmitError('')
    setLoading(true)

    try {
      const response = await tripAPI.merge({
        tripIds: uniqueTripIds,
        members: uniqueMemberIds,
        groupName: tripName.trim(),
      })

      const mergeResult = response?.data || {}
      setDone(true)
      setTimeout(() => {
        onMerge({
          tripName: tripName.trim(),
          members: selected,
          memberUserIds: uniqueMemberIds,
          route: chosenRoute,
          groupId: mergeResult.groupId,
          chat: mergeResult.chat,
          trips: mergeResult.trips || [],
        })
        onClose()
      }, 1000)
    } catch (err) {
      setSubmitError(err.message || 'Could not merge trips right now')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-forest-900/60 backdrop-blur-sm"
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-lg bg-white rounded-3xl shadow-2xl flex flex-col max-h-[88vh] overflow-hidden">

        <div className="bg-gradient-to-br from-forest-800 to-forest-900 px-6 py-5 shrink-0">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-rust-500 flex items-center justify-center shrink-0">
                <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"/>
                </svg>
              </div>
              <div>
                <h2 className="font-display font-bold text-base text-cream">Merge into Group Trip</h2>
                <p className="font-mono text-[10px] text-cream/50">Convert solo travelers into one trip</p>
              </div>
            </div>
            <button onClick={onClose} className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/70 hover:text-white transition-all">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12"/></svg>
            </button>
          </div>
          <div className="flex items-center gap-2">
            {['Pick Route', 'Build Group'].map((label, i) => {
              const idx = i + 1
              return (
                <div key={i} className="flex items-center gap-2">
                  <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-mono font-semibold ${step > idx ? 'bg-emerald-500 text-white' : step === idx ? 'bg-rust-500 text-white' : 'bg-white/10 text-cream/40'}`}>
                    {step > idx ? <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/></svg> : <span>{idx}</span>}
                    {label}
                  </div>
                  {i < 1 && <div className={`w-6 h-px ${step > idx ? 'bg-emerald-500' : 'bg-white/20'}`} />}
                </div>
              )
            })}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {step === 1 && (
            <div className="px-6 py-5 flex flex-col gap-4">
              <p className="font-body text-sm text-forest-700/70">Your connections grouped by destination. Pick a route to merge into a single group trip.</p>
              {routeGroups.map(group => (
                <button key={group.destination} onClick={() => handlePickRoute(group)}
                  className="w-full flex items-center gap-4 bg-white border-2 border-sand-200 hover:border-forest-800/30 hover:bg-forest-800/3 rounded-2xl px-5 py-4 text-left transition-all group">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-display font-bold text-lg text-forest-900">To {group.destination}</span>
                      <span className="font-mono text-[10px] bg-sand-100 text-sand-600 px-2 py-0.5 rounded-full">
                        {PURPOSE_LABELS?.[group.purpose] || group.purpose}
                      </span>
                    </div>
                    <p className="font-mono text-xs text-sand-400">{group.members.length} connection{group.members.length > 1 ? 's' : ''} on this route</p>
                    <div className="flex items-center gap-1 mt-2.5">
                      {group.members.slice(0, 5).map(m => (
                        <div key={m._id} className="w-7 h-7 rounded-full bg-gradient-to-br from-rust-400 to-rust-600 flex items-center justify-center text-white font-display font-bold text-xs ring-2 ring-white -ml-1 first:ml-0">{m.fullName[0]}</div>
                      ))}
                      <span className="font-body text-xs text-forest-700/60 ml-2">{group.members.map(m => m.fullName.split(' ')[0]).join(', ')}</span>
                    </div>
                  </div>
                  <svg className="w-5 h-5 text-sand-300 group-hover:text-forest-700 transition-colors shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7"/></svg>
                </button>
              ))}
            </div>
          )}

          {step === 2 && chosenRoute && !done && (
            <div className="px-6 py-5 flex flex-col gap-4">
              <div className="flex items-center gap-3 bg-forest-800/5 border border-forest-800/10 rounded-xl px-4 py-3">
                <svg className="w-4 h-4 text-forest-700 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
                <div>
                  <p className="font-body text-sm font-semibold text-forest-900">To {chosenRoute.destination}</p>
                  <p className="font-mono text-[10px] text-sand-400">Select who joins the group trip</p>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-3 bg-rust-50 border border-rust-200/60 rounded-xl px-4 py-3">
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-rust-400 to-rust-600 flex items-center justify-center text-white font-display font-bold text-sm shrink-0">N</div>
                  <div className="flex-1">
                    <p className="font-body text-sm font-semibold text-forest-900">You ({currentUser?.name || 'Traveller'})</p>
                    <p className="font-mono text-[10px] text-sand-400">Trip organiser</p>
                  </div>
                  <span className="font-mono text-[9px] bg-rust-500 text-white px-2 py-0.5 rounded-full">organiser</span>
                </div>
                {chosenRoute.members.map(member => {
                  const isSelected = selected.includes(member._id)
                  const verif = VERIFICATION_CONFIG[member.verificationLevel]
                  return (
                    <button key={member._id} type="button" onClick={() => toggle(member._id)}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl border text-left transition-all ${isSelected ? 'bg-forest-800/6 border-forest-800/20' : 'bg-white border-sand-200 hover:border-sand-300'}`}>
                      <div className={`w-5 h-5 rounded-full border-2 shrink-0 flex items-center justify-center transition-all ${isSelected ? 'bg-forest-800 border-forest-800' : 'border-sand-300'}`}>
                        {isSelected && <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/></svg>}
                      </div>
                      <div className={`w-9 h-9 rounded-full flex items-center justify-center text-white font-display font-bold text-sm shrink-0 ${isSelected ? 'bg-gradient-to-br from-forest-600 to-forest-800' : 'bg-gradient-to-br from-rust-400 to-rust-600'}`}>{member.fullName[0]}</div>
                      <div className="flex-1 min-w-0">
                        <p className="font-body text-sm font-semibold text-forest-900 truncate">{member.fullName}</p>
                        <p className="font-body text-xs text-forest-600/60 truncate">{member.university}</p>
                      </div>
                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <span className={`font-mono text-[9px] px-1.5 py-0.5 rounded-full border ${verif.bg} ${verif.color}`}>{verif.label}</span>
                        <span className="font-mono text-[10px] text-sand-400">Trust {member.trustScore}</span>
                      </div>
                    </button>
                  )
                })}
              </div>

              <div className="h-px bg-sand-100" />

              <div className="flex flex-col gap-1.5">
                <label className="font-body text-sm font-medium text-forest-800">Group trip name <span className="text-rust-500">*</span></label>
                <div className="relative">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-xl leading-none">🗺️</div>
                  <input type="text" value={tripName}
                    onChange={e => { setTripName(e.target.value.slice(0, 40)); setNameError('') }}
                    placeholder="e.g. Manali Summer Crew"
                    className={`w-full pl-11 pr-14 py-3 font-body text-sm text-forest-900 bg-white border rounded-xl placeholder:text-sand-400 outline-none transition-all ${nameError ? 'border-red-300' : 'border-sand-200 focus:border-forest-700 focus:ring-2 focus:ring-forest-700/10'}`} />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 font-mono text-[10px] text-sand-400">{tripName.length}/40</span>
                </div>
                {nameError && <p className="font-body text-xs text-red-500">{nameError}</p>}
              </div>

              {submitError && <p className="font-body text-xs text-red-500">{submitError}</p>}

              {selected.length > 0 && (
                <div className="bg-sand-50 border border-sand-200 rounded-xl px-4 py-3 flex gap-2.5">
                  <svg className="w-4 h-4 text-forest-700 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                  <p className="font-body text-xs text-forest-700/70 leading-relaxed">
                    Creates a <span className="font-semibold text-forest-800">group trip</span> (you + {selected.length}) in My Trips and a <span className="font-semibold text-forest-800">group chat</span> in Messages — all at once.
                  </p>
                </div>
              )}
            </div>
          )}

          {done && (
            <div className="px-6 py-12 flex flex-col items-center text-center">
              <div className="w-14 h-14 rounded-full bg-emerald-100 flex items-center justify-center mb-3">
                <svg className="w-7 h-7 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7"/></svg>
              </div>
              <p className="font-display font-bold text-base text-forest-900 mb-1">Group trip created!</p>
              <p className="font-body text-xs text-forest-600/70">Visible in My Trips. A group chat has been created in Messages.</p>
            </div>
          )}
        </div>

        {!done && (
          <div className="px-6 py-4 border-t border-sand-100 bg-white flex items-center justify-between shrink-0">
            <button onClick={() => step > 1 ? setStep(1) : onClose()}
              className="font-body text-sm text-forest-600/70 hover:text-forest-800 transition-colors px-4 py-2.5 flex items-center gap-1.5">
              {step > 1 && <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16l-4-4m0 0l4-4m-4 4h18"/></svg>}
              {step > 1 ? 'Back' : 'Cancel'}
            </button>
            {step === 2 && (
              <button onClick={handleCreate} disabled={loading || selected.length === 0}
                className="flex items-center gap-2 bg-forest-800 hover:bg-rust-500 text-cream font-body text-sm font-semibold px-5 py-2.5 rounded-xl transition-all disabled:opacity-40 disabled:cursor-not-allowed">
                {loading
                  ? <><svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>Creating...</>
                  : <><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"/></svg>Create Group Trip ({selected.length + 1})</>
                }
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

function RequestCard({ request, type, onRespond, responding }) {
  const person = type === 'incoming' ? request.from : request.to
  const verif = VERIFICATION_CONFIG[person.verificationLevel]
  const [status, setStatus] = useState(request.status || (type === 'outgoing' ? 'pending' : 'pending'))
  const timeAgo = (d) => {
    const h = Math.floor((Date.now() - new Date(d)) / 3600000)
    return h < 24 ? `${h}h ago` : `${Math.floor(h / 24)}d ago`
  }
  return (
    <div className="bg-white border border-sand-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center gap-4 hover:shadow-md transition-all">
      <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-rust-400 to-rust-600 flex items-center justify-center text-white font-display font-bold text-lg shrink-0">{person.fullName[0]}</div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap mb-1">
          <h3 className="font-display font-bold text-sm text-forest-900">{person.fullName}</h3>
          <span className={`font-mono text-[10px] border rounded-full px-2 py-0.5 ${verif.bg} ${verif.color}`}>{verif.label}</span>
        </div>
        <p className="font-body text-xs text-forest-600/70 mb-1">{person.university}</p>
        <div className="flex items-center gap-3 flex-wrap">
          <span className="font-body text-xs text-forest-700">✈️ {person.destination}</span>
          <span className="font-mono text-xs font-semibold text-rust-500">{person.compatibilityScore}% match</span>
          <span className="font-mono text-[10px] text-sand-400">{timeAgo(request.sentAt)}</span>
        </div>
      </div>
      <div className="flex gap-2 shrink-0">
        {type === 'incoming' && status === 'pending' && (<>
          <button
            disabled={responding}
            onClick={async () => {
              if (responding) return
              const ok = await onRespond?.(request._id, 'declined')
              if (ok) setStatus('declined')
            }}
            className="border border-sand-200 text-forest-700 font-body text-xs font-medium px-4 py-2 rounded-xl hover:bg-red-50 hover:border-red-200 hover:text-red-600 transition-all disabled:opacity-50"
          >
            Decline
          </button>
          <button
            disabled={responding}
            onClick={async () => {
              if (responding) return
              const ok = await onRespond?.(request._id, 'accepted')
              if (ok) setStatus('accepted')
            }}
            className="bg-forest-800 text-cream font-body text-xs font-semibold px-4 py-2 rounded-xl hover:bg-rust-500 transition-all flex items-center gap-1.5 disabled:opacity-50"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7"/></svg>Accept
          </button>
        </>)}
        {type === 'incoming' && status === 'accepted' && <div className="flex items-center gap-1.5 bg-emerald-50 border border-emerald-200 text-emerald-700 font-body text-xs font-semibold px-4 py-2 rounded-xl"><svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/></svg>Connected</div>}
        {type === 'incoming' && status === 'declined' && <div className="bg-red-50 border border-red-200 text-red-600 font-body text-xs font-medium px-4 py-2 rounded-xl">Declined</div>}
        {type === 'outgoing' && status === 'pending' && (<>
          <button
            disabled={responding}
            onClick={async () => {
              if (responding) return
              const ok = await onRespond?.(request._id, 'withdrawn')
              if (ok) setStatus('withdrawn')
            }}
            className="border border-sand-200 text-sand-500 font-body text-xs font-medium px-4 py-2 rounded-xl hover:bg-red-50 hover:border-red-200 hover:text-red-500 transition-all disabled:opacity-50"
          >
            Withdraw
          </button>
          <div className="flex items-center gap-1.5 bg-sand-50 border border-sand-200 text-sand-600 font-body text-xs font-medium px-4 py-2 rounded-xl"><svg className="w-3.5 h-3.5 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>Pending</div>
        </>)}
        {type === 'outgoing' && status === 'withdrawn' && <div className="text-sand-400 font-body text-xs px-4 py-2">Withdrawn</div>}
      </div>
    </div>
  )
}

function ConnectionCard({ connection, isMerged, onUnmerge, showMergeSuggestion, onMergeClick }) {
  const verif = VERIFICATION_CONFIG[connection.verificationLevel]
  const badge = BADGE_CONFIG[connection.trustBadge]
  return (
    <div className={`bg-white border rounded-2xl p-5 flex flex-col sm:flex-row sm:items-start gap-4 transition-all hover:shadow-md ${isMerged ? 'border-forest-800/25 ring-2 ring-forest-800/8' : 'border-sand-200'}`}>
      {/* Avatar */}
      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-white font-display font-bold text-lg shrink-0 ${isMerged ? 'bg-gradient-to-br from-forest-600 to-forest-800' : 'bg-gradient-to-br from-rust-400 to-rust-600'}`}>
        {connection.fullName[0]}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap mb-1">
          <h3 className="font-display font-bold text-sm text-forest-900">{connection.fullName}</h3>
          <span className={`font-mono text-[10px] border rounded-full px-2 py-0.5 ${verif.bg} ${verif.color}`}>{verif.label}</span>
          {isMerged && (
            <span className="font-mono text-[9px] bg-forest-800 text-cream px-2 py-0.5 rounded-full flex items-center gap-1">
              <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
              In group trip
            </span>
          )}
        </div>
        <p className="font-body text-xs text-forest-600/70 mb-2">{connection.university} · {connection.course}</p>
        <div className="flex items-center gap-3 flex-wrap">
          <span className="font-body text-xs text-forest-700 flex items-center gap-1">
            <svg className="w-3 h-3 text-rust-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
            {connection.origin} → {connection.destination}
          </span>
          <span className="font-mono text-[10px] text-sand-400">{new Date(connection.startDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>
          <span className={`font-mono text-[9px] px-1.5 py-0.5 rounded-full ${badge.color}`}><span className={`w-1.5 h-1.5 rounded-full inline-block mr-1 ${badge.dot}`}/>{badge.label}</span>
        </div>

        {/* Auto-detect suggestion */}
        {showMergeSuggestion && !isMerged && (
          <div className="mt-3 flex items-center gap-2.5 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2.5">
            <svg className="w-4 h-4 text-amber-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z"/>
            </svg>
            <p className="font-body text-xs text-amber-800 flex-1">
              Same route as you! <span className="font-semibold">Merge into a group trip?</span>
            </p>
            <button onClick={onMergeClick}
              className="font-mono text-[10px] font-semibold bg-amber-500 hover:bg-amber-600 text-white px-3 py-1.5 rounded-lg transition-all shrink-0">
              Merge →
            </button>
          </div>
        )}
      </div>

      <div className="flex flex-col items-end gap-2 shrink-0">
        <span className="font-mono text-xs font-bold text-forest-900">Trust {connection.trustScore}</span>
        {isMerged ? (
          <button onClick={() => onUnmerge(connection._id)}
            className="flex items-center gap-1.5 border border-red-200 text-red-500 hover:bg-red-50 font-mono text-[10px] font-semibold px-2.5 py-1 rounded-full transition-all">
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12"/></svg>
            Un-merge
          </button>
        ) : (
          <div className="flex items-center gap-1.5 bg-emerald-50 border border-emerald-200 text-emerald-700 font-mono text-[10px] font-semibold px-2.5 py-1 rounded-full">
            <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/></svg>
            Connected
          </div>
        )}
      </div>
    </div>
  )
}

function EmptyState({ icon, title, desc }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <span className="text-5xl mb-4">{icon}</span>
      <p className="font-display font-bold text-lg text-forest-800 mb-2">{title}</p>
      <p className="font-body text-sm text-sand-500 max-w-xs">{desc}</p>
    </div>
  )
}

export default function RequestsSection({ onNavigate }) {
  const { user } = useAuth()
  const [tab, setTab] = useState('incoming')
  const [mergeOpen, setMergeOpen] = useState(false)
  const [mergedIds, setMergedIds] = useState(new Set())
  const [mergePreselect, setMergePreselect] = useState(null) // pre-select a connection when opening modal
  const [incoming, setIncoming] = useState([])
  const [outgoing, setOutgoing] = useState([])
  const [connections, setConnections] = useState([])
  const [trips, setTrips] = useState([])
  const [loadingRequests, setLoadingRequests] = useState(true)
  const [loadingConnections, setLoadingConnections] = useState(true)
  const [error, setError] = useState('')
  const [respondingId, setRespondingId] = useState('')

  // Use the signed-in user's own trips as the route source of truth for merge prompts.
  const primaryTrip = useMemo(() => {
    if (!trips.length) return null
    const activeTrip = trips.find((trip) => trip.status === 'active')
    return activeTrip || trips[0]
  }, [trips])

  const myRouteLabel = primaryTrip
    ? `${primaryTrip.origin} to ${primaryTrip.destination}`
    : 'Your active trip route'
  const MY_ORIGIN = primaryTrip?.origin || 'Your City'
  const MY_DESTINATION = primaryTrip?.destination || 'Your Destination'

  const routeGroups = useMemo(() => {
    const map = {}
    connections.forEach(c => { if (!map[c.destination]) map[c.destination] = []; map[c.destination].push(c) })
    return Object.entries(map)
  }, [connections])

  const mergedConnections = connections.filter(c => mergedIds.has(c._id))

  useEffect(() => {
    const normalizeIncoming = (request) => ({
      _id: request._id,
      from: {
        _id: request.senderId?._id,
        fullName: request.senderId?.name || 'Unknown User',
        university: request.senderId?.university || 'Unknown University',
        course: request.senderId?.course || 'Student',
        verificationLevel: request.senderId?.verificationLevel || 'unverified',
        trustScore: 0,
        destination: request.tripId?.destination || 'Unknown',
        purpose: request.tripId?.purpose || '',
        compatibilityScore: request.compatibilityScore || 0,
      },
      sentAt: request.createdAt,
      status: request.status || 'pending',
    })

    const normalizeOutgoing = (request) => ({
      _id: request._id,
      to: {
        _id: request.receiverId?._id,
        fullName: request.receiverId?.name || 'Unknown User',
        university: request.receiverId?.university || 'Unknown University',
        course: request.receiverId?.course || 'Student',
        verificationLevel: request.receiverId?.verificationLevel || 'unverified',
        trustScore: 0,
        destination: request.tripId?.destination || 'Unknown',
        purpose: request.tripId?.purpose || '',
        compatibilityScore: request.compatibilityScore || 0,
      },
      sentAt: request.createdAt,
      status: request.status || 'pending',
    })

    const normalizeConnection = (connection) => {
      const isSender = connection.senderId?._id === user?._id
      const person = isSender ? connection.receiverId : connection.senderId
      const trustBadge = person?.verificationLevel === 'fullyVerified' ? 'verifiedCompanion'
        : person?.verificationLevel === 'idVerified' ? 'trustedTraveller'
          : 'buildingTrust'
      return {
        _id: connection._id,
        fullName: person?.name || 'Unknown User',
        university: person?.university || 'Unknown University',
        course: person?.course || 'Student',
        verificationLevel: person?.verificationLevel || 'unverified',
        trustBadge,
        trustScore: connection.compatibilityScore || 0,
        merged: Boolean(connection.tripId?.merged),
        userId: person?._id || null,
        tripId: connection.tripId?._id || null,
        origin: connection.tripId?.origin || 'Unknown',
        destination: connection.tripId?.destination || 'Unknown',
        startDate: connection.tripId?.startDate,
        endDate: connection.tripId?.endDate,
        purpose: connection.tripId?.purpose || '',
        compatibilityScore: connection.compatibilityScore || 0,
      }
    }

    const fetchData = async () => {
      setLoadingRequests(true)
      setLoadingConnections(true)
      setError('')
      try {
        const [requestsResponse, connectionsResponse, tripsResponse] = await Promise.all([
          connectionAPI.getRequests(),
          connectionAPI.getAll(),
          tripAPI.getAll(),
        ])
        const requests = requestsResponse?.data || {}
        const acceptedConnections = connectionsResponse?.data || []
        const myTrips = tripsResponse?.data || []
        const normalizedConnections = acceptedConnections.map(normalizeConnection)
        setIncoming((requests.received || []).map(normalizeIncoming))
        setOutgoing((requests.sent || []).map(normalizeOutgoing))
        setConnections(normalizedConnections)
        setTrips(myTrips)
        setMergedIds(new Set(normalizedConnections.filter((connection) => connection.merged).map((connection) => connection._id)))
      } catch (err) {
        setError(err.message || 'Could not load request data')
      } finally {
        setLoadingRequests(false)
        setLoadingConnections(false)
      }
    }

    fetchData()
    const unsubscribe = onDataChanged(() => {
      fetchData()
    })

    return unsubscribe
  }, [user?._id])

  const handleRespond = async (connectionId, status) => {
    setRespondingId(connectionId)
    setError('')
    try {
      if (status === 'withdrawn') {
        await connectionAPI.withdraw(connectionId)
        setOutgoing((prev) =>
          prev.map((req) => (req._id === connectionId ? { ...req, status } : req))
        )
      } else {
        await connectionAPI.respond(connectionId, status)
        setIncoming((prev) =>
          prev.map((req) => (req._id === connectionId ? { ...req, status } : req))
        )
      }
      emitDataChanged({ scope: 'connections' })
      return true
    } catch (err) {
      setError(err.message || `Could not ${status} request`)
      return false
    } finally {
      setRespondingId('')
    }
  }

  const handleMerge = (result) => {
    result.members.forEach(id => setMergedIds(prev => new Set([...prev, id])))
    emitDataChanged({ scope: 'trips' })
    if (result.groupId) {
      onNavigate?.('messages', { openConversationId: result.groupId })
    }
  }

  const handleUnmerge = async (id) => {
    setError('')
    try {
      await tripAPI.unmerge({ connectionId: id })
      setMergedIds(prev => {
        const n = new Set(prev)
        n.delete(id)
        return n
      })
      setConnections(prev => prev.map(connection => connection._id === id ? { ...connection, merged: false } : connection))
      emitDataChanged({ scope: 'trips' })
    } catch (err) {
      setError(err.message || 'Could not unmerge trip')
    }
  }

  const openMergeFor = (connection) => {
    setMergePreselect(connection)
    setMergeOpen(true)
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex gap-1 bg-sand-100 p-1 rounded-2xl w-fit">
        {[
          { id: 'incoming',    label: 'Incoming',    count: incoming.length    },
          { id: 'outgoing',    label: 'Sent',        count: outgoing.length    },
          { id: 'connections', label: 'Connections', count: connections.length },
        ].map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-body text-sm font-medium transition-all ${tab === t.id ? 'bg-white text-forest-900 shadow-sm' : 'text-forest-600/70 hover:text-forest-800'}`}>
            {t.label}
            {t.count > 0 && <span className={`w-5 h-5 rounded-full text-[10px] font-mono font-bold flex items-center justify-center ${tab === t.id ? 'bg-rust-500 text-white' : 'bg-sand-200 text-sand-600'}`}>{t.count}</span>}
          </button>
        ))}
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-2.5">
          <p className="font-body text-sm text-red-600">{error}</p>
        </div>
      )}

      {tab === 'incoming' && (
        <div className="flex flex-col gap-3">
          {loadingRequests ? (
            <div className="bg-white border border-sand-200 rounded-2xl px-5 py-8 text-center">
              <p className="font-body text-sm text-sand-500">Loading incoming requests...</p>
            </div>
          ) : incoming.length > 0 ? incoming.map(req => (
            <RequestCard
              key={req._id}
              request={req}
              type="incoming"
              onRespond={handleRespond}
              responding={respondingId === req._id}
            />
          )) : <EmptyState icon="📥" title="No incoming requests" desc="When students want to connect with you, their requests will appear here." />}
        </div>
      )}

      {tab === 'outgoing' && (
        <div className="flex flex-col gap-3">
          {loadingRequests ? (
            <div className="bg-white border border-sand-200 rounded-2xl px-5 py-8 text-center">
              <p className="font-body text-sm text-sand-500">Loading sent requests...</p>
            </div>
          ) : outgoing.length > 0 ? outgoing.map(req => (
            <RequestCard
              key={req._id}
              request={req}
              type="outgoing"
              onRespond={handleRespond}
              responding={respondingId === req._id}
            />
          )) : <EmptyState icon="📤" title="No sent requests" desc="Connect with matched students from the Discover tab." />}
        </div>
      )}

      {tab === 'connections' && (
        <div className="flex flex-col gap-4">

          {/* Merged group trip card */}
          {mergedIds.size > 0 && (
            <div className="bg-gradient-to-br from-forest-800 to-forest-900 rounded-2xl p-5">
              <div className="flex items-start justify-between gap-3 mb-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-mono text-[10px] text-rust-400 uppercase tracking-widest">Active Group Trip</span>
                  </div>
                  <p className="font-display font-bold text-base text-cream">
                    {myRouteLabel}
                  </p>
                  <p className="font-mono text-[10px] text-cream/50 mt-0.5">
                    {mergedIds.size + 1} members · {PURPOSE_LABELS?.[primaryTrip?.purpose] || 'Shared route'}
                  </p>
                </div>
                <span className="font-mono text-[9px] bg-emerald-500 text-white px-2.5 py-1 rounded-full shrink-0">Merged</span>
              </div>

              {/* All member avatars */}
              <div className="flex items-center gap-2 mb-3">
                {/* You */}
                <div className="flex flex-col items-center gap-1">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-rust-400 to-rust-600 flex items-center justify-center text-white font-display font-bold text-sm ring-2 ring-white/30">N</div>
                  <span className="font-mono text-[9px] text-cream/60">You</span>
                </div>
                {mergedConnections.map(c => (
                  <div key={c._id} className="flex flex-col items-center gap-1">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-forest-500 to-forest-700 flex items-center justify-center text-white font-display font-bold text-sm ring-2 ring-white/20">
                      {c.fullName[0]}
                    </div>
                    <span className="font-mono text-[9px] text-cream/60">{c.fullName.split(' ')[0]}</span>
                  </div>
                ))}
              </div>

              <p className="font-body text-xs text-cream/40">Each member will review each other separately after the trip ends.</p>
            </div>
          )}

          {/* Merge CTA banner (when there are same-route connections not yet merged) */}
          {!loadingConnections && primaryTrip && routeGroups.some(([, members]) => members.some(m => !mergedIds.has(m._id))) && (
            <div className="bg-gradient-to-r from-forest-800 to-forest-900 rounded-2xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-rust-500 flex items-center justify-center shrink-0 mt-0.5">
                  <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
                </div>
                <div>
                  <p className="font-display font-bold text-sm text-cream">Connections share your route</p>
                  <p className="font-body text-xs text-cream/60 mt-0.5">
                    {routeGroups.map(([dest, members]) => `${members.length} traveller${members.length > 1 ? 's' : ''} to ${dest}`).join('  ·  ')}
                  </p>
                </div>
              </div>
              <button onClick={() => { setMergePreselect(null); setMergeOpen(true) }}
                className="shrink-0 flex items-center gap-2 bg-rust-500 hover:bg-rust-400 text-white font-body text-sm font-semibold px-5 py-2.5 rounded-full transition-all">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
                Merge into Group Trip
              </button>
            </div>
          )}

          {/* Connection cards */}
          {loadingConnections ? (
            <div className="bg-white border border-sand-200 rounded-2xl px-5 py-8 text-center">
              <p className="font-body text-sm text-sand-500">Loading connections...</p>
            </div>
          ) : connections.length > 0 ? connections.map(c => (
            <ConnectionCard
              key={c._id}
              connection={c}
              isMerged={mergedIds.has(c._id)}
              onUnmerge={handleUnmerge}
              showMergeSuggestion={Boolean(primaryTrip) && c.origin === MY_ORIGIN && c.destination === MY_DESTINATION}
              onMergeClick={() => openMergeFor(c)}
            />
          )) : <EmptyState icon="🤝" title="No connections yet" desc="Accept requests or send connection requests to other travelers." />}
        </div>
      )}

      {mergeOpen && (
        <MergeTripModal
          connections={connections}
          currentUser={user}
          preselect={mergePreselect}
          onClose={() => { setMergeOpen(false); setMergePreselect(null) }}
          onMerge={handleMerge}
        />
      )}
    </div>
  )
}
