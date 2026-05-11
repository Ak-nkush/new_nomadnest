import { useEffect, useRef, useState } from 'react'
import { BADGE_CONFIG, VERIFICATION_CONFIG } from '../../utils/dashboardMeta'
import { connectionAPI, reviewAPI, tripAPI, userAPI } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { emitDataChanged, onDataChanged } from '../../utils/dataSync'
import PendingReviews from './PendingReviews'

// ─── Reusable small field ─────────────────────────────────────────────────────
function Field({ label, id, type = 'text', placeholder, value, onChange, hint, required, icon, error }) {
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
          className={`w-full font-body text-sm text-forest-900 bg-white border rounded-xl py-3 placeholder:text-sand-400 outline-none focus:border-forest-700 focus:ring-2 focus:ring-forest-700/10 transition-all ${icon ? 'pl-11 pr-4' : 'px-4'} ${error ? 'border-red-300' : 'border-sand-200'}`} />
      </div>
      {error && <p className="font-body text-xs text-red-500">{error}</p>}
      {hint && !error && <p className="font-body text-xs text-forest-600/60">{hint}</p>}
    </div>
  )
}

// ─── Edit Panel ───────────────────────────────────────────────────────────────
function EditPanel({ onClose, profile, onProfileUpdated }) {
  const [tab, setTab] = useState('profile')   // 'profile' | 'emergency' | 'verification'
  const [loading, setLoading] = useState(false)
  const [saved, setSaved] = useState(false)
  const fileRef = useRef()
  const docRef = useRef()

  const [form, setForm] = useState({
    fullName: profile.fullName || '',
    university: profile.university || '',
    course: profile.course || '',
    yearOfStudy: profile.yearOfStudy || '',
    profilePhoto: profile.profilePhoto || '',
    bio: profile.bio || '',
    linkedInUrl: profile.linkedInUrl || '',
    emergencyContactName: profile.emergencyContactName || '',
    emergencyContactPhone: profile.emergencyContactPhone || '',
    emergencyContactEmail: profile.emergencyContactEmail || '',
    emergencyContactRelation: profile.emergencyContactRelation || '',
    documentType: '',
    documentPhotoFile: null,
    documentPhotoName: '',
  })
  const [errors, setErrors] = useState({})

  const set = (field) => (e) => {
    setForm(f => ({ ...f, [field]: e.target.value }))
    setErrors(er => ({ ...er, [field]: '' }))
  }

  const handlePhoto = (e) => {
    const file = e.target.files[0]
    if (!file) return
    if (file.size > 5 * 1024 * 1024) { setErrors(er => ({ ...er, profilePhoto: 'Max 5MB' })); return }
    setForm(f => ({ ...f, profilePhoto: URL.createObjectURL(file) }))
  }

  const handleDocFile = (e) => {
    const file = e.target.files[0]
    if (!file) return
    setForm(f => ({ ...f, documentPhotoFile: file, documentPhotoName: file.name }))
  }

  const validate = () => {
    const e = {}
    if (tab === 'emergency') {
      if (!form.emergencyContactName.trim()) e.emergencyContactName = 'Required'
      if (!form.emergencyContactPhone.trim()) e.emergencyContactPhone = 'Required'
      if (!form.emergencyContactEmail.includes('@')) e.emergencyContactEmail = 'Valid email required'
      if (!form.emergencyContactRelation) e.emergencyContactRelation = 'Select a relationship'
    }
    if (tab === 'verification') {
      if (!form.documentType) e.documentType = 'Select document type'
      if (!form.documentPhotoFile) e.documentPhoto = 'Upload your document'
    }
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSave = async () => {
    if (!validate()) return
    setLoading(true)
    try {
      if (tab === 'profile') {
        const updateRes = await userAPI.updateProfile({
          name: form.fullName,
          university: form.university,
          course: form.course,
          yearOfStudy: form.yearOfStudy,
          bio: form.bio,
          linkedIn: form.linkedInUrl,
        })
        let updatedUser = updateRes?.data

        if (fileRef.current?.files?.[0]) {
          const photoData = new FormData()
          photoData.append('photo', fileRef.current.files[0])
          const photoRes = await userAPI.uploadPhoto(photoData)
          updatedUser = photoRes?.data || updatedUser
        }
        onProfileUpdated?.(updatedUser)
      }

      if (tab === 'emergency') {
        const updateRes = await userAPI.updateProfile({
          emergencyContact: {
            name: form.emergencyContactName,
            phone: form.emergencyContactPhone,
            email: form.emergencyContactEmail,
            relation: form.emergencyContactRelation,
          },
        })
        onProfileUpdated?.(updateRes?.data)
      }

      if (tab === 'verification' && form.documentPhotoFile) {
        const docData = new FormData()
        docData.append('studentId', form.documentPhotoFile)
        const docRes = await userAPI.uploadStudentId(docData)
        onProfileUpdated?.(docRes?.data)
      }
    } catch (err) {
      setErrors((prev) => ({ ...prev, global: err.message || 'Could not save changes' }))
      setLoading(false)
      return
    }
    setLoading(false)
    setSaved(true)
    setTimeout(() => { setSaved(false); onClose() }, 1400) // UX delay, API awaited
  }

  const TABS = [
    { id: 'profile', label: 'Profile Info', icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
      </svg>
    )},
    { id: 'verification', label: 'Student ID', icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
      </svg>
    )},
    { id: 'emergency', label: 'Emergency', icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 9v2m0 4h.01M10.29 3.86l-7.4 12.83A1.5 1.5 0 004.2 19h15.6a1.5 1.5 0 001.3-2.31l-7.4-12.83a1.5 1.5 0 00-2.6 0z" />
      </svg>
    )},
  ]

  return (
    <div className="bg-white border border-sand-200 rounded-2xl overflow-hidden">
      {/* Edit header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-sand-100 bg-forest-800/3">
        <div className="flex items-center gap-2">
          <svg className="w-4 h-4 text-forest-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
          </svg>
          <h3 className="font-display font-bold text-base text-forest-900">Edit Profile</h3>
        </div>
        <button onClick={onClose} className="w-7 h-7 rounded-full bg-sand-100 hover:bg-sand-200 flex items-center justify-center text-forest-600 transition-colors">
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Tab bar */}
      <div className="flex border-b border-sand-100 bg-sand-50/40">
        {TABS.map(t => (
          <button key={t.id} onClick={() => { setTab(t.id); setErrors({}) }}
            className={`flex-1 flex items-center justify-center gap-1.5 py-3 font-body text-xs font-medium transition-all border-b-2 ${
              tab === t.id ? 'border-forest-800 text-forest-900 bg-white' : 'border-transparent text-forest-600/60 hover:text-forest-800'
            }`}>
            {t.icon}
            <span className="hidden sm:inline">{t.label}</span>
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="px-6 py-5">
        {errors.global && (
          <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-2 mb-4">
            <p className="font-body text-xs text-red-600">{errors.global}</p>
          </div>
        )}

        {/* ── Profile Info ── */}
        {tab === 'profile' && (
          <div className="flex flex-col gap-5">

            {/* Basic info */}
            <div className="flex flex-col gap-3">
              <p className="font-body text-sm font-medium text-forest-800">Basic Information</p>
              <Field label="Full Name" id="fullName" placeholder="Your full name" required
                value={form.fullName} onChange={set('fullName')} error={errors.fullName}
                icon={<svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>} />
              <Field label="University / College" id="university" placeholder="e.g. VIT Vellore"
                value={form.university} onChange={set('university')}
                icon={<svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 14l9-5-9-5-9 5 9 5z"/><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z"/></svg>} />
              <div className="grid grid-cols-2 gap-3">
                <Field label="Course" id="course" placeholder="e.g. B.Tech CS"
                  value={form.course} onChange={set('course')} />
                <div className="flex flex-col gap-1.5">
                  <label className="font-body text-sm font-medium text-forest-800">Year of Study</label>
                  <select value={form.yearOfStudy} onChange={set('yearOfStudy')}
                    className="w-full font-body text-sm text-forest-900 bg-white border border-sand-200 rounded-xl px-4 py-3 outline-none focus:border-forest-700 focus:ring-2 focus:ring-forest-700/10 transition-all">
                    <option value="">Select year</option>
                    {['1st','2nd','3rd','4th','5th','Postgraduate'].map(y => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="h-px bg-sand-100" />

            {/* Photo */}
            <div>
              <p className="font-body text-sm font-medium text-forest-800 mb-3">Profile Photo <span className="text-sand-400 font-normal text-xs">(+10 pts)</span></p>
              <div className="flex items-center gap-4">
                <div onClick={() => fileRef.current?.click()}
                  className="w-16 h-16 rounded-2xl bg-sand-100 border-2 border-dashed border-sand-300 flex items-center justify-center cursor-pointer hover:border-forest-700 hover:bg-sand-50 transition-all overflow-hidden relative group shrink-0">
                  {form.profilePhoto
                    ? <><img src={form.profilePhoto} alt="Profile" className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"/><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
                        </div></>
                    : <svg className="w-6 h-6 text-sand-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>
                  }
                </div>
                <div>
                  <button type="button" onClick={() => fileRef.current?.click()}
                    className="font-body text-sm font-medium text-forest-800 border border-forest-800/20 px-4 py-2 rounded-lg hover:bg-forest-800 hover:text-cream transition-all">
                    {form.profilePhoto ? 'Change photo' : 'Upload photo'}
                  </button>
                  <p className="font-body text-xs text-sand-400 mt-1">JPG, PNG · Max 5MB</p>
                  {errors.profilePhoto && <p className="font-body text-xs text-red-500 mt-0.5">{errors.profilePhoto}</p>}
                </div>
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handlePhoto} />
              </div>
            </div>

            {/* Bio */}
            <div className="flex flex-col gap-1.5">
              <label className="font-body text-sm font-medium text-forest-800">Bio <span className="text-sand-400 font-normal text-xs">(optional)</span></label>
              <textarea rows={3} placeholder="Tell travel companions about yourself..."
                value={form.bio} onChange={e => setForm(f => ({ ...f, bio: e.target.value.slice(0, 500) }))}
                className="w-full font-body text-sm text-forest-900 bg-white border border-sand-200 rounded-xl px-4 py-3 placeholder:text-sand-400 outline-none focus:border-forest-700 focus:ring-2 focus:ring-forest-700/10 transition-all resize-none" />
              <p className="font-mono text-[10px] text-sand-400 text-right">{form.bio.length}/500</p>
            </div>

            {/* LinkedIn */}
            <Field label="LinkedIn Profile" id="linkedin" placeholder="https://linkedin.com/in/yourname"
              value={form.linkedInUrl} onChange={set('linkedInUrl')}
              hint="Optional — adds 10 pts to Trust Score"
              icon={<svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>}
            />
          </div>
        )}

        {/* ── Student Verification ── */}
        {tab === 'verification' && (
          <div className="flex flex-col gap-4">
            <div className="bg-forest-800/5 border border-forest-800/15 rounded-xl px-4 py-3 flex gap-3">
              <svg className="w-4 h-4 text-forest-700 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/>
              </svg>
              <p className="font-body text-xs text-forest-700/80 leading-relaxed">Document stored securely, reviewed by admin, deleted after verification. Unlocks <span className="font-semibold">Gold badge</span> and boosts match visibility.</p>
            </div>

            {/* Doc type */}
            <div>
              <label className="font-body text-sm font-medium text-forest-800 mb-2 block">Document Type <span className="text-rust-500">*</span></label>
              <div className="grid grid-cols-2 gap-2">
                {[{value:'studentId',label:'Student ID Card'},{value:'abcId',label:'ABC ID'},{value:'enrollmentLetter',label:'Enrollment Letter'},{value:'libraryCard',label:'Library Card'}].map(d => (
                  <button key={d.value} type="button" onClick={() => { setForm(f => ({ ...f, documentType: d.value })); setErrors(er => ({ ...er, documentType: '' })) }}
                    className={`font-body text-xs px-3 py-2.5 rounded-xl border text-left transition-all ${form.documentType === d.value ? 'bg-forest-800 border-forest-800 text-cream' : 'bg-white border-sand-200 text-forest-700 hover:border-forest-700'}`}>
                    {d.label}
                  </button>
                ))}
              </div>
              {errors.documentType && <p className="font-body text-xs text-red-500 mt-1">{errors.documentType}</p>}
            </div>

            {/* Upload */}
            <div>
              <label className="font-body text-sm font-medium text-forest-800 mb-2 block">Upload Document <span className="text-rust-500">*</span></label>
              <div onClick={() => docRef.current?.click()}
                className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all ${form.documentPhotoFile ? 'border-emerald-400 bg-emerald-50' : 'border-sand-300 bg-sand-50 hover:border-forest-700 hover:bg-white'}`}>
                {form.documentPhotoFile ? (
                  <div className="flex flex-col items-center gap-2">
                    <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center">
                      <svg className="w-5 h-5 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7"/></svg>
                    </div>
                    <p className="font-body text-sm font-semibold text-emerald-700">{form.documentPhotoName}</p>
                    <p className="font-body text-xs text-emerald-600">Click to change</p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-2">
                    <svg className="w-8 h-8 text-sand-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"/></svg>
                    <p className="font-body text-sm font-semibold text-forest-800">Click to upload</p>
                    <p className="font-body text-xs text-sand-400">JPG, PNG, PDF · Max 10MB</p>
                  </div>
                )}
              </div>
              {errors.documentPhoto && <p className="font-body text-xs text-red-500 mt-1.5">{errors.documentPhoto}</p>}
              <input ref={docRef} type="file" accept="image/*,.pdf" className="hidden" onChange={handleDocFile} />
            </div>
          </div>
        )}

        {/* ── Emergency Contact ── */}
        {tab === 'emergency' && (
          <div className="flex flex-col gap-4">
            <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex gap-3">
              <span className="text-xl shrink-0">🆘</span>
              <p className="font-body text-xs text-amber-700/80 leading-relaxed">
                This contact is used for trip safety alerts. It is never shown publicly.
              </p>
            </div>
            <Field label="Contact Name" id="ecName" required value={form.emergencyContactName} onChange={set('emergencyContactName')} error={errors.emergencyContactName} />
            <Field label="Phone" id="ecPhone" required value={form.emergencyContactPhone} onChange={set('emergencyContactPhone')} error={errors.emergencyContactPhone} />
            <Field label="Email" id="ecEmail" type="email" required value={form.emergencyContactEmail} onChange={set('emergencyContactEmail')} error={errors.emergencyContactEmail} />
            <div className="flex flex-col gap-1.5">
              <label className="font-body text-sm font-medium text-forest-800">Relationship</label>
              <select value={form.emergencyContactRelation} onChange={set('emergencyContactRelation')}
                className={`w-full font-body text-sm text-forest-900 bg-white border rounded-xl px-4 py-3 outline-none focus:border-forest-700 focus:ring-2 focus:ring-forest-700/10 transition-all ${errors.emergencyContactRelation ? 'border-red-300' : 'border-sand-200'}`}>
                <option value="">Select relationship</option>
                {['Father','Mother','Sibling','Guardian','Friend','Other'].map(r => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
              {errors.emergencyContactRelation && <p className="font-body text-xs text-red-500">{errors.emergencyContactRelation}</p>}
            </div>
          </div>
        )}
      </div>

      {/* Save footer */}
      <div className="px-6 py-4 border-t border-sand-100 bg-sand-50/40 flex items-center justify-between gap-3">
        <button onClick={onClose} className="font-body text-sm text-forest-600/70 hover:text-forest-800 transition-colors px-4 py-2.5">
          Cancel
        </button>
        <button onClick={handleSave} disabled={loading || saved}
          className={`flex items-center gap-2 font-body text-sm font-semibold px-6 py-2.5 rounded-xl transition-all disabled:opacity-70 ${saved ? 'bg-emerald-500 text-white' : 'bg-forest-800 hover:bg-rust-500 text-cream'}`}>
          {saved ? (
            <><svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/></svg>Saved!</>
          ) : loading ? (
            <><svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>Saving...</>
          ) : (
            <><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7"/></svg>Save Changes</>
          )}
        </button>
      </div>
    </div>
  )
}

// ─── Main ProfileSection ──────────────────────────────────────────────────────
export default function ProfileSection({ onNavigate }) {
  const { user, setUser } = useAuth()
  const [editOpen, setEditOpen] = useState(false)
  const [trustScore, setTrustScore] = useState(0)
  const [trustBadgeKey, setTrustBadgeKey] = useState('buildingTrust')
  const [counts, setCounts] = useState({ trips: 0, connections: 0, reviews: 0 })

  useEffect(() => {
    let mounted = true

    const loadProfileStats = async () => {
      if (!user?._id) return
      try {
        const [trustRes, tripsRes, connectionsRes, reviewsRes] = await Promise.all([
          reviewAPI.getMyTrustScore(),
          tripAPI.getAll(),
          connectionAPI.getAll(),
          reviewAPI.getForUser(user._id),
        ])

        if (!mounted) return

        const trips = Array.isArray(tripsRes?.data?.data) ? tripsRes.data.data : Array.isArray(tripsRes?.data) ? tripsRes.data : []
        const connections = Array.isArray(connectionsRes?.data?.data) ? connectionsRes.data.data : Array.isArray(connectionsRes?.data) ? connectionsRes.data : []
        const reviews = Array.isArray(reviewsRes?.data?.data) ? reviewsRes.data.data : Array.isArray(reviewsRes?.data) ? reviewsRes.data : []

        setTrustScore(trustRes?.data?.totalScore ?? 0)
        setTrustBadgeKey(trustRes?.data?.badge ?? 'buildingTrust')
        setCounts({
          trips: trips.length,
          connections: connections.length,
          reviews: reviews.length,
        })
      } catch {
        // Non-blocking; keep previous values.
      }
    }

    loadProfileStats()
    const unsubscribe = onDataChanged(() => {
      loadProfileStats()
    })

    return () => {
      mounted = false
      unsubscribe()
    }
  }, [user?._id])

  const emergencyDone = Boolean(
    user?.emergencyContact?.name &&
    user?.emergencyContact?.phone &&
    user?.emergencyContact?.email &&
    user?.emergencyContact?.relation
  )
  const studentIdDone = Boolean(user?.studentIdStatus && user.studentIdStatus !== 'notUploaded')

  const profile = {
    fullName: user?.name || 'User',
    university: user?.university || 'University',
    course: user?.course || 'Student',
    yearOfStudy: user?.yearOfStudy || '',
    profilePhoto: user?.photo || null,
    bio: user?.bio || '',
    linkedInUrl: user?.linkedIn || '',
    emergencyContactName: user?.emergencyContact?.name || '',
    emergencyContactPhone: user?.emergencyContact?.phone || '',
    emergencyContactEmail: user?.emergencyContact?.email || '',
    emergencyContactRelation: user?.emergencyContact?.relation || '',
    verificationLevel: user?.verificationLevel || 'unverified',
    trustScore,
    trustBadge: trustBadgeKey,
  }
  const badge = BADGE_CONFIG[profile.trustBadge]
  const verif = VERIFICATION_CONFIG[profile.verificationLevel]

  const completionItems = [
    { label: 'Profile Photo',       done: !!profile.profilePhoto, pts: 10, action: 'edit' },
    { label: 'Bio written',         done: !!profile.bio,          pts: 5,  action: 'edit' },
    { label: 'LinkedIn linked',     done: !!profile.linkedInUrl,  pts: 10, action: 'edit' },
    { label: 'Email verified',      done: (user?.verificationLevel && user.verificationLevel !== 'unverified'), pts: 20, action: null },
    { label: 'Emergency contact',   done: emergencyDone, pts: 15, action: 'safety-center', hint: 'Required for trip safety alerts' },
    { label: 'Student ID uploaded', done: studentIdDone, pts: 20, action: 'edit' },
  ]
  const pct = Math.round((completionItems.filter(i => i.done).length / completionItems.length) * 100)

  const handleItemClick = (item) => {
    if (item.done || !item.action) return
    if (item.action === 'edit') { setEditOpen(true) }
    if (item.action === 'safety-center') { onNavigate?.('safety-center', { defaultSection: 'emergency' }) }
  }

  return (
    <div className="grid lg:grid-cols-3 gap-6">

      {/* ── Left: Profile card ── */}
      <div className="lg:col-span-1 flex flex-col gap-5">
        <div className="bg-white border border-sand-200 rounded-2xl overflow-hidden">
          {/* Cover */}
          <div className="h-20 bg-gradient-to-r from-forest-800 to-forest-900 relative">
            <div className="absolute -bottom-8 left-5">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-rust-400 to-rust-600 flex items-center justify-center text-white font-display font-black text-2xl border-4 border-white shadow-md">
                {profile.fullName[0]}
              </div>
            </div>
          </div>
          <div className="px-5 pt-12 pb-5">
            <div className="mb-3">
              <h2 className="font-display font-bold text-lg text-forest-900">{profile.fullName}</h2>
              <p className="font-body text-xs text-forest-600/70">{profile.university}</p>
              <p className="font-mono text-xs text-rust-500">
                {profile.course}
                {profile.yearOfStudy ? ` · ${profile.yearOfStudy} year` : ''}
              </p>
            </div>

            <div className="flex flex-wrap gap-2 mb-4">
              <span className={`inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold px-2.5 py-1 rounded-full border ${verif.bg} ${verif.color}`}>
                {verif.label}
              </span>
              <span className={`inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold px-2.5 py-1 rounded-full ${badge.color}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
                {badge.label}
              </span>
            </div>

            {profile.bio && (
              <p className="font-body text-xs text-forest-700/70 leading-relaxed mb-4">{profile.bio}</p>
            )}

            <div className="flex items-center justify-between mb-1">
              <span className="font-body text-xs text-forest-700">Trust Score</span>
              <span className="font-mono text-sm font-bold text-forest-900">{profile.trustScore}/100</span>
            </div>
            <div className="w-full bg-sand-100 rounded-full h-2 mb-4">
              <div className="h-2 bg-gradient-to-r from-forest-700 to-rust-500 rounded-full transition-all duration-700"
                style={{ width: `${profile.trustScore}%` }} />
            </div>

            <button
              onClick={() => setEditOpen(v => !v)}
              className={`w-full flex items-center justify-center gap-2 font-body text-sm font-medium py-2.5 rounded-xl transition-all duration-200 ${
                editOpen
                  ? 'bg-forest-800 text-cream'
                  : 'border border-forest-800/20 text-forest-800 hover:bg-forest-800 hover:text-cream'
              }`}
            >
              {editOpen ? (
                <><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12"/></svg>Close Editor</>
              ) : (
                <><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>Edit Profile</>
              )}
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-3">
          {[
            { label: 'Trips', value: String(counts.trips), icon: '✈️' },
            { label: 'Connections', value: String(counts.connections), icon: '🤝' },
            { label: 'Reviews', value: String(counts.reviews), icon: '⭐' },
            { label: 'Matches', value: '0', icon: '🎯' },
          ].map(stat => (
            <div key={stat.label} className="bg-white border border-sand-200 rounded-2xl p-4 text-center">
              <span className="text-xl block mb-1">{stat.icon}</span>
              <p className="font-display font-black text-xl text-forest-900">{stat.value}</p>
              <p className="font-mono text-xs text-sand-500">{stat.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* ── Right: completion + edit panel ── */}
      <div className="lg:col-span-2 flex flex-col gap-5">
        {/* Profile completion */}
        <div className="bg-white border border-sand-200 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-bold text-base text-forest-900">Profile Completion</h3>
            <span className="font-mono text-sm font-bold text-rust-500">{pct}%</span>
          </div>
          <div className="w-full bg-sand-100 rounded-full h-2 mb-5">
            <div className="h-2 bg-gradient-to-r from-rust-400 to-rust-500 rounded-full transition-all duration-500"
              style={{ width: `${pct}%` }} />
          </div>
          <div className="space-y-3">
            {completionItems.map(item => {
              const isClickable = !item.done && item.action
              const isEmergency = item.action === 'safety-center' && !item.done

              if (isEmergency) return (
                <button key={item.label} onClick={() => handleItemClick(item)}
                  className="w-full flex items-center gap-3 bg-amber-50 border-2 border-amber-300 rounded-xl px-4 py-3 text-left hover:bg-amber-100 hover:border-amber-400 transition-all group">
                  <div className="w-8 h-8 rounded-full bg-amber-400 flex items-center justify-center shrink-0">
                    <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/>
                    </svg>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-body text-sm font-semibold text-amber-900">{item.label}</p>
                    <p className="font-mono text-[10px] text-amber-600 mt-0.5">{item.hint} — tap to set up now →</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono text-xs font-semibold text-amber-600 bg-amber-100 px-2 py-0.5 rounded-full">+{item.pts} pts</span>
                    <svg className="w-4 h-4 text-amber-400 group-hover:text-amber-700 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7"/>
                    </svg>
                  </div>
                </button>
              )

              return (
                <div key={item.label}
                  onClick={() => handleItemClick(item)}
                  className={`flex items-center gap-3 rounded-xl px-2 py-1.5 -mx-2 transition-all ${isClickable ? 'cursor-pointer hover:bg-sand-50 group' : ''}`}>
                  <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${item.done ? 'bg-emerald-500' : 'bg-sand-200'}`}>
                    {item.done
                      ? <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/></svg>
                      : <svg className="w-3 h-3 text-sand-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4"/></svg>
                    }
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className={`font-body text-sm ${item.done ? 'text-forest-800 line-through opacity-60' : 'text-forest-800'}`}>{item.label}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`font-mono text-xs ${item.done ? 'text-emerald-500' : 'text-sand-400'}`}>+{item.pts} pts</span>
                    {isClickable && (
                      <svg className="w-3.5 h-3.5 text-sand-300 group-hover:text-forest-700 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7"/>
                      </svg>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Inline edit panel */}
        {editOpen && (
          <EditPanel
            onClose={() => setEditOpen(false)}
            profile={profile}
            onProfileUpdated={(nextUser) => {
              if (nextUser) setUser(nextUser)
              emitDataChanged({ scope: 'user' })
            }}
          />
        )}

        {/* Pending Reviews */}
        <PendingReviews />
      </div>
    </div>
  )
}
