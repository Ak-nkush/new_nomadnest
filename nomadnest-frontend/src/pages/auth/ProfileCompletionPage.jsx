import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

import { useAuth } from '../../context/AuthContext'
import InputField from '../../components/auth/InputField'
import { userAPI } from '../../services/api'
import { normalizeAuthUser } from '../../utils/authUser'

// ─── Step indicator ──────────────────────────────────────────────────────────
function StepBar({ current, steps }) {
  return (
    <div className="flex items-center gap-0">
      {steps.map((label, i) => {
        const idx = i + 1
        const done = current > idx
        const active = current === idx
        return (
          <div key={i} className="flex items-center">
            <div className="flex flex-col items-center gap-1.5">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-mono font-bold transition-all duration-300 ${done ? 'bg-emerald-500 text-white' :
                active ? 'bg-forest-800 text-cream ring-4 ring-forest-800/20' :
                  'bg-sand-100 text-sand-400'
                }`}>
                {done ? (
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                ) : idx}
              </div>
              <span className={`text-[10px] font-mono whitespace-nowrap transition-colors ${active ? 'text-forest-800 font-semibold' : 'text-sand-400'}`}>
                {label}
              </span>
            </div>
            {i < steps.length - 1 && (
              <div className={`w-16 sm:w-24 h-px mx-2 mb-5 transition-all duration-300 ${done ? 'bg-emerald-400' : 'bg-sand-200'}`} />
            )}
          </div>
        )
      })}
    </div>
  )
}

// ─── Trust Score Preview ──────────────────────────────────────────────────────
function TrustScorePreview({ form }) {
  const scores = [
    { label: 'Profile Completeness', max: 20, earned: form.bio && form.profilePhoto ? 20 : form.bio || form.profilePhoto ? 12 : 0 },
    { label: 'Email Verified', max: 20, earned: 20 },
    { label: 'Profile Photo', max: 10, earned: form.profilePhoto ? 10 : 0 },
    { label: 'LinkedIn Linked', max: 10, earned: form.linkedInUrl ? 10 : 0 },
    { label: 'Reviews Received', max: 20, earned: 0 },
    { label: 'Trips Completed', max: 20, earned: 0 },
  ]
  const total = scores.reduce((acc, s) => acc + s.earned, 0)
  const badge = total <= 40 ? { label: 'New Member', color: 'text-sand-500' } :
    total <= 60 ? { label: 'Building Trust', color: 'text-yellow-600' } :
      total <= 80 ? { label: 'Trusted Traveller', color: 'text-emerald-600' } :
        { label: 'Verified Companion', color: 'text-amber-600' }

  return (
    <div className="bg-sand-50 border border-sand-200 rounded-2xl p-5">
      <div className="flex items-center justify-between mb-4">
        <p className="font-body text-sm font-semibold text-forest-800">Trust Score Preview</p>
        <div className="text-right">
          <span className="font-display font-black text-2xl text-forest-900">{total}</span>
          <span className="font-mono text-xs text-sand-400"> / 100</span>
        </div>
      </div>
      <div className="w-full bg-sand-200 rounded-full h-2 mb-3">
        <div
          className="h-2 bg-gradient-to-r from-forest-700 to-rust-500 rounded-full transition-all duration-500"
          style={{ width: `${total}%` }}
        />
      </div>
      <p className={`font-mono text-xs font-semibold ${badge.color}`}>{badge.label}</p>
      <div className="mt-3 space-y-1.5">
        {scores.map((s) => (
          <div key={s.label} className="flex items-center justify-between">
            <span className="font-body text-xs text-forest-600/70">{s.label}</span>
            <span className={`font-mono text-xs font-semibold ${s.earned > 0 ? 'text-emerald-600' : 'text-sand-400'}`}>
              +{s.earned}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── Step 1: Photo + Bio ──────────────────────────────────────────────────────
function Step1({ form, setForm, errors, setErrors }) {
  const fileRef = useRef()

  const set = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }))
    setErrors((err) => ({ ...err, [field]: '' }))
  }

  const handlePhoto = (e) => {
    const file = e.target.files[0]
    if (!file) return
    if (file.size > 5 * 1024 * 1024) { setErrors(err => ({ ...err, profilePhoto: 'Photo must be under 5MB' })); return }
    const url = URL.createObjectURL(file)
    setForm(f => ({ ...f, profilePhoto: url, profilePhotoFile: file }))
    setErrors(err => ({ ...err, profilePhoto: '' }))
  }

  return (
    <div className="space-y-6">
      <InputField
        label="University / College"
        id="university"
        placeholder="e.g. VIT Vellore"
        value={form.university}
        onChange={set('university')}
        error={errors.university}
        required
        icon={
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 14l9-5-9-5-9 5 9 5z" />
          </svg>
        }
      />
      <InputField
        label="Course / Degree"
        id="course"
        placeholder="e.g. B.Tech Computer Science"
        value={form.course}
        onChange={set('course')}
        error={errors.course}
        required
        icon={
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
          </svg>
        }
      />

      {/* Photo upload */}
      <div>
        <p className="font-body text-sm font-medium text-forest-800 mb-3">
          Profile Photo <span className="text-sand-400 font-normal">(recommended — adds 10 pts to Trust Score)</span>
        </p>
        <div className="flex items-center gap-5">
          {/* Avatar preview */}
          <div
            onClick={() => fileRef.current?.click()}
            className="w-20 h-20 rounded-2xl bg-sand-100 border-2 border-dashed border-sand-300 flex items-center justify-center cursor-pointer hover:border-forest-700 hover:bg-sand-50 transition-all duration-200 overflow-hidden relative group shrink-0"
          >
            {form.profilePhoto ? (
              <>
                <img src={form.profilePhoto} alt="Profile" className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                </div>
              </>
            ) : (
              <svg className="w-7 h-7 text-sand-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
            )}
          </div>
          <div>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="font-body text-sm font-semibold text-forest-800 border border-forest-800/20 px-4 py-2 rounded-lg hover:bg-forest-800 hover:text-cream transition-all duration-200"
            >
              {form.profilePhoto ? 'Change photo' : 'Upload photo'}
            </button>
            <p className="font-body text-xs text-sand-400 mt-1.5">JPG, PNG · Max 5MB</p>
            {errors.profilePhoto && <p className="font-body text-xs text-red-500 mt-1">{errors.profilePhoto}</p>}
          </div>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handlePhoto} />
        </div>
      </div>

      {/* Bio */}
      <div>
        <label className="font-body text-sm font-medium text-forest-800 mb-1.5 block">
          Bio <span className="text-sand-400 font-normal">(optional)</span>
        </label>
        <textarea
          rows={3}
          placeholder="Tell potential travel companions about yourself — your interests, travel style, what you're looking for..."
          value={form.bio}
          onChange={e => { setForm(f => ({ ...f, bio: e.target.value })); setErrors(err => ({ ...err, bio: '' })) }}
          maxLength={300}
          className="w-full font-body text-sm text-forest-900 bg-white border border-sand-200 rounded-xl px-4 py-3 placeholder:text-sand-400 outline-none focus:border-forest-700 focus:ring-2 focus:ring-forest-700/10 transition-all resize-none"
        />
        <div className="flex justify-between mt-1">
          {errors.bio && <p className="font-body text-xs text-red-500">{errors.bio}</p>}
          <p className="font-body text-xs text-sand-400 ml-auto">{form.bio.length}/300</p>
        </div>
      </div>

      {/* LinkedIn */}
      <InputField
        label="LinkedIn Profile"
        id="linkedIn"
        placeholder="https://linkedin.com/in/yourname"
        value={form.linkedInUrl}
        onChange={e => setForm(f => ({ ...f, linkedInUrl: e.target.value }))}
        hint="Optional — adds 10 pts to Trust Score and boosts visibility"
        icon={
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
            <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
          </svg>
        }
      />
    </div>
  )
}

// ─── Step 2: Emergency Contact ────────────────────────────────────────────────
function Step2({ form, setForm, errors, setErrors }) {
  const set = (field) => (e) => {
    setForm(f => ({ ...f, [field]: e.target.value }))
    setErrors(err => ({ ...err, [field]: '' }))
  }

  const relations = ['Father', 'Mother', 'Sibling', 'Guardian', 'Friend', 'Other']

  return (
    <div className="space-y-5">
      <div className="bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3 flex gap-3">
        <span className="text-xl shrink-0">🆘</span>
        <div>
          <p className="font-body text-sm font-semibold text-amber-800 mb-0.5">Why this matters</p>
          <p className="font-body text-xs text-amber-700/80 leading-relaxed">
            Your emergency contact gets automatic email/SMS alerts when your trip starts, ends, or if you don't check in within 24 hours of your return date.
          </p>
        </div>
      </div>

      <InputField
        label="Contact Name"
        id="emergencyName"
        placeholder="Full name"
        value={form.emergencyContactName}
        onChange={set('emergencyContactName')}
        error={errors.emergencyContactName}
        required
        icon={
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
          </svg>
        }
      />

      <InputField
        label="Contact Phone"
        id="emergencyPhone"
        type="tel"
        placeholder="+91 98765 43210"
        value={form.emergencyContactPhone}
        onChange={set('emergencyContactPhone')}
        error={errors.emergencyContactPhone}
        hint="International format e.g. +919876543210"
        required
        icon={
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
          </svg>
        }
      />

      <InputField
        label="Contact Email"
        id="emergencyEmail"
        type="email"
        placeholder="contact@email.com"
        value={form.emergencyContactEmail}
        onChange={set('emergencyContactEmail')}
        error={errors.emergencyContactEmail}
        required
        icon={
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
          </svg>
        }
      />

      {/* Relationship selector */}
      <div>
        <label className="font-body text-sm font-medium text-forest-800 mb-2 block">
          Relationship <span className="text-rust-500">*</span>
        </label>
        <div className="flex flex-wrap gap-2">
          {relations.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => { setForm(f => ({ ...f, emergencyContactRelation: r })); setErrors(err => ({ ...err, emergencyContactRelation: '' })) }}
              className={`font-body text-xs px-4 py-2 rounded-lg border transition-all duration-200 ${form.emergencyContactRelation === r
                ? 'bg-forest-800 border-forest-800 text-cream'
                : 'bg-white border-sand-200 text-forest-700 hover:border-forest-700'
                }`}
            >
              {r}
            </button>
          ))}
        </div>
        {errors.emergencyContactRelation && (
          <p className="font-body text-xs text-red-500 mt-1.5">{errors.emergencyContactRelation}</p>
        )}
      </div>
    </div>
  )
}

// ─── Step 3: Student ID Upload ────────────────────────────────────────────────
function Step3({ form, setForm, errors, setErrors }) {
  const fileRef = useRef()
  const docTypes = [
    { value: 'studentId', label: 'Student ID Card' },
    { value: 'abcId', label: 'ABC ID' },
    { value: 'enrollmentLetter', label: 'Enrollment Letter' },
    { value: 'libraryCard', label: 'Library Card' },
  ]

  const handleFile = (e) => {
    const file = e.target.files[0]
    if (!file) return
    if (file.size > 10 * 1024 * 1024) { setErrors(err => ({ ...err, documentPhoto: 'File must be under 10MB' })); return }
    setForm(f => ({ ...f, documentPhotoFile: file, documentPhotoName: file.name }))
    setErrors(err => ({ ...err, documentPhoto: '' }))
  }

  return (
    <div className="space-y-5">

      {/* Admin review info banner */}
      <div className="bg-forest-800/5 border border-forest-800/15 rounded-2xl px-4 py-3 flex gap-3">
        <span className="text-xl shrink-0">🪪</span>
        <div>
          <p className="font-body text-sm font-semibold text-forest-800 mb-0.5">Admin Review</p>
          <p className="font-body text-xs text-forest-700/70 leading-relaxed">
            Your document is stored securely on Cloudinary with private access. It's reviewed by an admin and deleted after verification. This unlocks the <span className="font-semibold">Gold badge</span> and boosts your match visibility.
          </p>
        </div>
      </div>

      {/* Annual re-verification reminder */}
      <div className="bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3 flex gap-3">
        <span className="text-xl shrink-0">🔁</span>
        <div>
          <p className="font-body text-sm font-semibold text-amber-800 mb-0.5">Annual Re-verification Required</p>
          <p className="font-body text-xs text-amber-700/80 leading-relaxed">
            Student verification expires after 12 months. You'll receive a reminder email 30 days before expiry to re-upload your document and keep your Gold badge active.
          </p>
        </div>
      </div>

      {/* Document type */}
      <div>
        <label className="font-body text-sm font-medium text-forest-800 mb-2 block">
          Document Type <span className="text-rust-500">*</span>
        </label>
        <div className="grid grid-cols-2 gap-2">
          {docTypes.map((d) => (
            <button
              key={d.value}
              type="button"
              onClick={() => { setForm(f => ({ ...f, documentType: d.value })); setErrors(err => ({ ...err, documentType: '' })) }}
              className={`font-body text-xs px-3 py-2.5 rounded-xl border text-left transition-all duration-200 ${form.documentType === d.value
                ? 'bg-forest-800 border-forest-800 text-cream'
                : 'bg-white border-sand-200 text-forest-700 hover:border-forest-700'
                }`}
            >
              {d.label}
            </button>
          ))}
        </div>
        {errors.documentType && <p className="font-body text-xs text-red-500 mt-1">{errors.documentType}</p>}
      </div>

      {/* File upload */}
      <div>
        <label className="font-body text-sm font-medium text-forest-800 mb-2 block">
          Upload Document <span className="text-rust-500">*</span>
        </label>
        <div
          onClick={() => fileRef.current?.click()}
          className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all duration-200 ${form.documentPhotoFile
            ? 'border-emerald-400 bg-emerald-50'
            : 'border-sand-300 bg-sand-50 hover:border-forest-700 hover:bg-white'
            }`}
        >
          {form.documentPhotoFile ? (
            <div className="flex flex-col items-center gap-2">
              <div className="w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center">
                <svg className="w-6 h-6 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <p className="font-body text-sm font-semibold text-emerald-700">{form.documentPhotoName}</p>
              <p className="font-body text-xs text-emerald-600">Click to change</p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <div className="w-12 h-12 bg-sand-200 rounded-full flex items-center justify-center">
                <svg className="w-6 h-6 text-sand-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
              </div>
              <p className="font-body text-sm font-semibold text-forest-800">Click to upload</p>
              <p className="font-body text-xs text-sand-400">JPG, PNG, PDF · Max 10MB</p>
            </div>
          )}
        </div>
        {errors.documentPhoto && <p className="font-body text-xs text-red-500 mt-1.5">{errors.documentPhoto}</p>}
        <input ref={fileRef} type="file" accept="image/*,.pdf" className="hidden" onChange={handleFile} />
      </div>

      {/* Re-verification acknowledgement checkbox */}
      <div>
        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={form.acknowledgeReverify || false}
            onChange={e => {
              setForm(f => ({ ...f, acknowledgeReverify: e.target.checked }))
              setErrors(err => ({ ...err, acknowledgeReverify: '' }))
            }}
            className="mt-0.5 accent-forest-800 w-4 h-4 shrink-0"
          />
          <span className="font-body text-xs text-forest-700/80 leading-relaxed">
            I understand that my student verification will expire after <span className="font-semibold">12 months</span> and I'll need to re-verify annually to maintain my Gold badge.
          </span>
        </label>
        {errors.acknowledgeReverify && (
          <p className="font-body text-xs text-red-500 mt-1.5">{errors.acknowledgeReverify}</p>
        )}
      </div>

      {/* Skip note */}
      <p className="font-body text-xs text-sand-500 text-center">
        You can skip this and submit later from your profile settings. Without ID verification you'll have a Yellow badge.
      </p>
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────
const STEPS = ['Your Profile', 'Emergency Contact', 'Student ID']

export default function ProfileCompletionPage() {
  const navigate = useNavigate()
  const { user, login } = useAuth()
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)

  const [form, setForm] = useState({
    university: '',
    course: '',
    yearOfStudy: '',
    profilePhoto: '',
    profilePhotoFile: null,
    bio: '',
    linkedInUrl: '',
    emergencyContactName: '',
    emergencyContactPhone: '',
    emergencyContactEmail: '',
    emergencyContactRelation: '',
    documentType: '',
    documentPhotoFile: null,
    documentPhotoName: '',
    acknowledgeReverify: false,
  })

  const [errors, setErrors] = useState({})

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem('nn_register_profile')
      if (raw) {
        const p = JSON.parse(raw)
        setForm((f) => ({
          ...f,
          university: p.university || f.university,
          course: p.course || f.course,
          yearOfStudy: p.yearOfStudy || f.yearOfStudy,
        }))
      }
    } catch {
      /* ignore */
    }
  }, [])

  useEffect(() => {
    if (!user) return
    setForm((f) => ({
      ...f,
      university: f.university || user.university || '',
      course: f.course || user.course || '',
      bio: f.bio || user.bio || '',
      linkedInUrl: f.linkedInUrl || user.linkedIn || '',
      profilePhoto: f.profilePhoto || user.photo || '',
      emergencyContactName: f.emergencyContactName || user.emergencyContact?.name || '',
      emergencyContactPhone: f.emergencyContactPhone || user.emergencyContact?.phone || '',
      emergencyContactEmail: f.emergencyContactEmail || user.emergencyContact?.email || '',
      emergencyContactRelation: f.emergencyContactRelation || user.emergencyContact?.relation || '',
    }))
  }, [user])

  const validateSteps1And2 = () => {
    const newErrors = {}
    if (!form.university.trim()) newErrors.university = 'University is required'
    if (!form.course.trim()) newErrors.course = 'Course is required'
    if (!form.emergencyContactName.trim()) newErrors.emergencyContactName = 'Contact name is required'
    if (!form.emergencyContactPhone.trim()) newErrors.emergencyContactPhone = 'Phone number is required'
    if (!form.emergencyContactEmail.includes('@')) newErrors.emergencyContactEmail = 'Valid email required'
    if (!form.emergencyContactRelation) newErrors.emergencyContactRelation = 'Please select a relationship'
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const validateStep = () => {
    const newErrors = {}
    if (step === 1) {
      if (!form.university.trim()) newErrors.university = 'University is required'
      if (!form.course.trim()) newErrors.course = 'Course is required'
    }
    if (step === 2) {
      if (!form.emergencyContactName.trim()) newErrors.emergencyContactName = 'Contact name is required'
      if (!form.emergencyContactPhone.trim()) newErrors.emergencyContactPhone = 'Phone number is required'
      if (!form.emergencyContactEmail.includes('@')) newErrors.emergencyContactEmail = 'Valid email required'
      if (!form.emergencyContactRelation) newErrors.emergencyContactRelation = 'Please select a relationship'
    }
    if (step === 3) {
      if (!form.documentType) newErrors.documentType = 'Please select a document type'
      if (!form.documentPhotoFile) newErrors.documentPhoto = 'Please upload your document'
      if (form.documentPhotoFile && !form.acknowledgeReverify) {
        newErrors.acknowledgeReverify = 'Please acknowledge the annual re-verification requirement'
      }
    }
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const persistProfile = async (includeStudentId) => {
    const token = localStorage.getItem('nn_token')
    if (!token) {
      navigate('/login', { replace: true })
      return
    }
    setLoading(true)
    setErrors((e) => ({ ...e, general: '' }))
    try {
      let studentIdUploadFailed = false
      let studentIdUploadMessage = ''
      if (form.profilePhotoFile) {
        const fd = new FormData()
        fd.append('photo', form.profilePhotoFile)
        await userAPI.uploadPhoto(fd)
      }

      await userAPI.updateProfile({
        bio: (form.bio || '').slice(0, 300),
        linkedIn: form.linkedInUrl?.trim() || null,
        university: form.university.trim(),
        course: form.course.trim(),
        emergencyContact: {
          name: form.emergencyContactName.trim(),
          phone: form.emergencyContactPhone.trim(),
          email: form.emergencyContactEmail.trim(),
          relation: form.emergencyContactRelation,
        },
      })

      if (includeStudentId && form.documentPhotoFile) {
        const fd = new FormData()
        fd.append('studentId', form.documentPhotoFile)
        try {
          await userAPI.uploadStudentId(fd)
        } catch (err) {
          studentIdUploadFailed = true
          studentIdUploadMessage = err.message || 'Student ID upload failed'
        }
      }

      const me = await userAPI.getMe()
      try {
        sessionStorage.removeItem('nn_register_profile')
      } catch {
        /* ignore */
      }
      login(normalizeAuthUser(me.data), token)
      if (studentIdUploadFailed) {
        setErrors((e) => ({
          ...e,
          general: `Profile saved, but Student ID upload failed: ${studentIdUploadMessage}. You can upload it later from Account Settings → Annual Re-verification.`,
        }))
        setTimeout(() => navigate('/dashboard', { replace: true }), 1200)
      } else {
        navigate('/dashboard', { replace: true })
      }
    } catch (err) {
      setErrors((e) => ({ ...e, general: err.message || 'Could not save profile' }))
    } finally {
      setLoading(false)
    }
  }

  const handleNext = () => {
    if (validateStep()) setStep((s) => s + 1)
  }

  const handleBack = () => setStep((s) => s - 1)

  const goToFirstIncompleteStep = () => {
    if (!form.university.trim() || !form.course.trim()) setStep(1)
    else setStep(2)
  }

  const handleSkipID = async () => {
    if (!validateSteps1And2()) {
      goToFirstIncompleteStep()
      return
    }
    await persistProfile(false)
  }

  const handleSubmit = async () => {
    if (!validateSteps1And2()) {
      goToFirstIncompleteStep()
      return
    }
    if (!validateStep()) return
    await persistProfile(true)
  }

  return (
    <div className="min-h-screen bg-cream flex">
      {/* Left sidebar - only on large screens */}
      <div className="hidden lg:flex lg:w-80 xl:w-96 bg-forest-900 flex-col p-10 sticky top-0 h-screen relative overflow-hidden">
        {/* Decoration */}
        <div className="absolute top-0 right-0 w-64 h-64 rounded-full bg-rust-500/8 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-48 h-48 rounded-full bg-sand-400/5 blur-3xl pointer-events-none" />

        {/* Logo */}
        <div className="flex items-center gap-2 mb-12 relative z-10">
          <div className="w-8 h-8 bg-rust-500 rounded-full flex items-center justify-center">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
              <path d="M8 1L14 5V11L8 15L2 11V5L8 1Z" fill="#fdf6ec" />
              <circle cx="8" cy="8" r="2.5" fill="#d4603a" />
            </svg>
          </div>
          <span className="font-display font-bold text-xl text-cream">NomadNest</span>
        </div>

        <div className="relative z-10 flex-1">
          <p className="font-mono text-xs tracking-widest uppercase text-rust-400 mb-3">Profile Setup</p>
          <h2 className="font-display font-black text-3xl text-cream leading-tight mb-4">
            You're almost<br />
            <span className="italic text-rust-400">ready to explore.</span>
          </h2>
          <p className="font-body text-sm text-cream/50 leading-relaxed mb-8">
            Complete your profile to start matching with verified student travellers. A complete profile gets significantly better match results.
          </p>

          {/* What you unlock */}
          <div className="space-y-3 mb-8">
            {[
              { icon: '🔍', text: 'Appear in match results' },
              { icon: '💬', text: 'Send connection requests' },
              { icon: '🏅', text: 'Build your Trust Score' },
              { icon: '🆘', text: 'Emergency safety alerts' },
            ].map((item) => (
              <div key={item.text} className="flex items-center gap-3">
                <span className="text-base">{item.icon}</span>
                <span className="font-body text-sm text-cream/70">{item.text}</span>
              </div>
            ))}
          </div>

          {/* Trust score preview */}
          <TrustScorePreview form={form} />
        </div>

        {/* Bottom note */}
        <p className="relative z-10 font-mono text-xs text-cream/20 mt-8">
          Logged in as {user?.email || 'student'}
        </p>
      </div>

      {/* Right: Form area */}
      <div className="flex-1 flex flex-col min-h-screen">
        {/* Top bar */}
        <div className="sticky top-0 z-30 bg-cream/90 backdrop-blur-sm border-b border-sand-200 px-6 py-4">
          <div className="max-w-xl mx-auto flex items-center justify-between gap-6">
            <StepBar current={step} steps={STEPS} />
            {step === 3 && (
              <button
                type="button"
                onClick={handleSkipID}
                className="font-body text-xs text-sand-400 hover:text-forest-700 transition-colors whitespace-nowrap shrink-0"
              >
                Skip for now →
              </button>
            )}
          </div>
        </div>

        {/* Form content */}
        <div className="flex-1 flex flex-col justify-center px-6 py-10">
          <div className="max-w-xl mx-auto w-full">
            {/* Step header */}
            <div className="mb-8">
              <span className="font-mono text-xs tracking-widest uppercase text-rust-500 mb-2 block">
                Step {step} of {STEPS.length}
              </span>
              <h1 className="font-display font-black text-3xl text-forest-900 mb-1">
                {step === 1 && 'Tell us about yourself'}
                {step === 2 && 'Emergency contact'}
                {step === 3 && 'Verify your student status'}
              </h1>
              <p className="font-body text-sm text-forest-600/70">
                {step === 1 && 'Add a photo and bio so travel companions know who you are.'}
                {step === 2 && 'Required for trip safety alerts. Kept private, never shown publicly.'}
                {step === 3 && 'Upload a student document for admin verification and your Gold badge.'}
              </p>
            </div>

            {/* Mobile trust score */}
            <div className="lg:hidden mb-6">
              <TrustScorePreview form={form} />
            </div>

            {errors.general && (
              <div className="mb-4 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
                <p className="font-body text-xs text-red-600">{errors.general}</p>
              </div>
            )}

            {/* Step content */}
            <div className="bg-white border border-sand-200 rounded-3xl p-6 sm:p-8 shadow-sm mb-6">
              {step === 1 && <Step1 form={form} setForm={setForm} errors={errors} setErrors={setErrors} />}
              {step === 2 && <Step2 form={form} setForm={setForm} errors={errors} setErrors={setErrors} />}
              {step === 3 && <Step3 form={form} setForm={setForm} errors={errors} setErrors={setErrors} />}
            </div>

            {/* Navigation buttons */}
            <div className="flex gap-3">
              {step > 1 && (
                <button
                  onClick={handleBack}
                  className="flex items-center gap-2 border border-sand-200 text-forest-800 font-body font-medium text-sm px-6 py-3.5 rounded-xl hover:bg-sand-50 transition-all"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16l-4-4m0 0l4-4m-4 4h18" />
                  </svg>
                  Back
                </button>
              )}

              {step < 3 ? (
                <button
                  onClick={handleNext}
                  className="flex-1 bg-forest-800 text-cream font-body font-semibold text-sm py-3.5 rounded-xl hover:bg-rust-500 transition-all duration-300 flex items-center justify-center gap-2"
                >
                  Continue
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                  </svg>
                </button>
              ) : (
                <div className="flex-1 flex gap-3">
                  <button
                    onClick={handleSkipID}
                    className="flex-1 border border-sand-200 text-forest-700 font-body font-medium text-sm py-3.5 rounded-xl hover:bg-sand-50 transition-all"
                  >
                    Skip ID for now
                  </button>
                  <button
                    onClick={handleSubmit}
                    disabled={loading}
                    className="flex-[2] bg-forest-800 text-cream font-body font-semibold text-sm py-3.5 rounded-xl hover:bg-rust-500 transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-60"
                  >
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
                        Complete Profile
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
