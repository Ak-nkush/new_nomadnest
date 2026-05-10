import { useState } from 'react'
import { authAPI } from '../../services/api'
import { Link, useNavigate } from 'react-router-dom'
import AuthLayout from '../../components/auth/AuthLayout'
import InputField from '../../components/auth/InputField'
import { useAuth } from '../../context/AuthContext'

export default function LoginPage() {
  const navigate = useNavigate()
  const { login } = useAuth()

  const [form, setForm] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [loginError, setLoginError] = useState('')

  const set = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }))
    setErrors((err) => ({ ...err, [field]: '' }))
    setLoginError('')
  }

  const validate = () => {
    const newErrors = {}
    if (!form.email.includes('@')) newErrors.email = 'Enter a valid email address'
    if (!form.password) newErrors.password = 'Password is required'
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e) => {
    e?.preventDefault()
    if (!validate()) return
    setLoading(true)
    setLoginError('')

    try {
      const res = await authAPI.login({ email: form.email, password: form.password })
      const authData = res?.data || res

      if (authData?.requiresOTP) {
        navigate('/verify-otp', {
          state: {
            email: authData.email || form.email,
            otpType: authData.otpType || 'loginTwoFactor',
            source: 'login',
          }
        })
        return
      }

      if (!authData?.user || !authData?.token) {
        throw new Error('Unexpected response from server')
      }

      login(authData.user, authData.token)
      if (authData.user.isProfileComplete) {
        navigate('/dashboard')
      } else {
        navigate('/complete-profile')
      }
    } catch (err) {
      if (err.message.includes('not verified')) {
        navigate('/verify-otp', { state: { email: form.email, otpType: 'emailVerification', source: 'register' } })
      } else {
        setLoginError(err.message)
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout>
      <div className="mb-8">
        <h1 className="font-display font-black text-3xl text-forest-900 mb-1">
          Welcome back
        </h1>
        <p className="font-body text-sm text-forest-600/70">
          Log in to find your next travel companion.
        </p>
      </div>

      {loginError && (
        <div className="mb-4 bg-red-50 border border-red-200 rounded-xl px-4 py-3 flex items-center gap-2">
          <svg className="w-4 h-4 text-red-500 shrink-0" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
          <p className="font-body text-xs text-red-600">{loginError}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <InputField
          label="Institutional Email"
          id="email"
          type="email"
          placeholder="you@college.edu"
          value={form.email}
          onChange={set('email')}
          error={errors.email}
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
          placeholder="Your password"
          value={form.password}
          onChange={set('password')}
          error={errors.password}
          required
          autoComplete="current-password"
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

        <div className="flex justify-end -mt-1">
          <Link
            to="/forgot-password"
            className="font-body text-xs text-forest-600/60 hover:text-rust-500 transition-colors"
          >
            Forgot password?
          </Link>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-forest-800 text-cream font-body font-semibold text-sm py-4 rounded-xl hover:bg-rust-500 transition-all duration-300 mt-2 flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {loading ? (
            <>
              <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              Logging in...
            </>
          ) : (
            <>
              Log in
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
              </svg>
            </>
          )}
        </button>

      </form>

      <p className="font-body text-sm text-center text-forest-600/60 mt-6">
        New to NomadNest?{' '}
        <Link to="/register" className="text-forest-800 font-semibold hover:text-rust-500 transition-colors">
          Create account
        </Link>
      </p>
    </AuthLayout>
  )
}
