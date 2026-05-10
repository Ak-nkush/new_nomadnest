import { useState } from 'react'
import { Link } from 'react-router-dom'
import AuthLayout from '../../components/auth/AuthLayout'
import InputField from '../../components/auth/InputField'
import { authAPI } from '../../services/api'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e?.preventDefault()

    if (!email.includes('@')) {
      setError('Enter a valid email address')
      return
    }

    setLoading(true)
    setError('')

    try {
      await authAPI.forgotPassword({ email: email.trim() })
      setSent(true)
    } catch (err) {
      setError(err.message || 'Failed to send reset link')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout>
      {sent ? (
        <div className="text-center py-8">
          <div className="w-16 h-16 bg-sand-100 rounded-full flex items-center justify-center mx-auto mb-5">
            <svg className="w-8 h-8 text-forest-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M3 19v-8.93a2 2 0 01.89-1.664l7-4.666a2 2 0 012.22 0l7 4.666A2 2 0 0121 10.07V19M3 19a2 2 0 002 2h14a2 2 0 002-2M3 19l6.75-4.5M21 19l-6.75-4.5M3 10l6.75 4.5M21 10l-6.75 4.5m0 0l-1.14.76a2 2 0 01-2.22 0l-1.14-.76" />
            </svg>
          </div>
          <h2 className="font-display font-black text-2xl text-forest-900 mb-2">Check your inbox</h2>
          <p className="font-body text-sm text-forest-600/70 leading-relaxed max-w-xs mx-auto">
            We sent a 6-digit password reset OTP to <span className="font-semibold text-forest-800">{email}</span>.
            Enter that OTP on the next screen to choose your new password.
          </p>
          <Link
            to="/reset-password"
            state={{ email }}
            className="inline-flex items-center justify-center gap-2 mt-8 w-full bg-forest-800 text-cream font-body font-semibold text-sm py-4 rounded-xl hover:bg-rust-500 transition-all duration-300"
          >
            Continue to Reset Password
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </Link>
          <Link
            to="/login"
            className="inline-flex items-center gap-2 mt-5 font-body text-sm font-semibold text-forest-800 hover:text-rust-500 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16l-4-4m0 0l4-4m-4 4h18" />
            </svg>
            Back to login
          </Link>
        </div>
      ) : (
        <>
          <div className="mb-8">
            <div className="w-14 h-14 bg-sand-100 rounded-2xl flex items-center justify-center mb-5">
              <svg className="w-7 h-7 text-forest-800" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
              </svg>
            </div>
            <h1 className="font-display font-black text-3xl text-forest-900 mb-2">Forgot password?</h1>
            <p className="font-body text-sm text-forest-600/70">
              Enter your institutional email and we'll send you a reset OTP.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <InputField
              label="Institutional Email"
              id="email"
              type="email"
              placeholder="you@college.edu"
              value={email}
              onChange={(e) => { setEmail(e.target.value); setError('') }}
              error={error}
              required
              autoComplete="email"
              icon={
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
              }
            />

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-forest-800 text-cream font-body font-semibold text-sm py-4 rounded-xl hover:bg-rust-500 transition-all duration-300 mt-2 flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {loading ? (
                <>
                  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Sending reset OTP...
                </>
              ) : 'Send Reset OTP'}
            </button>
          </form>

          <p className="font-body text-sm text-center text-forest-600/60 mt-6">
            Remembered it?{' '}
            <Link to="/login" className="text-forest-800 font-semibold hover:text-rust-500 transition-colors">
              Back to login
            </Link>
          </p>
        </>
      )}
    </AuthLayout>
  )
}
