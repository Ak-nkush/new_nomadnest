import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { userAPI } from '../../services/api'

// ─── Shared components ────────────────────────────────────────────────────────

function InputField({ label, id, type = 'text', placeholder, value, onChange, hint, error, rightElement, required }) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={id} className="font-body text-sm font-medium text-forest-800">
          {label}{required && <span className="text-rust-500 ml-0.5">*</span>}
        </label>
      )}
      <div className="relative">
        <input id={id} type={type} placeholder={placeholder} value={value} onChange={onChange}
          className={`w-full font-body text-sm text-forest-900 bg-white border rounded-xl px-4 py-3 placeholder:text-sand-400 outline-none transition-all
            ${error ? 'border-red-300 focus:border-red-400 focus:ring-2 focus:ring-red-100' : 'border-sand-200 focus:border-forest-700 focus:ring-2 focus:ring-forest-700/10'}
            ${rightElement ? 'pr-12' : ''}
          `}
        />
        {rightElement && <div className="absolute right-3.5 top-1/2 -translate-y-1/2">{rightElement}</div>}
      </div>
      {error && <p className="font-body text-xs text-red-500 flex items-center gap-1">
        <svg className="w-3 h-3 shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" /></svg>
        {error}
      </p>}
      {hint && !error && <p className="font-body text-xs text-forest-600/50">{hint}</p>}
    </div>
  )
}

