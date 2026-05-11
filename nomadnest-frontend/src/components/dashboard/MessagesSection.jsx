import { useState, useRef, useEffect, useCallback } from 'react'
import { connectionAPI, messageAPI, safetyAPI } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { connectSocket, getSocket } from '../../utils/socket'
import { emitDataChanged } from '../../utils/dataSync'

const MAX_GROUP_MEMBERS = 4  // including yourself

const MESSAGE_TIME_FORMATTER = new Intl.DateTimeFormat('en-IN', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: true,
  timeZone: 'Asia/Kolkata',
})

const formatMessageTime = (value) => {
  if (!value) return '--:--'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '--:--'
  return MESSAGE_TIME_FORMATTER.format(date)
}

function ReadReceipt({ read }) {
  return (
    <span className="inline-flex items-center ml-1 shrink-0" title={read ? 'Read' : 'Sent'}>
      <svg className={`w-3.5 h-3.5 -mr-1.5 ${read ? 'text-blue-400' : 'text-black/80'}`} viewBox="0 0 16 16" fill="none">
        <path d="M2 8.5L6 12.5L14 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
      <svg className={`w-3.5 h-3.5 ${read ? 'text-blue-400' : 'text-black/80'}`} viewBox="0 0 16 16" fill="none">
        <path d="M5 8.5L9 12.5L17 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    </span>
  )
}

