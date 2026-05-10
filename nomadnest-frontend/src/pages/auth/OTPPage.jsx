import { useState, useRef, useEffect } from 'react'
import { useLocation, useNavigate, Link } from 'react-router-dom'
import AuthLayout from '../../components/auth/AuthLayout'
import { authAPI } from '../../services/api'
import { useAuth } from '../../context/AuthContext'

export default function OTPPage() {
  const { state } = useLocation()
  const navigate = useNavigate()
  const { login } = useAuth()
  const email = state?.email || ''
  const otpType = state?.otpType || 'emailVerification'
  const isLoginTwoFactor = otpType === 'loginTwoFactor'

  const [otp, setOtp] = useState(['', '', '', '', '', ''])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [resendTimer, setResendTimer] = useState(30)
  const [resending, setResending] = useState(false)
  const [success, setSuccess] = useState(false)

  const inputRefs = useRef([])

  useEffect(() => {
    if (!email) {
      navigate('/login', { replace: true })
    }
  }, [email, navigate])

  useEffect(() => {
    if (resendTimer === 0) return
    const t = setTimeout(() => setResendTimer((r) => r - 1), 1000)
    return () => clearTimeout(t)
  }, [resendTimer])

  const routeAfterVerify = (user, token) => {
    login(user, token)
    if (user?.isProfileComplete) {
      navigate('/dashboard', { replace: true })
    } else {
      navigate('/complete-profile', { replace: true })
    }
  }

  const handleChange = (index, value) => {
    if (!/^\d*$/.test(value)) return
    const newOtp = [...otp]
    newOtp[index] = value.slice(-1)
    setOtp(newOtp)
    setError('')

    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus()
    }

    if (newOtp.every((d) => d !== '') && value) {
      handleVerify(newOtp.join(''))
    }
  }

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus()
    }
    if (e.key === 'ArrowLeft' && index > 0) inputRefs.current[index - 1]?.focus()
    if (e.key === 'ArrowRight' && index < 5) inputRefs.current[index + 1]?.focus()
  }

  const handlePaste = (e) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6)
    if (pasted.length === 6) {
      const newOtp = pasted.split('')
      setOtp(newOtp)
      inputRefs.current[5]?.focus()
      handleVerify(pasted)
    }
  }

  const handleVerify = async (code) => {
    if (!email || code.length !== 6) return
    setLoading(true)
    setError('')
    try {
      const res = isLoginTwoFactor
        ? await authAPI.verifyLoginOTP({ email, otp: code })
        : await authAPI.verifyOTP({ email, otp: code })
      const authData = res?.data || res
      const { token, user } = authData || {}
      if (!token || !user) {
        setError('Unexpected response from server')
        setLoading(false)
        return
      }
      setSuccess(true)
      setLoading(false)
      setTimeout(() => routeAfterVerify(user, token), 800)
    } catch (err) {
      setError(err.message || 'Invalid OTP. Please try again.')
      setOtp(['', '', '', '', '', ''])
      inputRefs.current[0]?.focus()
      setLoading(false)
    }
  }

  const handleResend = async () => {
    if (!email) return
    setResending(true)
    setError('')
    try {
      await authAPI.resendOTP({ email, type: otpType })
      setResendTimer(30)
      setOtp(['', '', '', '', '', ''])
      inputRefs.current[0]?.focus()
    } catch (err) {
      setError(err.message || 'Could not resend code')
    } finally {
      setResending(false)
    }
  }

  return (
    <AuthLayout>
      {success ? (
        <div className="text-center py-8">
          <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-5">
            <svg className="w-8 h-8 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="font-display font-black text-2xl text-forest-900 mb-2">
            {isLoginTwoFactor ? 'Login Verified!' : 'Email Verified!'}
          </h2>
          <p className="font-body text-sm text-forest-600/70">Redirecting…</p>
          <div className="mt-4 flex justify-center">
            <svg className="w-5 h-5 animate-spin text-forest-700" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
          </div>
        </div>
      ) : (
        <>
          <div className="mb-8">
            <div className="w-14 h-14 bg-sand-100 rounded-2xl flex items-center justify-center mb-5">
              <svg className="w-7 h-7 text-forest-800" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
            </div>
            <h1 className="font-display font-black text-3xl text-forest-900 mb-2">
              {isLoginTwoFactor ? 'Check your email' : 'Check your inbox'}
            </h1>
            <p className="font-body text-sm text-forest-600/70 leading-relaxed">
              {isLoginTwoFactor ? 'We sent a 6-digit login code to ' : 'We sent a 6-digit verification code to '}
              <span className="font-semibold text-forest-800 break-all">{email}</span>
            </p>
          </div>

          <div className="mb-6">
            <div className="flex gap-2.5 justify-between" onPaste={handlePaste}>
              {otp.map((digit, i) => (
                <input
                  key={i}
                  ref={(el) => (inputRefs.current[i] = el)}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleChange(i, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(i, e)}
                  className={`
                    w-12 h-14 text-center font-mono text-xl font-bold rounded-xl border-2 outline-none transition-all duration-200
                    ${error
                      ? 'border-red-300 bg-red-50 text-red-600'
                      : digit
                        ? 'border-forest-700 bg-forest-700/5 text-forest-900'
                        : 'border-sand-200 bg-white text-forest-900 focus:border-forest-700 focus:ring-2 focus:ring-forest-700/10'
                    }
                    ${loading ? 'opacity-50 cursor-not-allowed' : ''}
                  `}
                  disabled={loading}
                  autoFocus={i === 0}
                />
              ))}
            </div>

            {error && (
              <div className="mt-3 flex items-center gap-2 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
                <svg className="w-4 h-4 text-red-500 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                <p className="font-body text-xs text-red-600">{error}</p>
              </div>
            )}
          </div>

          <button
            onClick={() => handleVerify(otp.join(''))}
            disabled={otp.some((d) => !d) || loading}
            className="w-full bg-forest-800 text-cream font-body font-semibold text-sm py-4 rounded-xl hover:bg-rust-500 transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed mb-4"
          >
            {loading ? (
              <>
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Verifying...
              </>
            ) : (
              isLoginTwoFactor ? 'Verify Login' : 'Verify Email'
            )}
          </button>

          <div className="text-center">
            <p className="font-body text-sm text-forest-600/60 mb-1">Didn't receive the code?</p>
            {resendTimer > 0 ? (
              <p className="font-mono text-sm text-sand-500">
                Resend in <span className="text-forest-800 font-semibold">{resendTimer}s</span>
              </p>
            ) : (
              <button
                onClick={handleResend}
                disabled={resending}
                className="font-body text-sm font-semibold text-forest-800 hover:text-rust-500 transition-colors disabled:opacity-50"
              >
                {resending ? 'Sending...' : 'Resend OTP'}
              </button>
            )}
          </div>

          <div className="mt-6 bg-sand-50 border border-sand-200 rounded-xl px-4 py-3">
            <p className="font-body text-xs text-forest-700/60 leading-relaxed">
              The OTP expires in <span className="font-semibold">10 minutes</span>. Check your spam/junk folder if you don't see it.
            </p>
          </div>

          <p className="font-body text-sm text-center text-forest-600/60 mt-6">
            Wrong email?{' '}
            <Link to={isLoginTwoFactor ? '/login' : '/register'} className="text-forest-800 font-semibold hover:text-rust-500 transition-colors">
              Go back
            </Link>
          </p>
        </>
      )}
    </AuthLayout>
  )
}
