import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import AuthLayout from '../../components/auth/AuthLayout'
import InputField from '../../components/auth/InputField'
import { authAPI } from '../../services/api'

export default function ResetPasswordPage() {
  const { state } = useLocation()
  const navigate = useNavigate()

  const initialEmail = state?.email || ''

  const [email, setEmail] = useState(initialEmail)
  const [otp, setOtp] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  const validate = () => {
    if (!email.includes('@')) return 'Enter a valid email address'
    if (!/^\d{6}$/.test(otp)) return 'Enter the 6-digit OTP from your email'
    if (newPassword.length < 6) return 'Password must be at least 6 characters long'
    if (newPassword !== confirmPassword) return 'Passwords do not match'
    return ''
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    const validationError = validate()
    if (validationError) {
      setError(validationError)
      return
    }

    setLoading(true)
    setError('')

    try {
      await authAPI.resetPassword({
        email: email.trim(),
        otp: otp.trim(),
        newPassword,
      })
      setSuccess(true)
      setTimeout(() => navigate('/login', { replace: true }), 1200)
    } catch (err) {
      setError(err.message || 'Failed to reset password')
    } finally {
      setLoading(false)
    }
  }

  const passwordToggleButton = (show, setShow) => (
    <button
      type="button"
      onClick={() => setShow((prev) => !prev)}
      className="text-sand-500 hover:text-forest-800 transition-colors"
      aria-label={show ? 'Hide password' : 'Show password'}
    >
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        {show ? (
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.542-7a9.956 9.956 0 012.293-3.95m3.119-2.338A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.542 7a9.965 9.965 0 01-4.293 5.275M15 12a3 3 0 11-6 0 3 3 0 016 0zm6 9L3 3" />
        ) : (
          <>
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
          </>
        )}
      </svg>
    </button>
  )

  return (
    <AuthLayout>
      {success ? (
        <div className="text-center py-8">
          <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-5">
            <svg className="w-8 h-8 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="font-display font-black text-2xl text-forest-900 mb-2">Password Reset Successful</h2>
          <p className="font-body text-sm text-forest-600/70">
            Your password has been updated. Redirecting to login…
          </p>
        </div>
      ) : (
        <>
          <div className="mb-8">
            <div className="w-14 h-14 bg-sand-100 rounded-2xl flex items-center justify-center mb-5">
              <svg className="w-7 h-7 text-forest-800" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2h-1V9a5 5 0 00-10 0v2H6a2 2 0 00-2 2v6a2 2 0 002 2zm3-10V9a3 3 0 116 0v2H9z" />
              </svg>
            </div>
            <h1 className="font-display font-black text-3xl text-forest-900 mb-2">Reset password</h1>
            <p className="font-body text-sm text-forest-600/70">
              Enter the OTP from your email and choose a new password.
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
              required
              autoComplete="email"
              icon={
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
              }
            />

            <InputField
              label="Reset OTP"
              id="otp"
              type="text"
              placeholder="Enter 6-digit OTP"
              value={otp}
              onChange={(e) => {
                setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))
                setError('')
              }}
              required
              hint="Use the 6-digit OTP sent to your email"
              autoComplete="one-time-code"
              icon={
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 12h6m-6 4h6M7 4h10a2 2 0 012 2v12a2 2 0 01-2 2H7a2 2 0 01-2-2V6a2 2 0 012-2z" />
                </svg>
              }
            />

            <InputField
              label="New Password"
              id="newPassword"
              type={showPassword ? 'text' : 'password'}
              placeholder="Enter new password"
              value={newPassword}
              onChange={(e) => { setNewPassword(e.target.value); setError('') }}
              required
              autoComplete="new-password"
              icon={
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2h-1V9a5 5 0 00-10 0v2H6a2 2 0 00-2 2v6a2 2 0 002 2zm3-10V9a3 3 0 116 0v2H9z" />
                </svg>
              }
              rightElement={passwordToggleButton(showPassword, setShowPassword)}
            />

            <InputField
              label="Confirm New Password"
              id="confirmPassword"
              type={showConfirmPassword ? 'text' : 'password'}
              placeholder="Re-enter new password"
              value={confirmPassword}
              onChange={(e) => { setConfirmPassword(e.target.value); setError('') }}
              required
              autoComplete="new-password"
              icon={
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2h-1V9a5 5 0 00-10 0v2H6a2 2 0 00-2 2v6a2 2 0 002 2zm3-10V9a3 3 0 116 0v2H9z" />
                </svg>
              }
              rightElement={passwordToggleButton(showConfirmPassword, setShowConfirmPassword)}
            />

            {error && (
              <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
                <svg className="w-4 h-4 text-red-500 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                <p className="font-body text-xs text-red-600">{error}</p>
              </div>
            )}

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
                  Resetting password...
                </>
              ) : 'Reset Password'}
            </button>
          </form>

          <div className="mt-6 bg-sand-50 border border-sand-200 rounded-xl px-4 py-3">
            <p className="font-body text-xs text-forest-700/60 leading-relaxed">
              The OTP expires in <span className="font-semibold">10 minutes</span>. If needed, request a fresh OTP from the forgot password page.
            </p>
          </div>

          <p className="font-body text-sm text-center text-forest-600/60 mt-6">
            Need a new OTP?{' '}
            <Link to="/forgot-password" className="text-forest-800 font-semibold hover:text-rust-500 transition-colors">
              Go back
            </Link>
          </p>
        </>
      )}
    </AuthLayout>
  )
}