function Toggle({ checked, onChange, label, sublabel }) {
  return (
    <div className="flex items-center justify-between gap-4 py-1">
      <div>
        <p className="font-body text-sm font-medium text-forest-800">{label}</p>
        {sublabel && <p className="font-body text-xs text-forest-600/60 mt-0.5">{sublabel}</p>}
      </div>
      <button type="button" onClick={() => onChange(!checked)}
        className={`relative w-11 h-6 rounded-full transition-all duration-300 shrink-0 ${checked ? 'bg-forest-800' : 'bg-sand-200'}`}>
        <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow-sm transition-all duration-300 ${checked ? 'translate-x-5' : 'translate-x-0'}`} />
      </button>
    </div>
  )
}

function SaveBtn({ loading, saved, onClick, label = 'Save Changes', danger = false }) {
  return (
    <button onClick={onClick} disabled={loading || saved}
      className={`flex items-center gap-2 font-body text-sm font-semibold px-6 py-3 rounded-xl transition-all duration-300 disabled:opacity-60 ${
        saved ? 'bg-emerald-500 text-white' :
        danger ? 'bg-red-600 text-white hover:bg-red-700' :
        'bg-forest-800 text-cream hover:bg-rust-500 shadow-sm hover:shadow-md'
      }`}>
      {saved ? (
        <><svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>Saved!</>
      ) : loading ? (
        <><svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>Saving...</>
      ) : label}
    </button>
  )
}

function SectionCard({ children, className = '' }) {
  return (
    <div className={`bg-white border border-sand-200 rounded-2xl p-6 sm:p-8 ${className}`}>
      {children}
    </div>
  )
}

function SectionTitle({ title, subtitle }) {
  return (
    <div className="mb-6 pb-5 border-b border-sand-100">
      <h2 className="font-display font-bold text-2xl text-forest-900">{title}</h2>
      {subtitle && <p className="font-body text-sm text-forest-600/70 mt-1">{subtitle}</p>}
    </div>
  )
}

// ─── EyeIcon toggle ───────────────────────────────────────────────────────────
function EyeBtn({ show, onToggle }) {
  return (
    <button type="button" onClick={onToggle} className="text-sand-400 hover:text-forest-700 transition-colors">
      {show
        ? <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" /></svg>
        : <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
      }
    </button>
  )
}

// ════════════════════════════════════════════════════════════
// SECTION PAGES
// ════════════════════════════════════════════════════════════

function ChangePasswordSection() {
  const [form, setForm] = useState({ current: '', newPass: '', confirm: '' })
  const [show, setShow] = useState({ current: false, newPass: false, confirm: false })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [saved, setSaved] = useState(false)

  const set = f => e => { setForm(p => ({ ...p, [f]: e.target.value })); setErrors(er => ({ ...er, [f]: '' })) }
  const toggleShow = f => setShow(p => ({ ...p, [f]: !p[f] }))

  const strength = form.newPass.length === 0 ? 0
    : form.newPass.length < 6 ? 1
    : form.newPass.length < 10 ? 2
    : form.newPass.match(/[A-Z]/) && form.newPass.match(/[0-9]/) ? 4 : 3
  const strengthData = [
    null,
    { label: 'Weak',   bar: 'bg-red-400',     text: 'text-red-500' },
    { label: 'Fair',   bar: 'bg-yellow-400',  text: 'text-yellow-600' },
    { label: 'Good',   bar: 'bg-blue-400',    text: 'text-blue-600' },
    { label: 'Strong', bar: 'bg-emerald-500', text: 'text-emerald-600' },
  ]

  const handleSave = async () => {
    const e = {}
    if (!form.current) e.current = 'Enter your current password'
    if (form.newPass.length < 8) e.newPass = 'At least 8 characters required'
    if (form.newPass !== form.confirm) e.confirm = 'Passwords do not match'
    setErrors(e)
    if (Object.keys(e).length > 0) return
    setLoading(true)
    try {
      await userAPI.changePassword({ currentPassword: form.current, newPassword: form.newPass })
      setSaved(true)
      setForm({ current: '', newPass: '', confirm: '' })
      setTimeout(() => setSaved(false), 3000)
    } catch (err) {
      setErrors((prev) => ({ ...prev, current: err.message || 'Could not update password' }))
    } finally {
      setLoading(false)
    }
  }

  return (
    <SectionCard>
      <SectionTitle title="Change Password" subtitle="Choose a strong password with at least 8 characters, numbers and uppercase letters." />
      <div className="max-w-md flex flex-col gap-5">
        <InputField label="Current Password" id="current" type={show.current ? 'text' : 'password'}
          placeholder="Enter your current password" value={form.current} onChange={set('current')}
          error={errors.current} required
          rightElement={<EyeBtn show={show.current} onToggle={() => toggleShow('current')} />} />

        <InputField label="New Password" id="newPass" type={show.newPass ? 'text' : 'password'}
          placeholder="Minimum 8 characters" value={form.newPass} onChange={set('newPass')}
          error={errors.newPass} required
          rightElement={<EyeBtn show={show.newPass} onToggle={() => toggleShow('newPass')} />} />

        {form.newPass.length > 0 && (
          <div>
            <div className="flex gap-1.5 mb-1.5">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${i <= strength ? strengthData[strength].bar : 'bg-sand-100'}`} />
              ))}
            </div>
            <p className={`font-mono text-xs font-semibold ${strengthData[strength]?.text}`}>
              {strengthData[strength]?.label} password
            </p>
          </div>
        )}

        <InputField label="Confirm New Password" id="confirm" type={show.confirm ? 'text' : 'password'}
          placeholder="Re-enter your new password" value={form.confirm} onChange={set('confirm')}
          error={errors.confirm} required
          rightElement={<EyeBtn show={show.confirm} onToggle={() => toggleShow('confirm')} />} />

        <div className="bg-sand-50 border border-sand-200 rounded-xl p-4">
          <p className="font-body text-xs font-semibold text-forest-800 mb-2">Password tips</p>
          {['At least 8 characters', 'Mix of uppercase and lowercase', 'Include numbers or symbols', 'Never reuse old passwords'].map(tip => (
            <div key={tip} className="flex items-center gap-2 mb-1">
              <div className="w-1 h-1 rounded-full bg-rust-400 shrink-0" />
              <p className="font-body text-xs text-forest-600/70">{tip}</p>
            </div>
          ))}
        </div>

        <div className="flex justify-end pt-2">
          <SaveBtn loading={loading} saved={saved} onClick={handleSave} />
        </div>
      </div>
    </SectionCard>
  )
}

