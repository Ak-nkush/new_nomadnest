import { useState } from 'react'
import { authAPI } from '../../services/api'
import { Link, useNavigate } from 'react-router-dom'
import AuthLayout from '../../components/auth/AuthLayout'
import InputField from '../../components/auth/InputField'

const YEAR_OPTIONS = ['1st', '2nd', '3rd', '4th', '5th', 'Postgraduate', 'PhD']

export default function RegisterPage() {
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    university: '',
    course: '',
    yearOfStudy: '',
    graduationYear: '',
  })

  const [errors, setErrors] = useState({})

  const set = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }))
    setErrors((err) => ({ ...err, [field]: '' }))

    if (field === 'email') {
      const domain = e.target.value.split('@')[1]
      if (domain && domain.includes('.')) {
        const guessed = domain.split('.')[0]
        setForm((f) => ({
          ...f,
          email: e.target.value,
          university: guessed.charAt(0).toUpperCase() + guessed.slice(1) + ' University',
        }))
      }
    }
  }

  const validateStep1 = () => {
    const newErrors = {}
    if (!form.fullName.trim() || form.fullName.length < 2) newErrors.fullName = 'Name must be at least 2 characters'
    if (!form.email.includes('@') || !form.email.includes('.')) newErrors.email = 'Enter a valid institutional email'
    if (form.password.length < 8) newErrors.password = 'Password must be at least 8 characters'
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const validateStep2 = () => {
    const newErrors = {}
    if (!form.university.trim()) newErrors.university = 'University name is required'
    if (!form.course.trim()) newErrors.course = 'Course name is required'
    if (!form.yearOfStudy) newErrors.yearOfStudy = 'Select your year of study'
    if (!form.graduationYear || form.graduationYear < 2024) newErrors.graduationYear = 'Enter a valid graduation year'
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleNext = () => {
    if (validateStep1()) setStep(2)
  }

  const handleSubmit = async () => {
    if (!validateStep2()) return
    setLoading(true)
    setErrors({})
    try {
      await authAPI.register({
        name: form.fullName,
        email: form.email,
        password: form.password,
        university: form.university,
        course: form.course,
        yearOfStudy: form.yearOfStudy,
        graduationYear: form.graduationYear,
      })
      try {
        sessionStorage.setItem(
          'nn_register_profile',
          JSON.stringify({
            university: form.university,
            course: form.course,
            yearOfStudy: form.yearOfStudy,
          })
        )
      } catch {
        /* ignore */
      }
      navigate('/verify-otp', { state: { email: form.email, otpType: 'emailVerification', source: 'register' } })
    } catch (err) {
      const message = err.message || 'Registration failed'
      const isEmailIssue = /email|university or college email/i.test(message)

      if (isEmailIssue) {
        setStep(1)
        setErrors({ email: message })
      } else {
        setErrors({ general: message })
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout>
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-2 mb-6">
          {[1, 2].map((s) => (
            <div key={s} className="flex items-center gap-2">
              <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-mono font-bold transition-all duration-300 ${
                step >= s ? 'bg-forest-800 text-cream' : 'bg-sand-100 text-sand-400'
              }`}>
                {step > s ? (
                  <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                ) : s}
              </div>
              {s < 2 && <div className={`w-12 h-px transition-all duration-300 ${step > s ? 'bg-forest-800' : 'bg-sand-200'}`} />}
            </div>
          ))}
          <span className="ml-2 font-mono text-xs text-sand-500">Step {step} of 2</span>
        </div>

        <h1 className="font-display font-black text-3xl text-forest-900 mb-1">
          {step === 1 ? 'Create your account' : 'Academic details'}
        </h1>
        <p className="font-body text-sm text-forest-600/70">
          {step === 1 ? 'Student-exclusive. Verified. Safe.' : 'Help us verify your student status.'}
        </p>
      </div>

      {/* Step 1: Basic Info */}
      {step === 1 && (
        <div className="flex flex-col gap-4">
          <InputField
            label="Full Name"
            id="fullName"
            placeholder="As on your college ID"
            value={form.fullName}
            onChange={set('fullName')}
            error={errors.fullName}
            required
            icon={
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
            }
          />

          <InputField
            label="Institutional Email"
            id="email"
            type="email"
            placeholder="you@college.edu"
            value={form.email}
            onChange={set('email')}
            error={errors.email}
            hint="Approved college domains continue to OTP. Unknown domains go to admin review."
            required
            autoComplete="email"
            icon={
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
            }
          />

          <InputField
            label="Password"
            id="password"
            type={showPassword ? 'text' : 'password'}
            placeholder="Min. 8 characters"
            value={form.password}
            onChange={set('password')}
            error={errors.password}
            required
            autoComplete="new-password"
            icon={
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            }
            rightElement={
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-sand-400 hover:text-forest-700 transition-colors"
              >
                {showPassword ? (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                  </svg>
                ) : (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                )}
              </button>
            }
          />

          {/* Password strength */}
          {form.password && (
            <div className="flex gap-1.5">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className={`h-1 flex-1 rounded-full transition-all duration-300 ${
                    form.password.length >= i * 4
                      ? i <= 1 ? 'bg-red-400' : i <= 2 ? 'bg-yellow-400' : i <= 3 ? 'bg-emerald-400' : 'bg-emerald-500'
                      : 'bg-sand-100'
                  }`}
                />
              ))}
            </div>
          )}

          <button
            onClick={handleNext}
            className="w-full bg-forest-800 text-cream font-body font-semibold text-sm py-4 rounded-xl hover:bg-rust-500 transition-all duration-300 mt-2 flex items-center justify-center gap-2"
          >
            Continue
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
            </svg>
          </button>
        </div>
      )}

      {/* Step 2: Academic Info */}
      {step === 2 && (
        <div className="flex flex-col gap-4">
          <InputField
            label="University / College"
            id="university"
            placeholder="Auto-detected from your email"
            value={form.university}
            onChange={set('university')}
            error={errors.university}
            hint="Used when an unknown domain needs admin review"
            required
            icon={
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 14l9-5-9-5-9 5 9 5z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0112 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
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

          {/* Year of Study */}
          <div className="flex flex-col gap-1.5">
            <label className="font-body text-sm font-medium text-forest-800">
              Year of Study <span className="text-rust-500">*</span>
            </label>
            <div className="flex flex-wrap gap-2">
              {YEAR_OPTIONS.map((yr) => (
                <button
                  key={yr}
                  type="button"
                  onClick={() => { setForm(f => ({ ...f, yearOfStudy: yr })); setErrors(e => ({ ...e, yearOfStudy: '' })) }}
                  className={`font-body text-xs px-3.5 py-2 rounded-lg border transition-all duration-200 ${
                    form.yearOfStudy === yr
                      ? 'bg-forest-800 border-forest-800 text-cream'
                      : 'bg-white border-sand-200 text-forest-700 hover:border-forest-700'
                  }`}
                >
                  {yr}
                </button>
              ))}
            </div>
            {errors.yearOfStudy && (
              <p className="font-body text-xs text-red-500">{errors.yearOfStudy}</p>
            )}
          </div>

          <InputField
            label="Expected Graduation Year"
            id="graduationYear"
            type="number"
            placeholder="e.g. 2027"
            value={form.graduationYear}
            onChange={set('graduationYear')}
            error={errors.graduationYear}
            required
            icon={
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            }
          />

          {/* General API error */}
          {errors.general && (
            <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 flex items-center gap-2">
              <svg className="w-4 h-4 text-red-500 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
              <p className="font-body text-xs text-red-600">{errors.general}</p>
            </div>
          )}

          <div className="flex gap-3 mt-2">
            <button
              onClick={() => setStep(1)}
              className="flex-1 border border-sand-200 text-forest-800 font-body font-medium text-sm py-4 rounded-xl hover:bg-sand-50 transition-all duration-200 flex items-center justify-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16l-4-4m0 0l4-4m-4 4h18" />
              </svg>
              Back
            </button>
            <button
              onClick={handleSubmit}
              disabled={loading}
              className="flex-[2] bg-forest-800 text-cream font-body font-semibold text-sm py-4 rounded-xl hover:bg-rust-500 transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Creating account...
                </>
              ) : (
                <>
                  Create Account
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                  </svg>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Footer */}
      <p className="font-body text-sm text-center text-forest-600/60 mt-6">
        Already have an account?{' '}
        <Link to="/login" className="text-forest-800 font-semibold hover:text-rust-500 transition-colors">
          Log in
        </Link>
      </p>

      <p className="font-mono text-[10px] text-center text-sand-400 mt-4 leading-relaxed">
        By registering, you confirm you're a currently enrolled student.<br />
        Student ID verification required within 7 days.
      </p>
    </AuthLayout>
  )
}