function CreateGroupModal({ onClose, onCreate, connections, currentUser }) {
  const [step, setStep] = useState(1)
  const [groupName, setGroupName] = useState('')
  const [nameError, setNameError] = useState('')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState([])
  const [loading, setLoading] = useState(false)
  const [created, setCreated] = useState(false)

  const slotsLeft = MAX_GROUP_MEMBERS - 1 - selected.length

  const filtered = connections.filter(c => {
    const q = search.toLowerCase()
    return c.fullName.toLowerCase().includes(q) || c.university.toLowerCase().includes(q)
  })

  const toggle = (conn) => {
    if (selected.find(s => s._id === conn._id)) {
      setSelected(selected.filter(s => s._id !== conn._id))
    } else {
      if (slotsLeft <= 0) return
      setSelected([...selected, conn])
    }
  }

  const handleNext = () => {
    if (!groupName.trim()) { setNameError('Please enter a group name'); return }
    if (groupName.trim().length < 3) { setNameError('At least 3 characters'); return }
    setNameError('')
    setStep(2)
  }

  const handleCreate = async () => {
    setLoading(true)
    const createdGroup = await onCreate({
      groupName: groupName.trim(),
      participantIds: selected.map(s => s._id),
      selectedMembers: selected,
    })
    setLoading(false)
    if (!createdGroup) return
    setCreated(true)
    setTimeout(() => onClose(), 1200)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-forest-900/60 backdrop-blur-sm"
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl flex flex-col max-h-[88vh] overflow-hidden">
        <div className="bg-gradient-to-br from-forest-800 to-forest-900 px-6 py-5 shrink-0">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-rust-500 flex items-center justify-center shrink-0">
                <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8h2a2 2 0 012 2v6a2 2 0 01-2 2h-2v4l-4-4H9a1.994 1.994 0 01-1.414-.586m0 0L11 14h4a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2v4l.586-.586z" />
                </svg>
              </div>
              <div>
                <h2 className="font-display font-bold text-base text-cream">New Group Chat</h2>
                <p className="font-mono text-[10px] text-cream/50">Up to {MAX_GROUP_MEMBERS} members including you</p>
              </div>
            </div>
            <button onClick={onClose} className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/70 hover:text-white transition-all">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {['Group Name', 'Add Members'].map((label, i) => {
              const idx = i + 1
              const done = step > idx
              const active = step === idx
              return (
                <div key={i} className="flex items-center gap-2 flex-1">
                  <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-mono font-semibold transition-all ${
                    done ? 'bg-emerald-500 text-white' : active ? 'bg-rust-500 text-white' : 'bg-white/10 text-cream/40'
                  }`}>
                    {done ? (
                      <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    ) : <span>{idx}</span>}
                    {label}
                  </div>
                  {i < 1 && <div className={`flex-1 h-px transition-all ${done ? 'bg-emerald-500' : 'bg-white/15'}`} />}
                </div>
              )
            })}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {step === 1 && (
            <div className="px-6 py-6 flex flex-col gap-5">
              <div className="flex flex-col items-center gap-3 py-2">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-forest-700 to-forest-900 flex items-center justify-center shadow-md">
                  <span className="text-2xl">👥</span>
                </div>
                {groupName.trim() && (
                  <p className="font-display font-bold text-lg text-forest-900 text-center">{groupName.trim()}</p>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="font-body text-sm font-medium text-forest-700">
                  Group name <span className="text-rust-500">*</span>
                </label>
                <input type="text" value={groupName}
                  onChange={e => { setGroupName(e.target.value.slice(0, 40)); setNameError('') }}
                  placeholder="e.g. Mumbai Interns, Manali Squad..."
                  autoFocus
                  className={`w-full font-body text-sm text-forest-900 bg-white border rounded-xl px-4 py-3 placeholder:text-sand-400 outline-none transition-all ${
                    nameError ? 'border-red-300 focus:ring-2 focus:ring-red-100' : 'border-sand-200 focus:border-forest-700 focus:ring-2 focus:ring-forest-700/10'
                  }`}
                />
                <div className="flex items-center justify-between">
                  {nameError ? <p className="font-body text-xs text-red-500">{nameError}</p> : <span />}
                  <span className="font-mono text-[10px] text-sand-400">{groupName.length}/40</span>
                </div>
              </div>

              <div className="bg-sand-50 border border-sand-200 rounded-xl px-4 py-3 flex gap-2.5">
                <svg className="w-4 h-4 text-sand-400 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="font-body text-[11px] text-forest-600/70 leading-relaxed">
                  You'll be the <span className="font-semibold text-forest-800">admin</span> of this group. You can add up to <span className="font-semibold text-forest-800">{MAX_GROUP_MEMBERS - 1} members</span> from your connections.
                </p>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="px-6 py-5 flex flex-col gap-4">
              <div className="flex items-center justify-between bg-forest-800/5 border border-forest-800/10 rounded-2xl px-4 py-3">
                <div className="flex items-center gap-1.5">
                  <div className="relative">
                    <div className="w-9 h-9 rounded-full bg-gradient-to-br from-rust-400 to-rust-600 flex items-center justify-center text-white font-display font-bold text-sm ring-2 ring-white shrink-0">
                      {currentUser?.name?.[0] || 'Y'}
                    </div>
                    <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-rust-500 rounded-full flex items-center justify-center ring-1 ring-white">
                      <svg className="w-2 h-2 text-white" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/>
                      </svg>
                    </div>
                  </div>
                  {selected.map(c => (
                    <div key={c._id} className="w-9 h-9 rounded-full bg-gradient-to-br from-forest-600 to-forest-800 flex items-center justify-center text-white font-display font-bold text-sm ring-2 ring-white shrink-0">
                      {c.fullName[0]}
                    </div>
                  ))}
                  {Array.from({ length: slotsLeft }).map((_, i) => (
                    <div key={i} className="w-9 h-9 rounded-full bg-sand-100 border-2 border-dashed border-sand-300 shrink-0" />
                  ))}
                </div>
                <div className="text-right shrink-0 ml-3">
                  <p className="font-mono text-xs font-bold text-forest-900">{selected.length + 1}/{MAX_GROUP_MEMBERS}</p>
                  <p className="font-mono text-[10px] text-sand-400">{slotsLeft} slot{slotsLeft !== 1 ? 's' : ''} left</p>
                </div>
              </div>

              <div className="relative">
                <svg className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-sand-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <input type="text" value={search} onChange={e => setSearch(e.target.value)}
                  placeholder="Search connections..."
                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-sand-200 rounded-xl font-body text-sm text-forest-900 placeholder:text-sand-400 outline-none focus:border-forest-700 focus:ring-2 focus:ring-forest-700/10 transition-all" />
              </div>

              <div className="flex flex-col gap-2">
                {filtered.length === 0 && (
                  <p className="font-body text-sm text-sand-400 text-center py-6">No connections found</p>
                )}
                {filtered.map(conn => {
                  const isSelected = !!selected.find(s => s._id === conn._id)
                  const isFull = slotsLeft <= 0 && !isSelected
                  return (
                    <button key={conn._id} type="button" onClick={() => toggle(conn)} disabled={isFull}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl border text-left transition-all duration-150 disabled:opacity-40 disabled:cursor-not-allowed ${
                        isSelected ? 'bg-forest-800/6 border-forest-800/25' : 'bg-white border-sand-200 hover:border-sand-300 hover:bg-sand-50/60'
                      }`}>
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-display font-bold text-sm shrink-0 transition-all ${
                        isSelected ? 'bg-gradient-to-br from-forest-600 to-forest-800' : 'bg-gradient-to-br from-rust-400 to-rust-600'
                      }`}>
                        {conn.fullName[0]}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-body text-sm font-semibold text-forest-900 truncate">{conn.fullName}</p>
                        <p className="font-body text-xs text-forest-600/60 truncate">{conn.university}</p>
                      </div>
                      <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${
                        isSelected ? 'bg-forest-800 border-forest-800' : 'border-sand-300'
                      }`}>
                        {isSelected && (
                          <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/>
                          </svg>
                        )}
                      </div>
                    </button>
                  )
                })}
              </div>

              {slotsLeft <= 0 && (
                <div className="bg-amber-50 border border-amber-100 rounded-xl px-4 py-2.5 flex gap-2 items-center">
                  <svg className="w-4 h-4 text-amber-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <p className="font-body text-[11px] text-amber-700">Group is full — max {MAX_GROUP_MEMBERS} members. Deselect someone to swap.</p>
                </div>
              )}
            </div>
          )}

          {created && (
            <div className="px-6 py-10 flex flex-col items-center text-center">
              <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center mb-4">
                <svg className="w-8 h-8 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h3 className="font-display font-bold text-xl text-forest-900 mb-2">"{groupName.trim()}" created!</h3>
              <p className="font-body text-sm text-forest-600/70">
                {selected.length > 0
                  ? `${selected.map(s => s.fullName.split(' ')[0]).join(', ')} added to the group.`
                  : 'You can add members anytime.'}
              </p>
            </div>
          )}
        </div>

        {!created && (
          <div className="px-6 py-4 border-t border-sand-100 bg-white flex items-center justify-between shrink-0">
            <button onClick={() => step === 1 ? onClose() : setStep(1)}
              className="font-body text-sm text-forest-600/70 hover:text-forest-800 transition-colors px-4 py-2.5 flex items-center gap-1.5">
              {step === 2 && (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16l-4-4m0 0l4-4m-4 4h18" />
                </svg>
              )}
              {step === 1 ? 'Cancel' : 'Back'}
            </button>

            {step === 1 ? (
              <button onClick={handleNext}
                className="flex items-center gap-2 bg-forest-800 hover:bg-rust-500 text-cream font-body text-sm font-semibold px-5 py-2.5 rounded-xl transition-all">
                Next: Add Members
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                </svg>
              </button>
            ) : (
              <button onClick={handleCreate} disabled={loading || selected.length === 0}
                className="flex items-center gap-2 bg-forest-800 hover:bg-rust-500 text-cream font-body text-sm font-semibold px-5 py-2.5 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed">
                {loading ? (
                  <><svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>Creating...</>
                ) : (
                  <><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8h2a2 2 0 012 2v6a2 2 0 01-2 2h-2v4l-4-4H9a1.994 1.994 0 01-1.414-.586m0 0L11 14h4a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2v4l.586-.586z" />
                  </svg>Create Group ({selected.length + 1})</>
                )}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

const REPORT_REASONS = [
  { value: 'harassment', label: 'Harassment or bullying', desc: 'Threatening, intimidating, or abusive messages' },
  { value: 'spam', label: 'Spam or promotional content', desc: 'Unsolicited advertising or repeated messages' },
  { value: 'inappropriateBehaviour', label: 'Inappropriate behaviour', desc: 'Offensive, vulgar, or disrespectful language' },
  { value: 'safetyConcern', label: 'Safety concern', desc: 'Sharing personal info or meeting in unsafe ways' },
  { value: 'fakeProfile', label: 'Suspected fake / bot', desc: "Doesn't seem like a real student" },
]

function ReportModal({ msg, senderName, onClose, onSubmit }) {
  const [reason, setReason] = useState('')
  const [detail, setDetail] = useState('')
  const [loading, setLoading] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async () => {
    if (!reason) { setError('Please select a reason'); return }
    setError('')
    setLoading(true)
    try {
      await onSubmit({
        reason,
        detail,
        msgId: msg._id,
        senderId: msg.senderId
      })
      setSubmitted(true)
    } catch (err) {
      setError(err.message || 'Submission failed')
    } finally {
      setLoading(false)
    }
    setTimeout(() => onClose(), 1800)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-forest-900/60 backdrop-blur-sm"
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="bg-red-50 border-b border-red-100 px-6 py-5 flex items-start justify-between gap-4 shrink-0">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-red-100 flex items-center justify-center shrink-0 mt-0.5">
              <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <div>
              <h2 className="font-display font-bold text-base text-forest-900">Report message</h2>
              <p className="font-body text-xs text-forest-600/70 mt-0.5">From <span className="font-semibold text-forest-800">{senderName}</span></p>
              <div className="mt-2 bg-white border border-red-200 rounded-xl px-3 py-2 max-w-xs">
                <p className="font-body text-xs text-forest-700/80 italic line-clamp-2">"{msg.text}"</p>
              </div>
            </div>
          </div>
          <button onClick={onClose} className="w-7 h-7 rounded-full bg-red-100 hover:bg-red-200 flex items-center justify-center text-red-500 shrink-0 transition-colors">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="px-6 py-5 overflow-y-auto flex-1">
          {submitted ? (
            <div className="flex flex-col items-center text-center py-4">
              <div className="w-14 h-14 rounded-full bg-emerald-100 flex items-center justify-center mb-3">
                <svg className="w-7 h-7 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <p className="font-display font-bold text-base text-forest-900 mb-1">Report submitted</p>
              <p className="font-body text-xs text-forest-600/70">Our team will review this within 24 hours. Thank you for keeping NomadNest safe.</p>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              <div>
                <p className="font-body text-sm font-medium text-forest-800 mb-2.5">Why are you reporting this message?</p>
                <div className="flex flex-col gap-2">
                  {REPORT_REASONS.map(r => (
                    <button key={r.value} type="button" onClick={() => { setReason(r.value); setError('') }}
                      className={`w-full flex items-start gap-3 px-4 py-3 rounded-xl border text-left transition-all duration-150 ${reason === r.value ? 'bg-red-50 border-red-300' : 'bg-white border-sand-200 hover:border-sand-300 hover:bg-sand-50/60'}`}>
                      <div className={`w-4 h-4 rounded-full border-2 shrink-0 mt-0.5 flex items-center justify-center transition-all ${reason === r.value ? 'border-red-500 bg-red-500' : 'border-sand-300'}`}>
                        {reason === r.value && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                      </div>
                      <div>
                        <p className={`font-body text-sm font-medium ${reason === r.value ? 'text-red-700' : 'text-forest-800'}`}>{r.label}</p>
                        <p className="font-body text-[11px] text-forest-600/60 mt-0.5">{r.desc}</p>
                      </div>
                    </button>
                  ))}
                </div>
                {error && <p className="font-body text-xs text-red-500 mt-2">{error}</p>}
              </div>
              <div>
                <label className="font-body text-xs font-medium text-forest-700 mb-1.5 block">Additional details <span className="text-sand-400 font-normal">(optional)</span></label>
                <textarea value={detail} onChange={e => setDetail(e.target.value.slice(0, 300))} placeholder="Describe what happened..." rows={2}
                  className="w-full font-body text-sm text-forest-900 bg-white border border-sand-200 rounded-xl px-4 py-2.5 placeholder:text-sand-400 outline-none resize-none focus:border-red-300 focus:ring-2 focus:ring-red-100 transition-all" />
                <p className="font-mono text-[10px] text-sand-400 text-right mt-0.5">{detail.length}/300</p>
              </div>
              <div className="bg-amber-50 border border-amber-100 rounded-xl px-4 py-3 flex gap-2.5">
                <svg className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="font-body text-[11px] text-amber-700 leading-relaxed">Reports are <span className="font-semibold">anonymous</span>. The sender will not know you reported this message.</p>
              </div>
            </div>
          )}
        </div>
        {!submitted && (
          <div className="px-6 py-4 border-t border-sand-100 flex items-center justify-between bg-sand-50/50 sticky bottom-0">
            <button onClick={onClose} className="font-body text-sm text-forest-600/70 hover:text-forest-800 transition-colors px-4 py-2.5">Cancel</button>
            <button onClick={handleSubmit} disabled={loading}
              className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white font-body text-sm font-semibold px-5 py-2.5 rounded-xl transition-all disabled:opacity-60">
              {loading ? (<><svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>Submitting...</>) : 'Submit Report'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

function DangerConfirmModal({ title, description, confirmLabel, loading, onClose, onConfirm }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-forest-900/60 backdrop-blur-sm"
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden">
        <div className="px-6 py-5 border-b border-red-100 bg-red-50">
          <h2 className="font-display font-bold text-lg text-forest-900">{title}</h2>
          <p className="font-body text-sm text-forest-700/70 mt-1">{description}</p>
        </div>
        <div className="px-6 py-4 flex items-center justify-between gap-3">
          <button onClick={onClose} className="font-body text-sm text-forest-600/70 hover:text-forest-800 transition-colors px-4 py-2.5">
            Cancel
          </button>
          <button onClick={onConfirm} disabled={loading}
            className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white font-body text-sm font-semibold px-5 py-2.5 rounded-xl transition-all disabled:opacity-60">
            {loading ? 'Disbanding...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}

function MessageBubble({ msg, senderName, isLastFromSender, onReport, reported }) {
  const isMe = msg.senderId === 'me'
  const time = formatMessageTime(msg.time)
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef(null)

  useEffect(() => {
    if (!menuOpen) return
    const handler = (e) => { if (!menuRef.current?.contains(e.target)) setMenuOpen(false) }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [menuOpen])

  return (
    <div className={`flex ${isMe ? 'justify-end' : 'justify-start'} mb-1 group`} style={{ marginBottom: isLastFromSender ? '12px' : '2px' }}>
      {!isMe && (
        <div className={`w-7 h-7 rounded-full bg-gradient-to-br from-rust-400 to-rust-600 flex items-center justify-center text-white font-display font-bold text-xs mr-2 shrink-0 self-end mb-0.5 ${isLastFromSender ? 'opacity-100' : 'opacity-0'}`}>
          {senderName?.[0] ?? 'S'}
        </div>
      )}
      <div className={`relative max-w-[72%] flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
        <div className={`relative px-4 py-2.5 rounded-2xl font-body text-sm leading-relaxed select-text ${isMe ? 'bg-forest-800 text-cream rounded-br-sm' : 'bg-white border border-sand-200 text-forest-900 rounded-bl-sm shadow-sm'} ${reported ? 'opacity-50' : ''}`}>
          {reported ? <span className="italic text-sand-400 text-xs">Message reported</span> : msg.text}
        </div>
        <div className={`flex items-center gap-0.5 mt-1 px-1 ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
          <span className="font-mono text-[10px] text-sand-400">{time}</span>
          {isMe && !reported && <ReadReceipt read={msg.read} />}
        </div>
        {!isMe && !reported && (
          <div ref={menuRef} className="absolute -right-8 top-1/2 -translate-y-1/2">
            <button onClick={() => setMenuOpen(v => !v)} className="w-6 h-6 rounded-full bg-sand-100 border border-sand-200 flex items-center justify-center text-sand-500 hover:text-forest-700 opacity-0 group-hover:opacity-100 transition-all">
              <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                <path d="M6 10a2 2 0 11-4 0 2 2 0 014 0zm6 0a2 2 0 11-4 0 2 2 0 014 0zm6 0a2 2 0 11-4 0 2 2 0 014 0z"/>
              </svg>
            </button>
            {menuOpen && (
              <div className="absolute right-0 top-8 z-20 bg-white border border-sand-200 rounded-xl shadow-lg overflow-hidden w-40">
                <button onClick={() => { setMenuOpen(false); onReport(msg) }} className="w-full flex items-center gap-2.5 px-4 py-2.5 text-left hover:bg-red-50 transition-colors">
                  <svg className="w-3.5 h-3.5 text-red-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/>
                  </svg>
                  <span className="font-body text-xs font-medium text-red-600">Report message</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

function ConversationItem({ convo, active, onClick }) {
  const time = formatMessageTime(convo.lastMessageTime)
  return (
    <button onClick={() => onClick(convo)}
      className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-xl text-left transition-all ${active ? 'bg-forest-800/8 border border-forest-800/15' : 'hover:bg-sand-50'}`}>
      <div className="relative shrink-0">
        <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-display font-bold text-sm ${convo.type === 'group' ? 'bg-gradient-to-br from-forest-600 to-forest-800' : 'bg-gradient-to-br from-rust-400 to-rust-600'}`}>
          {convo.type === 'group' ? '👥' : convo.participant?.fullName[0]}
        </div>
        {convo.unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-rust-500 text-white text-[9px] font-mono font-bold rounded-full flex items-center justify-center">{convo.unread}</span>
        )}
        {convo.isNew && !convo.unread && (
          <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-500 rounded-full ring-2 ring-white" />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-0.5">
          <div className="flex items-center gap-1.5 min-w-0">
            <p className="font-body text-sm font-semibold text-forest-900 truncate">
              {convo.type === 'group' ? convo.groupName : convo.participant?.fullName}
            </p>
            {convo.isNew && (
              <span className="font-mono text-[8px] bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded-full shrink-0">New</span>
            )}
          </div>
          <span className="font-mono text-[10px] text-sand-400 shrink-0 ml-2">{time}</span>
        </div>
        <p className="font-body text-xs text-forest-600/60 truncate">{convo.lastMessage}</p>
        {convo.type === 'group' && (
          <p className="font-mono text-[10px] text-sand-400">{convo.participants} members</p>
        )}
      </div>
    </button>
  )
}

export default function MessagesSection({ openConversationId }) {
  const { user, token } = useAuth()
  const [conversations, setConversations] = useState([])
  const [activeConvo, setActiveConvo] = useState(null)
  const [message, setMessage] = useState('')
  const [messages, setMessages] = useState([])
  const [isTyping] = useState(false)
  const [reportMsg, setReportMsg] = useState(null)
  const [reportedIds, setReportedIds] = useState(new Set())
  const [createGroupOpen, setCreateGroupOpen] = useState(false)
  const [showGroupInfo, setShowGroupInfo] = useState(false)
  const [connections, setConnections] = useState([])
  const [deletingGroup, setDeletingGroup] = useState(false)
  const [confirmDeleteGroup, setConfirmDeleteGroup] = useState(false)
  const bottomRef = useRef(null)

  const getChatId = useCallback((value) => {
    if (!value) return null
    if (typeof value === 'string') return value
    return value._id || value.toString?.() || null
  }, [])

  const normalizeConversation = useCallback((chat) => {
    const participants = chat.participants || []
    const otherParticipant = participants.find((p) => p._id !== user?._id)
    return {
      _id: chat._id,
      type: chat.isGroup ? 'group' : 'direct',
      participant: otherParticipant ? { fullName: otherParticipant.name } : null,
      groupName: chat.groupName,
      participants: participants.length,
      members: participants.filter((p) => p._id !== user?._id).map((p) => ({
        _id: p._id,
        fullName: p.name,
        university: p.university || '',
      })),
      isAdmin: chat.groupAdmin === user?._id,
      lastMessage: chat.lastMessage?.content || (chat.lastMessage?.type === 'image' ? 'Image' : 'No messages yet'),
      lastMessageTime: chat.lastMessage?.createdAt || chat.lastMessageAt || chat.updatedAt,
      unread: 0,
    }
  }, [user?._id])

  const normalizeMessage = useCallback((msg) => ({
    _id: msg._id,
    senderId: msg.senderId?._id === user?._id ? 'me' : msg.senderId?._id,
    text: msg.type === 'image' ? '[Image]' : msg.content,
    time: msg.createdAt || msg.updatedAt,
    read: Array.isArray(msg.readBy) ? msg.readBy.length > 1 : false,
  }), [user?._id])

  const updateConversationPreview = useCallback((chatId, normalizedMsg) => {
    if (!chatId || !normalizedMsg) return

    setConversations((prev) => {
      const nextConversations = prev.map((convo) => (
        convo._id === chatId
          ? {
              ...convo,
              lastMessage: normalizedMsg.text,
              lastMessageTime: normalizedMsg.time,
              unread: normalizedMsg.senderId === 'me' || convo._id === activeConvo?._id ? 0 : (convo.unread || 0) + 1,
              isNew: false,
            }
          : convo
      ))

      return nextConversations.sort((a, b) => new Date(b.lastMessageTime || 0) - new Date(a.lastMessageTime || 0))
    })

    setActiveConvo((prev) => (
      prev?._id === chatId
        ? {
            ...prev,
            lastMessage: normalizedMsg.text,
            lastMessageTime: normalizedMsg.time,
            unread: 0,
            isNew: false,
          }
        : prev
    ))
  }, [activeConvo?._id])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isTyping])

  useEffect(() => {
    const loadChats = async () => {
      try {
        const [chatsRes, connectionsRes] = await Promise.all([
          messageAPI.getChats(),
          connectionAPI.getAll(),
        ])
        const chatList = (chatsRes?.data || []).map(normalizeConversation)
        const connectionList = (connectionsRes?.data || []).map((c) => {
          const isSender = c.senderId?._id === user?._id
          const person = isSender ? c.receiverId : c.senderId
          return { _id: person?._id, fullName: person?.name || 'Unknown', university: person?.university || '' }
        })
        setConversations(chatList)
        setConnections(connectionList)
        if (openConversationId) {
          const targetConversation = chatList.find((chat) => chat._id === openConversationId)
          setActiveConvo(targetConversation || chatList[0] || null)
        } else if (chatList.length) {
          setActiveConvo(chatList[0])
        } else {
          setActiveConvo(null)
        }
      } catch {
        setConversations([])
        setActiveConvo(null)
      }
    }
    if (user?._id) loadChats()
  }, [normalizeConversation, openConversationId, user?._id])

  useEffect(() => {
    if (!openConversationId || conversations.length === 0) return
    const targetConversation = conversations.find((chat) => chat._id === openConversationId)
    if (targetConversation) {
      setActiveConvo(targetConversation)
      setShowGroupInfo(false)
    }
  }, [conversations, openConversationId])

  useEffect(() => {
    const loadMessages = async () => {
      if (!activeConvo?._id) return
      try {
        const response = await messageAPI.getMessages(activeConvo._id)
        setMessages((response?.data || []).map(normalizeMessage))
      } catch {
        setMessages([])
      }
    }
    loadMessages()
  }, [activeConvo?._id, normalizeMessage])

  useEffect(() => {
    if (!token) return
    const socket = connectSocket(token)
    const onNewMessage = (incomingMessage) => {
      const incomingChatId = getChatId(incomingMessage.chatId)
      const normalizedMsg = normalizeMessage(incomingMessage)

      updateConversationPreview(incomingChatId, normalizedMsg)
      emitDataChanged({ scope: 'messages' })

      if (incomingChatId !== activeConvo?._id) return
      setMessages((prev) => (
        prev.some((msg) => msg._id === normalizedMsg._id) ? prev : [...prev, normalizedMsg]
      ))
    }
    const onGroupCreated = (chat) => {
      const normalizedChat = normalizeConversation(chat)
      normalizedChat.isNew = true
      setConversations((prev) => {
        const exists = prev.some((convo) => convo._id === normalizedChat._id)
        if (exists) {
          return prev.map((convo) => convo._id === normalizedChat._id ? { ...convo, ...normalizedChat, isNew: convo.isNew || normalizedChat.isNew } : convo)
        }
        return [normalizedChat, ...prev]
      })
      if (openConversationId && normalizedChat._id === openConversationId) {
        setActiveConvo(normalizedChat)
      }
      emitDataChanged({ scope: 'messages' })
    }
    const onGroupDeleted = ({ chatId }) => {
      setConversations((prev) => prev.filter((convo) => convo._id !== chatId))
      setActiveConvo((prev) => prev?._id === chatId ? null : prev)
      setMessages((prev) => (activeConvo?._id === chatId ? [] : prev))
      setShowGroupInfo(false)
      emitDataChanged({ scope: 'messages' })
    }
    socket.on('new_message', onNewMessage)
    socket.on('group_created', onGroupCreated)
    socket.on('group_deleted', onGroupDeleted)
    return () => {
      socket.off('new_message', onNewMessage)
      socket.off('group_created', onGroupCreated)
      socket.off('group_deleted', onGroupDeleted)
    }
  }, [activeConvo?._id, getChatId, normalizeConversation, normalizeMessage, openConversationId, token, updateConversationPreview])

  useEffect(() => {
    const socket = getSocket()
    if (!socket || !activeConvo?._id) return
    socket.emit('join_chat', activeConvo._id)
    return () => {
      socket.emit('leave_chat', activeConvo._id)
    }
  }, [activeConvo?._id])

  const handleSelect = (convo) => {
    setActiveConvo(convo)
    setShowGroupInfo(false)
  }

  const handleSend = async () => {
    if (!message.trim()) return
    const pendingMessage = message.trim()
    setMessage('')
    try {
      const response = await messageAPI.sendMessage(activeConvo._id, pendingMessage)
      const normalizedMsg = normalizeMessage(response?.data)
      setMessages((prev) => (
        prev.some((msg) => msg._id === normalizedMsg._id) ? prev : [...prev, normalizedMsg]
      ))
      updateConversationPreview(activeConvo._id, normalizedMsg)
      emitDataChanged({ scope: 'messages' })
    } catch {
      setMessage(pendingMessage)
    }
  }

  const handleReportSubmit = useCallback(async ({reason, detail, msgId, senderId}) => {
    try {
      await safetyAPI.report(senderId, {
        reason,
        description: detail || `Reported message ID: ${msgId}`
      })
      setReportedIds(prev => new Set([...prev, msgId]))
    } catch (err) {
    alert('Failed to submit report: ' + (err.message || 'Unknown error'))
    console.error('Report failed:', err)
      // TODO: Show user error toast/alert
    }
  }, [])

  const handleGroupCreated = async ({ groupName, participantIds, selectedMembers }) => {
    try {
      const response = await messageAPI.createGroup({ groupName, participantIds, tripId: null })
      const newGroup = normalizeConversation({
        ...response?.data,
        participants: [
          { _id: user?._id, name: user?.name },
          ...selectedMembers.map((m) => ({ _id: m._id, name: m.fullName, university: m.university })),
        ],
        isGroup: true,
        groupName,
        lastMessageAt: new Date().toISOString(),
      })
      newGroup.isNew = true
      setConversations(prev => [newGroup, ...prev])
      setActiveConvo(newGroup)
      setMessages([])
      emitDataChanged({ scope: 'messages' })
      return newGroup
    } catch {
      return null
    }
  }

  const handleDeleteGroup = async () => {
    if (!activeConvo?._id || activeConvo.type !== 'group' || !activeConvo.isAdmin) return
    setDeletingGroup(true)
    try {
      await messageAPI.deleteGroup(activeConvo._id)
      setConversations((prev) => prev.filter((convo) => convo._id !== activeConvo._id))
      setActiveConvo(null)
      setMessages([])
      setShowGroupInfo(false)
      setConfirmDeleteGroup(false)
      emitDataChanged({ scope: 'messages' })
    } catch (err) {
      alert(err.message || 'Could not disband the group chat')
    } finally {
      setDeletingGroup(false)
    }
  }

  const getSenderName = (senderId) => {
    if (senderId === 'me') return null
    if (activeConvo?.type === 'direct') return activeConvo.participant?.fullName
    const conn = connections.find(c => c._id === senderId)
    return conn?.fullName ?? 'Member'
  }

  return (
    <div className="flex gap-0 h-[calc(100vh-10rem)] bg-white border border-sand-200 rounded-2xl overflow-hidden">
      <div className="w-72 border-r border-sand-200 flex flex-col shrink-0">
        <div className="p-3 border-b border-sand-200 flex flex-col gap-2">
          <div className="relative">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-sand-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input type="text" placeholder="Search messages..."
              className="w-full pl-9 pr-4 py-2 bg-sand-50 border border-sand-200 rounded-xl font-body text-xs text-forest-900 placeholder:text-sand-400 outline-none focus:border-forest-700 transition-all" />
          </div>

          <button onClick={() => setCreateGroupOpen(true)}
            className="w-full flex items-center justify-center gap-2 bg-forest-800 hover:bg-rust-500 text-cream font-body text-xs font-semibold py-2 px-3 rounded-xl transition-all duration-200">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8h2a2 2 0 012 2v6a2 2 0 01-2 2h-2v4l-4-4H9a1.994 1.994 0 01-1.414-.586m0 0L11 14h4a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2v4l.586-.586z" />
            </svg>
            New Group Chat
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-2">
          {conversations.map(convo => (
            <ConversationItem key={convo._id} convo={convo} active={activeConvo?._id === convo._id} onClick={handleSelect} />
          ))}
          <div className="px-4 py-6 text-center">
            <p className="font-body text-xs text-sand-400">Only connected students appear here</p>
          </div>
        </div>
      </div>

      {activeConvo ? (
        <div className="flex-1 flex flex-col min-w-0">
          <div className="h-16 border-b border-sand-200 px-5 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <div className={`w-9 h-9 rounded-full flex items-center justify-center text-white font-display font-bold text-sm ${activeConvo.type === 'group' ? 'bg-gradient-to-br from-forest-600 to-forest-800' : 'bg-gradient-to-br from-rust-400 to-rust-600'}`}>
                {activeConvo.type === 'group' ? '👥' : activeConvo.participant?.fullName[0]}
              </div>
              <div>
                <p className="font-body text-sm font-semibold text-forest-900">
                  {activeConvo.type === 'group' ? activeConvo.groupName : activeConvo.participant?.fullName}
                </p>
                {activeConvo.type !== 'group' && <p className="font-mono text-[10px] text-emerald-500">● Online</p>}
                {activeConvo.type === 'group' && (
                  <p className="font-mono text-[10px] text-sand-400">
                    {activeConvo.participants} members
                    {activeConvo.isAdmin && <span className="text-rust-500"> · you're the admin</span>}
                  </p>
                )}
              </div>
            </div>

            {activeConvo.type === 'group' && (
              <button
                onClick={() => setShowGroupInfo(v => !v)}
                className={`flex items-center gap-1.5 font-body text-xs font-medium px-3 py-1.5 rounded-full border transition-all ${
                  showGroupInfo
                    ? 'bg-forest-800 border-forest-800 text-cream'
                    : 'bg-sand-50 border-sand-200 text-forest-700 hover:border-forest-700/40'
                }`}
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                Group Info
              </button>
            )}
          </div>

          {activeConvo.type === 'group' && showGroupInfo && (
            <div className="border-b border-sand-200 bg-sand-50/60 px-5 py-4 shrink-0">
              <div className="flex items-start justify-between gap-4 mb-3">
                <div>
                  <p className="font-display font-bold text-base text-forest-900">{activeConvo.groupName}</p>
                  <p className="font-mono text-[10px] text-sand-400 mt-0.5">
                    Created {new Date(activeConvo.lastMessageTime).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </p>
                </div>
                <span className="font-mono text-[10px] bg-rust-50 text-rust-600 border border-rust-200 px-2 py-1 rounded-full shrink-0">
                  {activeConvo.participants} / 4 members
                </span>
              </div>

              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2.5 bg-rust-50 border border-rust-200/60 rounded-xl px-3 py-2">
                  <div className="w-7 h-7 rounded-full bg-gradient-to-br from-rust-400 to-rust-600 flex items-center justify-center text-white font-display font-bold text-xs shrink-0">{user?.name?.[0] || 'Y'}</div>
                  <div className="flex-1 min-w-0">
                    <p className="font-body text-xs font-semibold text-forest-900">{user?.name || 'You'}</p>
                    <p className="font-mono text-[9px] text-forest-600/60">That's you</p>
                  </div>
                  <span className="font-mono text-[9px] bg-rust-500 text-white px-2 py-0.5 rounded-full shrink-0">👑 admin</span>
                </div>

                {(activeConvo.members || activeConvo.memberDetails || []).map(member => (
                  <div key={member._id} className="flex items-center gap-2.5 bg-white border border-sand-200 rounded-xl px-3 py-2">
                    <div className="w-7 h-7 rounded-full bg-gradient-to-br from-forest-600 to-forest-800 flex items-center justify-center text-white font-display font-bold text-xs shrink-0">
                      {member.fullName[0]}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-body text-xs font-semibold text-forest-900 truncate">{member.fullName}</p>
                      <p className="font-body text-[10px] text-forest-600/60 truncate">{member.university}</p>
                    </div>
                    <span className="font-mono text-[9px] text-sand-400 shrink-0">member</span>
                  </div>
                ))}
              </div>

              {activeConvo.isAdmin && (
                <div className="mt-4 pt-4 border-t border-sand-200 flex justify-end">
                  <button
                    onClick={() => setConfirmDeleteGroup(true)}
                    className="font-body text-xs font-semibold px-4 py-2 rounded-xl border border-red-200 bg-red-50 text-red-600 hover:bg-red-100 transition-all"
                  >
                    Disband Group
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="flex-1 overflow-y-auto px-5 py-4 bg-sand-50/40">
            {messages.length === 0 && activeConvo.isNew && (
              <div className="flex flex-col items-center justify-center h-full text-center gap-3 py-10">
                <div className="w-14 h-14 rounded-2xl bg-forest-800/8 flex items-center justify-center text-2xl">👥</div>
                <p className="font-display font-bold text-base text-forest-800">"{activeConvo.groupName}" is ready!</p>
                <p className="font-body text-xs text-sand-500 max-w-xs">You're the admin. Say hi to kick things off!</p>
              </div>
            )}
            {messages.map((msg, i) => {
              const isLastFromSender = i === messages.length - 1 || messages[i + 1]?.senderId !== msg.senderId
              return (
                <MessageBubble key={msg._id} msg={msg} senderName={getSenderName(msg.senderId)}
                  isLastFromSender={isLastFromSender} onReport={setReportMsg} reported={reportedIds.has(msg._id)} />
              )
            })}
            {isTyping && (
              <div className="flex items-center gap-2 mb-3">
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-rust-400 to-rust-600 flex items-center justify-center text-white text-xs font-bold mr-2">
                  {activeConvo.participant?.fullName[0] ?? 'S'}
                </div>
                <div className="bg-white border border-sand-200 rounded-2xl rounded-bl-sm px-4 py-3 shadow-sm flex gap-1 items-center">
                  {[0, 1, 2].map(i => <span key={i} className="w-1.5 h-1.5 bg-sand-400 rounded-full animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />)}
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <div className="px-5 py-1.5 border-t border-sand-100 bg-white flex items-center gap-3">
            <div className="flex items-center gap-1 text-sand-400">
              <span className="inline-flex items-center">
                <svg className="w-3 h-3 -mr-1.5 text-black/80" viewBox="0 0 16 16" fill="none"><path d="M2 8.5L6 12.5L14 4.5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
                <svg className="w-3 h-3 text-black/80" viewBox="0 0 16 16" fill="none"><path d="M5 8.5L9 12.5L17 4.5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </span>
              <span className="font-mono text-[9px]">Sent</span>
            </div>
            <div className="flex items-center gap-1 text-sand-400">
              <span className="inline-flex items-center">
                <svg className="w-3 h-3 -mr-1.5 text-blue-400" viewBox="0 0 16 16" fill="none"><path d="M2 8.5L6 12.5L14 4.5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
                <svg className="w-3 h-3 text-blue-400" viewBox="0 0 16 16" fill="none"><path d="M5 8.5L9 12.5L17 4.5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </span>
              <span className="font-mono text-[9px]">Read</span>
            </div>
            <span className="font-mono text-[9px] text-sand-300 ml-auto">Hover a message to report it</span>
          </div>

          <div className="border-t border-sand-200 px-4 py-3 flex items-center gap-3 bg-white shrink-0">
            <button className="text-sand-400 hover:text-forest-700 transition-colors shrink-0">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
              </svg>
            </button>
            <input type="text" placeholder="Type a message..." value={message}
              onChange={e => setMessage(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleSend()}
              className="flex-1 bg-sand-50 border border-sand-200 rounded-xl px-4 py-2.5 font-body text-sm text-forest-900 placeholder:text-sand-400 outline-none focus:border-forest-700 focus:ring-2 focus:ring-forest-700/10 transition-all" />
            <button onClick={handleSend} disabled={!message.trim()}
              className="w-9 h-9 bg-forest-800 text-cream rounded-xl flex items-center justify-center hover:bg-rust-500 transition-all disabled:opacity-40 disabled:cursor-not-allowed shrink-0">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            </button>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center bg-sand-50/40">
          <div className="text-center">
            <span className="text-4xl block mb-3">💬</span>
            <p className="font-display font-bold text-lg text-forest-800">Select a conversation</p>
          </div>
        </div>
      )}

      {createGroupOpen && (
        <CreateGroupModal
          onClose={() => setCreateGroupOpen(false)}
          onCreate={handleGroupCreated}
          connections={connections}
          currentUser={user}
        />
      )}

      {reportMsg && (
        <ReportModal msg={reportMsg} senderName={getSenderName(reportMsg.senderId)}
          onClose={() => setReportMsg(null)} onSubmit={handleReportSubmit} />
      )}

      {confirmDeleteGroup && activeConvo?.type === 'group' && (
        <DangerConfirmModal
          title="Disband group chat?"
          description={`This will permanently delete "${activeConvo.groupName}" and all its messages for every member.`}
          confirmLabel="Disband Group"
          loading={deletingGroup}
          onClose={() => !deletingGroup && setConfirmDeleteGroup(false)}
          onConfirm={handleDeleteGroup}
        />
      )}
    </div>
  )
}