function ChangeEmailSection({ user, onUserUpdated }) {
  const [step, setStep] = useState(1)
  const [newEmail, setNewEmail] = useState('')
  const [otp, setOtp] = useState(['', '', '', '', '', ''])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [resendTimer, setResendTimer] = useState(0)

  const startTimer = () => {
    setResendTimer(30)
    const t = setInterval(() => setResendTimer(v => { if (v <= 1) { clearInterval(t); return 0 } return v - 1 }), 1000)
  }

  const handleSendOTP = async () => {
    if (!newEmail.includes('@') || !newEmail.includes('.')) { setError('Enter a valid institutional email'); return }
    setLoading(true); setError('')
    try {
      await userAPI.requestEmailChange({ newEmail })
      setStep(2)
      startTimer()
    } catch (err) {
      setError(err.message || 'Could not send verification code')
    } finally {
      setLoading(false)
    }
  }

  const handleOTPChange = (i, val) => {
    if (!/^\d*$/.test(val)) return
    const n = [...otp]; n[i] = val.slice(-1); setOtp(n)
    if (val && i < 5) document.getElementById(`email-otp-${i + 1}`)?.focus()
    if (n.every(d => d !== '') && val) handleVerify(n.join(''))
  }

  const handleVerify = async (otpValue = otp.join('')) => {
    setLoading(true)
    setError('')
    try {
      const updatedUser = await userAPI.verifyEmailChange({ newEmail, otp: otpValue })
      onUserUpdated?.(updatedUser?.data || updatedUser)
      setStep(3)
    } catch (err) {
      setError(err.message || 'Could not verify code')
    } finally {
      setLoading(false)
    }
  }

  return (
    <SectionCard>
      <SectionTitle title="Change Email Address" subtitle="Your new email must be a recognized university or college domain." />
      <div className="max-w-md">

        {step === 1 && (
          <div className="flex flex-col gap-5">
            <div className="bg-sand-50 border border-sand-200 rounded-xl px-4 py-3">
              <p className="font-body text-xs text-forest-600/70 mb-0.5">Current email</p>
              <p className="font-body text-sm font-semibold text-forest-900">{user?.email || '—'}</p>
            </div>
            <InputField label="New Institutional Email" id="newEmail" type="email"
              placeholder="you@newcollege.edu" value={newEmail}
              onChange={e => { setNewEmail(e.target.value); setError('') }} error={error} required
              hint="Must be a recognized university or college domain" />
            <div className="flex justify-end">
              <button onClick={handleSendOTP} disabled={loading}
                className="flex items-center gap-2 bg-forest-800 text-cream font-body text-sm font-semibold px-6 py-3 rounded-xl hover:bg-rust-500 transition-all disabled:opacity-60">
                {loading ? 'Sending OTP...' : 'Send Verification Code →'}
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="flex flex-col gap-5">
            <div className="bg-blue-50 border border-blue-200 rounded-xl px-4 py-3 flex items-start gap-3">
              <span className="text-xl shrink-0">📧</span>
              <div>
                <p className="font-body text-sm font-semibold text-blue-800">Check your new inbox</p>
                <p className="font-body text-xs text-blue-700/80 mt-0.5">
                  We sent a 6-digit code to <span className="font-semibold">{newEmail}</span>
                </p>
              </div>
            </div>

            <div>
              <label className="font-body text-sm font-medium text-forest-800 mb-3 block">Enter verification code</label>
              <div className="flex gap-2.5" onPaste={e => {
                const p = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6)
                if (p.length === 6) {
                  setOtp(p.split(''))
                  handleVerify(p)
                }
              }}>
                {otp.map((d, i) => (
                  <input key={i} id={`email-otp-${i}`} type="text" inputMode="numeric" maxLength={1} value={d}
                    onChange={e => handleOTPChange(i, e.target.value)}
                    onKeyDown={e => e.key === 'Backspace' && !otp[i] && i > 0 && document.getElementById(`email-otp-${i - 1}`)?.focus()}
                    className="w-12 h-14 text-center font-mono text-xl font-bold rounded-xl border-2 border-sand-200 focus:border-forest-700 focus:ring-2 focus:ring-forest-700/10 outline-none transition-all bg-white text-forest-900"
                    autoFocus={i === 0}
                  />
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between">
              <button onClick={() => { setStep(1); setOtp(['', '', '', '', '', '']) }}
                className="font-body text-xs text-sand-500 hover:text-forest-700 transition-colors flex items-center gap-1">
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16l-4-4m0 0l4-4m-4 4h18" /></svg>
                Change email
              </button>
              {resendTimer > 0
                ? <p className="font-mono text-xs text-sand-400">Resend in {resendTimer}s</p>
                : <button onClick={handleSendOTP} className="font-body text-xs font-semibold text-forest-800 hover:text-rust-500 transition-colors">Resend OTP</button>
              }
            </div>

            <div className="flex justify-end">
              <button onClick={() => handleVerify()} disabled={otp.some(d => !d) || loading}
                className="flex items-center gap-2 bg-forest-800 text-cream font-body text-sm font-semibold px-6 py-3 rounded-xl hover:bg-rust-500 transition-all disabled:opacity-50">
                {loading ? 'Verifying...' : 'Verify & Update Email'}
              </button>
            </div>
            {error && <p className="font-body text-xs text-red-500">{error}</p>}
          </div>
        )}

        {step === 3 && (
          <div className="flex flex-col items-center gap-4 py-8 text-center">
            <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center">
              <svg className="w-8 h-8 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <div>
              <p className="font-display font-bold text-xl text-forest-900 mb-1">Email updated!</p>
              <p className="font-body text-sm text-forest-600/70">
                Your email is now <span className="font-semibold text-forest-900">{newEmail}</span>
              </p>
            </div>
            <button onClick={() => { setStep(1); setNewEmail(''); setOtp(['', '', '', '', '', '']) }}
              className="font-body text-xs text-sand-500 hover:text-forest-700 transition-colors mt-2">
              Change again
            </button>
          </div>
        )}
      </div>
    </SectionCard>
  )
}

function TwoFactorSection({ user, onUserUpdated }) {
  const [enabled, setEnabled] = useState(Boolean(user?.twoFactorEnabled))
  const [loading, setLoading] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    setEnabled(Boolean(user?.twoFactorEnabled))
  }, [user?.twoFactorEnabled])

  const handleToggle = async (val) => {
    setLoading(true)
    setError('')
    try {
      const updatedUser = await userAPI.setTwoFactor(val)
      setEnabled(val)
      onUserUpdated?.(updatedUser?.data || updatedUser)
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } catch (err) {
      setError(err.message || 'Could not update 2FA')
    } finally {
      setLoading(false)
    }
  }

  return (
    <SectionCard>
      <SectionTitle title="Two-Factor Authentication" subtitle="Add an extra layer of security. When enabled, each login requires a one-time code sent to your email." />
      <div className="max-w-lg flex flex-col gap-6">

        <div className="flex items-center justify-between p-5 bg-sand-50 border border-sand-200 rounded-2xl gap-4">
          <div className="flex items-center gap-4">
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-2xl transition-all ${enabled ? 'bg-forest-800' : 'bg-sand-100 border border-sand-200'}`}>
              {enabled ? '🔐' : '🔓'}
            </div>
            <div>
              <p className="font-display font-bold text-base text-forest-900">
                {enabled ? '2FA is Active' : '2FA is Disabled'}
              </p>
              <p className="font-body text-xs text-forest-600/60 mt-0.5">
                {enabled ? 'Your account has an extra security layer' : 'Your account is protected by password only'}
              </p>
            </div>
          </div>
          <Toggle checked={enabled} onChange={handleToggle} label="" />
        </div>

        <div className="flex flex-col gap-3">
          <p className="font-mono text-xs uppercase tracking-wide text-sand-500">How it works</p>
          {[
            { step: '1', text: 'You log in with your email and password as usual' },
            { step: '2', text: 'NomadNest sends a 6-digit OTP to your institutional email' },
            { step: '3', text: 'Enter the OTP to complete login — valid for 10 minutes' },
          ].map(item => (
            <div key={item.step} className="flex items-start gap-3">
              <div className="w-6 h-6 rounded-full bg-forest-800 text-cream font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                {item.step}
              </div>
              <p className="font-body text-sm text-forest-700/80 leading-relaxed">{item.text}</p>
            </div>
          ))}
        </div>

        {enabled && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 flex items-start gap-3">
            <svg className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M2.166 4.999A11.954 11.954 0 0010 1.944 11.954 11.954 0 0017.834 5c.11.65.166 1.32.166 2.001 0 5.225-3.34 9.67-8 11.317C5.34 16.67 2 12.225 2 7c0-.682.057-1.35.166-2.001zm11.541 3.708a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
            <p className="font-body text-sm text-emerald-700">
              2FA is enabled. A 6-digit code will be sent to <span className="font-semibold">{user?.email || 'your email'}</span> on every login.
            </p>
          </div>
        )}

        {loading && <p className="font-mono text-xs text-sand-400 animate-pulse">Updating security settings...</p>}
        {saved && !loading && (
          <p className="font-body text-sm text-emerald-600 flex items-center gap-1.5">
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
            Settings saved
          </p>
        )}
        {error && <p className="font-body text-xs text-red-500">{error}</p>}
      </div>
    </SectionCard>
  )
}

function NotificationsSection({ user, onUserUpdated }) {
  const [prefs, setPrefs] = useState({
    tripStartEmail: true, tripEndEmail: true, overdueEmail: true,
    tripStartSMS: false, tripEndSMS: false, overdueSMS: true,
    connectionRequests: true, newMessages: true, reviewReminders: true, platformUpdates: false,
    sms: {
      newMatch: false,
      newConnectionRequest: false,
      newMessage: false,
      tripMergeRequest: false,
    },
  })
  const [loading, setLoading] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (user?.notificationSettings) {
      setPrefs((prev) => ({
        ...prev,
        ...user.notificationSettings,
        sms: {
          ...prev.sms,
          ...(user.notificationSettings.sms || {}),
        },
      }))
    }
  }, [user?.notificationSettings])

  const toggle = key => setPrefs(p => ({ ...p, [key]: !p[key] }))
  const toggleSMS = key => setPrefs(p => ({ ...p, sms: { ...p.sms, [key]: !p.sms[key] } }))

  const handleSave = async () => {
    setLoading(true)
    setError('')
    try {
      const updatedUser = await userAPI.updateNotifications(prefs)
      onUserUpdated?.(updatedUser?.data || updatedUser)
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } catch (err) {
      setError(err.message || 'Could not save notification preferences')
    } finally {
      setLoading(false)
    }
  }

  const groups = [
    {
      title: '🆘 Trip Safety Alerts',
      desc: 'Notifications sent to your emergency contact when trip events occur.',
      items: [
        { key: 'tripStartEmail', label: 'Trip start — Email', sub: 'Email when your trip begins' },
        { key: 'tripEndEmail', label: 'Trip end — Email', sub: 'Email when your trip ends' },
        { key: 'overdueEmail', label: 'Overdue alert — Email', sub: 'Email if no check-in 24hrs after return date' },
        { key: 'tripStartSMS', label: 'Trip start — SMS', sub: 'SMS when your trip begins' },
        { key: 'overdueSMS', label: 'Overdue alert — SMS', sub: 'SMS if no check-in 24hrs after return date' },
      ],
    },
    {
      title: '💬 Activity Notifications',
      desc: 'Alerts for activity on your NomadNest account.',
      items: [
        { key: 'connectionRequests', label: 'Connection requests', sub: 'When a student sends you a connection request' },
        { key: 'newMessages', label: 'New messages', sub: 'When you receive a new chat message' },
        { key: 'reviewReminders', label: 'Review reminders', sub: 'Reminder to review a companion after a completed trip' },
        { key: 'platformUpdates', label: 'Platform updates', sub: 'NomadNest news, features and announcements' },
      ],
    },
    {
      title: '📱 SMS Activity Alerts',
      desc: 'Optional SMS alerts for the four Twilio-backed events supported by NomadNest.',
      items: [
        { key: 'newMatch', type: 'sms', label: 'New match found', sub: 'SMS when a new compatible trip match is found' },
        { key: 'newConnectionRequest', type: 'sms', label: 'New connection request', sub: 'SMS when someone sends you a connection request' },
        { key: 'newMessage', type: 'sms', label: 'New message', sub: 'SMS when you receive a message while offline' },
        { key: 'tripMergeRequest', type: 'sms', label: 'Trip merge update', sub: 'SMS when your trip is merged into a group' },
      ],
    },
  ]

  return (
    <SectionCard>
      <SectionTitle title="Notification Preferences" subtitle="Control what NomadNest sends you and when." />
      <div className="max-w-lg flex flex-col gap-8">
        {groups.map(group => (
          <div key={group.title}>
            <div className="mb-4">
              <p className="font-display font-bold text-base text-forest-900">{group.title}</p>
              <p className="font-body text-xs text-forest-600/60 mt-0.5">{group.desc}</p>
            </div>
            <div className="bg-white border border-sand-100 rounded-2xl divide-y divide-sand-100 overflow-hidden">
              {group.items.map(item => (
                <div key={item.key} className="px-5 py-4">
                  <Toggle
                    checked={item.type === 'sms' ? prefs.sms?.[item.key] : prefs[item.key]}
                    onChange={() => item.type === 'sms' ? toggleSMS(item.key) : toggle(item.key)}
                    label={item.label}
                    sublabel={item.sub}
                  />
                </div>
              ))}
            </div>
          </div>
        ))}
        <div className="flex justify-end pt-2 border-t border-sand-100">
          <SaveBtn loading={loading} saved={saved} onClick={handleSave} />
        </div>
        {error && <p className="font-body text-xs text-red-500">{error}</p>}
      </div>
    </SectionCard>
  )
}

function ReverificationSection({ user, onUserUpdated }) {
  const expiryDate = user?.verificationExpiresAt || '2026-09-01'
  const daysLeft = Math.ceil((new Date(expiryDate) - new Date()) / (1000 * 60 * 60 * 24))
  const isExpiringSoon = daysLeft <= 60
  const isExpired = daysLeft <= 0
  const [file, setFile] = useState(null)
  const [loading, setLoading] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')

  const handleUpload = async () => {
    if (!file) return
    setLoading(true)
    setError('')
    try {
      const formData = new FormData()
      formData.append('studentId', file)
      const updatedUser = await userAPI.submitReverification(formData)
      onUserUpdated?.(updatedUser?.data || updatedUser)
      setSaved(true)
      setFile(null)
      setTimeout(() => setSaved(false), 3000)
    } catch (err) {
      setError(err.message || 'Could not upload verification document')
    } finally {
      setLoading(false)
    }
  }

  return (
    <SectionCard>
      <SectionTitle title="Annual Re-verification" subtitle="Your student status must be re-verified every 12 months to maintain your verified badge." />
      <div className="max-w-lg flex flex-col gap-6">

        <div className={`rounded-2xl p-5 border flex items-start gap-4 ${
          isExpired ? 'bg-red-50 border-red-200' :
          isExpiringSoon ? 'bg-amber-50 border-amber-200' :
          'bg-emerald-50 border-emerald-200'
        }`}>
          <span className="text-3xl shrink-0">{isExpired ? '❌' : isExpiringSoon ? '⚠️' : '✅'}</span>
          <div>
            <p className={`font-display font-bold text-lg mb-1 ${
              isExpired ? 'text-red-700' : isExpiringSoon ? 'text-amber-800' : 'text-emerald-800'
            }`}>
              {isExpired ? 'Verification Expired' : isExpiringSoon ? `Expires in ${daysLeft} days` : 'Verification Current'}
            </p>
            <p className={`font-body text-sm mb-3 ${
              isExpired ? 'text-red-600/80' : isExpiringSoon ? 'text-amber-700/80' : 'text-emerald-700/80'
            }`}>
              {isExpired
                ? 'Your student verification has expired. Re-upload your document to restore your verified badge.'
                : `Your verification expires on ${new Date(expiryDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}.`
              }
            </p>
            {!isExpired && (
              <div>
                <div className="w-48 bg-white/60 rounded-full h-1.5 overflow-hidden">
                  <div className={`h-1.5 rounded-full transition-all ${isExpiringSoon ? 'bg-amber-500' : 'bg-emerald-500'}`}
                    style={{ width: `${Math.min(100, (daysLeft / 365) * 100)}%` }} />
                </div>
                <p className={`font-mono text-xs mt-1 ${isExpiringSoon ? 'text-amber-600' : 'text-emerald-600'}`}>
                  {daysLeft} days remaining
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="bg-sand-50 border border-sand-200 rounded-2xl p-5">
          <p className="font-body text-sm font-semibold text-forest-800 mb-3">What happens when verification expires?</p>
          <div className="flex flex-col gap-2">
            {[
              'Your Gold/Green badge reverts to Yellow (email verified only)',
              'You appear lower in match results and discover feeds',
              'Some features may be restricted until re-verified',
            ].map(item => (
              <div key={item} className="flex items-start gap-2">
                <svg className="w-4 h-4 text-rust-500 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <p className="font-body text-xs text-forest-700/70">{item}</p>
              </div>
            ))}
          </div>
        </div>

        <div>
          <p className="font-body text-sm font-semibold text-forest-800 mb-3">Start a re-verification review</p>
          <label className="border-2 border-dashed border-sand-300 rounded-2xl p-8 text-center hover:border-forest-700/40 hover:bg-sand-50 transition-all cursor-pointer block">
            <span className="text-3xl block mb-2">🪪</span>
            <p className="font-body text-sm font-semibold text-forest-800 mb-1">
              {file ? file.name : 'Click to upload a current student document'}
            </p>
            <p className="font-body text-xs text-sand-500">Student ID, ABC ID, Enrollment Letter or Library Card</p>
            <p className="font-mono text-xs text-sand-400 mt-1">JPG, PNG, PDF · Max 10MB</p>
            <input type="file" accept="image/*,.pdf" className="hidden" onChange={(e) => setFile(e.target.files?.[0] || null)} />
          </label>
          <div className="flex justify-end mt-3">
            <SaveBtn loading={loading} saved={saved} onClick={handleUpload} label="Submit Re-verification Request" />
          </div>
          {error && <p className="font-body text-xs text-red-500 mt-2">{error}</p>}
          <p className="font-body text-xs text-forest-600/60 mt-2">
            This creates a dedicated annual re-verification request for admin review. Documents are reviewed within 24–48 hours.
          </p>
        </div>
      </div>
    </SectionCard>
  )
}

function DeleteAccountSection() {
  const { logout } = useAuth()
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  const [confirm, setConfirm] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleDelete = async () => {
    if (confirm !== 'DELETE') return
    setLoading(true)
    setError('')
    try {
      await userAPI.deleteMyAccount({ password })
      logout()
      navigate('/')
    } catch (err) {
      setError(err.message || 'Could not delete account')
      setLoading(false)
    }
  }

  return (
    <SectionCard className="border-red-200">
      <SectionTitle title="Delete Account" subtitle="Permanently delete your NomadNest account. This action cannot be undone." />
      <div className="max-w-lg flex flex-col gap-6">

        <div className="bg-red-50 border border-red-200 rounded-2xl p-5">
          <p className="font-body text-sm font-semibold text-red-700 mb-3">What will be permanently deleted:</p>
          <div className="flex flex-col gap-2.5">
            {[
              'Your entire profile, photo, and bio',
              'All trip history and match records',
              'All messages and conversations',
              'Your reviews, ratings, and Trust Score',
              'All connection requests sent and received',
              'Your student ID documents stored on our servers',
            ].map(item => (
              <div key={item} className="flex items-start gap-2.5">
                <svg className="w-4 h-4 text-red-500 shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
                <p className="font-body text-sm text-red-700/80">{item}</p>
              </div>
            ))}
          </div>
        </div>

        {step === 1 && (
          <button onClick={() => setStep(2)}
            className="w-fit flex items-center gap-2 border-2 border-red-300 text-red-600 font-body text-sm font-semibold px-6 py-3 rounded-xl hover:bg-red-50 transition-all">
            I understand the consequences, proceed →
          </button>
        )}

        {step === 2 && (
          <div className="flex flex-col gap-4 bg-red-50 border border-red-200 rounded-2xl p-5" autoComplete="off">
            <p className="font-body text-sm text-red-700 font-medium">
              To confirm, type <span className="font-mono font-bold bg-red-100 px-1.5 py-0.5 rounded">DELETE</span> in the field below:
            </p>
            <input
              type="text"
              name="delete-confirm-text"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="characters"
              spellCheck={false}
              placeholder="Type DELETE to confirm"
              value={confirm}
              onChange={e => setConfirm(e.target.value)}
              className="w-full font-mono text-sm border-2 border-red-200 rounded-xl px-4 py-3 outline-none focus:border-red-500 bg-white text-forest-900 placeholder:text-sand-400 transition-all"
            />
            <input
              type="password"
              name="delete-confirm-password"
              autoComplete="new-password"
              placeholder="Enter your password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="w-full font-body text-sm border-2 border-red-200 rounded-xl px-4 py-3 outline-none focus:border-red-500 bg-white text-forest-900 placeholder:text-sand-400 transition-all"
            />
            {error && <p className="font-body text-xs text-red-500">{error}</p>}
            <div className="flex gap-3">
              <button onClick={() => { setStep(1); setConfirm('') }}
                className="border border-sand-200 text-forest-700 font-body text-sm font-medium px-5 py-2.5 rounded-xl hover:bg-sand-50 transition-all">
                Cancel
              </button>
              <button onClick={handleDelete} disabled={confirm !== 'DELETE' || !password || loading}
                className="flex items-center gap-2 bg-red-600 text-white font-body text-sm font-semibold px-6 py-2.5 rounded-xl hover:bg-red-700 transition-all disabled:opacity-40 disabled:cursor-not-allowed">
                {loading ? (
                  <><svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>Deleting account...</>
                ) : '🗑️ Delete My Account Permanently'}
              </button>
            </div>
          </div>
        )}
      </div>
    </SectionCard>
  )
}

// ════════════════════════════════════════════════════════════
// MAIN PAGE
// ════════════════════════════════════════════════════════════

const SECTIONS = [
  { id: 'password', label: 'Change Password', icon: '🔑', component: ChangePasswordSection },
  { id: 'email', label: 'Change Email', icon: '📧', component: ChangeEmailSection },
  { id: 'twofa', label: 'Two-Factor Auth', icon: '🔐', component: TwoFactorSection },
  { id: 'notifications', label: 'Notifications', icon: '🔔', component: NotificationsSection },
  { id: 'reverification', label: 'Annual Re-verification', icon: '🪪', component: ReverificationSection },
  { id: 'delete', label: 'Delete Account', icon: '🗑️', component: DeleteAccountSection, danger: true },
]

export default function AccountSettingsPage() {
  const [activeSection, setActiveSection] = useState('password')
  const { user, setUser } = useAuth()

  const current = SECTIONS.find(s => s.id === activeSection)
  const ActiveComponent = current?.component

  return (
    <div className="min-h-screen bg-sand-50/60">

      <div className="max-w-6xl mx-auto px-6 py-8">
        <div className="grid lg:grid-cols-[260px_1fr] gap-8 items-start">

          <div className="lg:sticky lg:top-4 bg-white border border-sand-200 rounded-2xl overflow-hidden">
            <div className="px-4 py-4 border-b border-sand-100">
              <p className="font-mono text-[10px] uppercase tracking-widest text-sand-500">Settings</p>
            </div>
            <nav className="p-2">
              {SECTIONS.map(section => (
                <button
                  key={section.id}
                  onClick={() => setActiveSection(section.id)}
                  className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl text-left transition-all duration-200 mb-0.5 ${
                    activeSection === section.id
                      ? section.danger ? 'bg-red-50 text-red-700' : 'bg-forest-800 text-cream'
                      : section.danger ? 'text-red-500 hover:bg-red-50' : 'text-forest-700 hover:bg-sand-50'
                  }`}
                >
                  <span className="text-base shrink-0">{section.icon}</span>
                  <span className="font-body text-sm font-medium">{section.label}</span>
                  {activeSection === section.id && (
                    <svg className="w-4 h-4 ml-auto shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  )}
                </button>
              ))}
            </nav>
          </div>

          <div>
            {ActiveComponent && (
              <ActiveComponent
                user={user}
                onUserUpdated={(nextUser) => {
                  if (nextUser) setUser(nextUser)
                }}
              />
            )}
          </div>

        </div>
      </div>
    </div>
  )
}
