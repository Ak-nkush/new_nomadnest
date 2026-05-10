import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { adminAPI, setStoredAdmin } from '../../services/api'
import NomadNestLogo from '../../components/NomadNestLogo'

// ─── Animated floating orbs for the left panel ────────────────────────────────
function FloatingOrb({ cx, cy, r, delay, dur, color }) {
  return (
    <circle cx={cx} cy={cy} r={r} fill={color} opacity="0.18">
      <animate attributeName="cy" values={`${cy};${cy - 18};${cy}`} dur={`${dur}s`} begin={`${delay}s`} repeatCount="indefinite" />
      <animate attributeName="opacity" values="0.18;0.28;0.18" dur={`${dur}s`} begin={`${delay}s`} repeatCount="indefinite" />
    </circle>
  )
}

export default function AdminLoginPage() {
  const navigate = useNavigate()
  const [form, setForm]         = useState({ email: '', password: '' })
  const [errors, setErrors]     = useState({})
  const [loginErr, setLoginErr] = useState('')
  const [loading, setLoading]   = useState(false)
  const [showPw, setShowPw]     = useState(false)
  const [focused, setFocused]   = useState('')

  const set = (field) => (e) => {
    setForm(f => ({ ...f, [field]: e.target.value }))
    setErrors(er => ({ ...er, [field]: '' }))
    setLoginErr('')
  }

  const validate = () => {
    const e = {}
    if (!form.email.includes('@')) e.email    = 'Enter a valid admin email'
    if (form.password.length < 6) e.password  = 'Password required'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = async (e) => {
    e?.preventDefault()
    if (!validate()) return
    setLoading(true)
    setLoginErr('')
    try {
      const data = await adminAPI.login(form)
      setStoredAdmin(data.data)
      navigate('/admin/dashboard')
    } catch (err) {
      setLoginErr(err.message || 'Invalid admin credentials.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex" style={{ fontFamily: "'DM Sans', sans-serif" }}>

      {/* ── Left panel ── */}
      <div
        className="hidden lg:flex lg:w-[52%] relative flex-col justify-between p-12 overflow-hidden"
        style={{ background: 'linear-gradient(145deg, #0d1f18 0%, #152b22 45%, #1a3528 100%)' }}
      >
        {/* SVG animated background */}
        <svg className="absolute inset-0 w-full h-full" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice">
          {/* Grid lines */}
          <defs>
            <pattern id="grid" width="60" height="60" patternUnits="userSpaceOnUse">
              <path d="M 60 0 L 0 0 0 60" fill="none" stroke="rgba(253,246,236,0.03)" strokeWidth="1"/>
            </pattern>
            <radialGradient id="glow1" cx="30%" cy="40%" r="50%">
              <stop offset="0%" stopColor="#d4603a" stopOpacity="0.15"/>
              <stop offset="100%" stopColor="#d4603a" stopOpacity="0"/>
            </radialGradient>
            <radialGradient id="glow2" cx="75%" cy="70%" r="45%">
              <stop offset="0%" stopColor="#1e3a2f" stopOpacity="0.8"/>
              <stop offset="100%" stopColor="#1e3a2f" stopOpacity="0"/>
            </radialGradient>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid)" />
          <rect width="100%" height="100%" fill="url(#glow1)" />

          {/* Floating orbs */}
          <FloatingOrb cx="20%"  cy="25%"  r="120" delay={0}   dur={7}  color="#d4603a" />
          <FloatingOrb cx="75%"  cy="60%"  r="90"  delay={1.5} dur={9}  color="#1e3a2f" />
          <FloatingOrb cx="50%"  cy="80%"  r="60"  delay={0.8} dur={6}  color="#d4603a" />
          <FloatingOrb cx="85%"  cy="20%"  r="45"  delay={2}   dur={8}  color="#c49550" />
          <FloatingOrb cx="10%"  cy="70%"  r="35"  delay={3}   dur={10} color="#c49550" />

          {/* Decorative rings */}
          <circle cx="20%" cy="25%" r="160" fill="none" stroke="rgba(212,96,58,0.08)" strokeWidth="1">
            <animateTransform attributeName="transform" type="rotate" from="0 20% 25%" to="360 20% 25%" dur="30s" repeatCount="indefinite"/>
          </circle>
          <circle cx="20%" cy="25%" r="220" fill="none" stroke="rgba(212,96,58,0.04)" strokeWidth="1">
            <animateTransform attributeName="transform" type="rotate" from="360 20% 25%" to="0 20% 25%" dur="45s" repeatCount="indefinite"/>
          </circle>

          {/* World map dots (stylised) */}
          {[
            [38,42],[42,38],[55,35],[60,32],[62,44],[65,40],[52,50],
            [48,55],[44,60],[58,58],[70,50],[30,50],[25,45],[72,38],
            [78,42],[80,55],[35,65],[40,70],[60,70],[65,65],[50,68],
          ].map(([x, y], i) => (
            <circle
              key={i}
              cx={`${x}%`}
              cy={`${y}%`}
              r="2"
              fill="rgba(253,246,236,0.15)"
            >
              <animate attributeName="opacity" values="0.15;0.5;0.15" dur={`${3 + (i % 4)}s`} begin={`${i * 0.3}s`} repeatCount="indefinite"/>
            </circle>
          ))}

          {/* Connecting lines between some dots */}
          <line x1="38%" y1="42%" x2="42%" y2="38%" stroke="rgba(212,96,58,0.2)" strokeWidth="0.5"/>
          <line x1="55%" y1="35%" x2="60%" y2="32%" stroke="rgba(212,96,58,0.2)" strokeWidth="0.5"/>
          <line x1="60%" y1="32%" x2="65%" y2="40%" stroke="rgba(212,96,58,0.2)" strokeWidth="0.5"/>
          <line x1="48%" y1="55%" x2="52%" y2="50%" stroke="rgba(212,96,58,0.15)" strokeWidth="0.5"/>
          <line x1="58%" y1="58%" x2="65%" y2="65%" stroke="rgba(212,96,58,0.15)" strokeWidth="0.5"/>
        </svg>

        {/* Logo top-left */}
        <div className="relative z-10">
          <NomadNestLogo theme="dark" />
          <div>
            <span className="font-mono text-[9px] tracking-[0.2em] uppercase" style={{ color: '#c49550' }}>Admin Portal</span>
          </div>
        </div>

        {/* Centre copy */}
        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 mb-6 px-3 py-1.5 rounded-full border" style={{ borderColor: 'rgba(212,96,58,0.3)', background: 'rgba(212,96,58,0.08)' }}>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="font-mono text-[10px] tracking-widest uppercase text-emerald-400">Secure Admin Access</span>
          </div>
          <h2 className="font-display font-black leading-tight mb-4 text-cream" style={{ fontSize: '2.8rem', fontFamily: "'Playfair Display', serif" }}>
            Control the<br />
            <span style={{ color: '#d4603a', fontStyle: 'italic' }}>NomadNest</span><br />
            Platform.
          </h2>
          <p className="font-body text-sm leading-relaxed" style={{ color: 'rgba(253,246,236,0.5)', maxWidth: '340px' }}>
            Manage student verifications, moderate reports, oversee trip safety, and monitor platform health — all from one place.
          </p>

          {/* Stats row */}
          <div className="flex gap-6 mt-8">
            {[
              { val: '2.4k', label: 'Students' },
              { val: '98%',  label: 'Verified' },
              { val: '12k',  label: 'Trips' },
            ].map(s => (
              <div key={s.label}>
                <p className="font-mono font-black text-2xl text-cream">{s.val}</p>
                <p className="font-body text-xs" style={{ color: 'rgba(253,246,236,0.4)' }}>{s.label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom note */}
        <div className="relative z-10">
          <p className="font-mono text-[10px]" style={{ color: 'rgba(253,246,236,0.2)' }}>
            Restricted system · Unauthorised access is prohibited
          </p>
        </div>
      </div>

      {/* ── Right panel (form) ── */}
      <div className="flex-1 flex flex-col justify-center px-8 sm:px-14 py-12 relative" style={{ background: '#fdf6ec' }}>

        {/* Subtle top-right decoration */}
        <div className="absolute top-0 right-0 w-72 h-72 rounded-full pointer-events-none" style={{ background: 'radial-gradient(circle, rgba(212,96,58,0.07) 0%, transparent 70%)' }} />
        <div className="absolute bottom-0 left-0 w-48 h-48 rounded-full pointer-events-none" style={{ background: 'radial-gradient(circle, rgba(196,149,80,0.08) 0%, transparent 70%)' }} />

        {/* Mobile logo */}
        <div className="lg:hidden mb-10">
          <NomadNestLogo />
          <span className="block mt-1 font-mono text-[10px] tracking-[0.18em] uppercase" style={{ color: '#8a6133' }}>Admin Portal</span>
        </div>

        <div className="w-full max-w-sm mx-auto">

          {/* Heading */}
          <div className="mb-9">
            <div className="flex items-center gap-2 mb-4">
              <div className="h-px flex-1" style={{ background: 'linear-gradient(90deg, #d4603a, transparent)' }} />
              <span className="font-mono text-[10px] tracking-widest uppercase" style={{ color: '#d4603a' }}>Admin Sign In</span>
            </div>
            <h1 className="font-display font-black text-3xl mb-2" style={{ color: '#0d1f18', fontFamily: "'Playfair Display', serif", lineHeight: 1.15 }}>
              Welcome<br />back.
            </h1>
            <p className="font-body text-sm" style={{ color: '#8a6133' }}>
              Authorised personnel only.
            </p>
          </div>

          {/* Form */}
          <div className="flex flex-col gap-5">

            {/* Email field */}
            <div>
              <label className="font-body text-xs font-semibold mb-2 block" style={{ color: '#152b22' }}>
                Admin Email
              </label>
              <div
                className="relative flex items-center rounded-xl border transition-all duration-200"
                style={{
                  borderColor: errors.email ? '#ef4444' : focused === 'email' ? '#d4603a' : '#eedec2',
                  background: focused === 'email' ? '#fff' : '#fdf9f3',
                  boxShadow: focused === 'email' ? '0 0 0 3px rgba(212,96,58,0.12)' : 'none',
                }}
              >
                <svg className="w-4 h-4 ml-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" style={{ color: focused === 'email' ? '#d4603a' : '#c49550' }}>
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/>
                </svg>
                <input
                  type="email"
                  placeholder="admin@nomadnest.com"
                  value={form.email}
                  onChange={set('email')}
                  onFocus={() => setFocused('email')}
                  onBlur={() => setFocused('')}
                  onKeyDown={e => e.key === 'Enter' && handleSubmit()}
                  className="flex-1 bg-transparent px-3 py-3.5 text-sm outline-none font-body"
                  style={{ color: '#0d1f18' }}
                />
              </div>
              {errors.email && <p className="font-body text-xs mt-1.5" style={{ color: '#ef4444' }}>{errors.email}</p>}
            </div>

            {/* Password field */}
            <div>
              <label className="font-body text-xs font-semibold mb-2 block" style={{ color: '#152b22' }}>
                Password
              </label>
              <div
                className="relative flex items-center rounded-xl border transition-all duration-200"
                style={{
                  borderColor: errors.password ? '#ef4444' : focused === 'password' ? '#d4603a' : '#eedec2',
                  background: focused === 'password' ? '#fff' : '#fdf9f3',
                  boxShadow: focused === 'password' ? '0 0 0 3px rgba(212,96,58,0.12)' : 'none',
                }}
              >
                <svg className="w-4 h-4 ml-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" style={{ color: focused === 'password' ? '#d4603a' : '#c49550' }}>
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/>
                </svg>
                <input
                  type={showPw ? 'text' : 'password'}
                  placeholder="••••••••••"
                  value={form.password}
                  onChange={set('password')}
                  onFocus={() => setFocused('password')}
                  onBlur={() => setFocused('')}
                  onKeyDown={e => e.key === 'Enter' && handleSubmit()}
                  className="flex-1 bg-transparent px-3 py-3.5 text-sm outline-none font-body"
                  style={{ color: '#0d1f18' }}
                />
                <button
                  type="button"
                  onClick={() => setShowPw(s => !s)}
                  className="mr-4 shrink-0 transition-colors"
                  style={{ color: '#c49550' }}
                >
                  {showPw ? (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 4.411m0 0L21 21"/>
                    </svg>
                  ) : (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/>
                    </svg>
                  )}
                </button>
              </div>
              {errors.password && <p className="font-body text-xs mt-1.5" style={{ color: '#ef4444' }}>{errors.password}</p>}
            </div>

            {/* Login error */}
            {loginErr && (
              <div className="flex items-center gap-3 rounded-xl px-4 py-3 border" style={{ background: 'rgba(239,68,68,0.06)', borderColor: 'rgba(239,68,68,0.2)' }}>
                <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" style={{ color: '#ef4444' }}>
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/>
                </svg>
                <p className="font-body text-sm" style={{ color: '#ef4444' }}>{loginErr}</p>
              </div>
            )}

            {/* Submit button */}
            <button
              onClick={handleSubmit}
              disabled={loading}
              className="w-full font-body font-semibold text-sm rounded-xl py-4 transition-all duration-300 flex items-center justify-center gap-2.5 mt-1 relative overflow-hidden"
              style={{
                background: loading ? '#8a6133' : 'linear-gradient(135deg, #152b22 0%, #1e3a2f 100%)',
                color: '#fdf6ec',
                boxShadow: loading ? 'none' : '0 4px 20px rgba(21,43,34,0.35)',
              }}
            >
              {/* Shine sweep */}
              {!loading && (
                <span
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background: 'linear-gradient(105deg, transparent 40%, rgba(255,255,255,0.06) 50%, transparent 60%)',
                    animation: 'shimmer 3s ease-in-out infinite',
                  }}
                />
              )}
              {loading ? (
                <>
                  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                  </svg>
                  Verifying credentials…
                </>
              ) : (
                <>
                  Access Admin Panel
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6"/>
                  </svg>
                </>
              )}
            </button>
          </div>

          {/* Security note */}
          <div className="mt-8 flex items-start gap-2.5 px-4 py-3 rounded-xl" style={{ background: 'rgba(21,43,34,0.05)', border: '1px solid rgba(21,43,34,0.08)' }}>
            <svg className="w-3.5 h-3.5 mt-0.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" style={{ color: '#1e3a2f' }}>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/>
            </svg>
            <p className="font-mono text-[10px] leading-relaxed" style={{ color: '#8a6133' }}>
              Admin auth now uses the same persistent browser storage strategy as the main app. All admin actions are logged.
            </p>
          </div>

          <p className="text-center font-mono text-[11px] mt-6" style={{ color: '#c49550' }}>
            ← <a href="/" className="hover:underline transition-colors" style={{ color: '#8a6133' }}>Back to NomadNest</a>
          </p>
        </div>
      </div>

      {/* Shimmer keyframe */}
      <style>{`
        @keyframes shimmer {
          0%   { transform: translateX(-100%); }
          60%  { transform: translateX(100%); }
          100% { transform: translateX(100%); }
        }
      `}</style>
    </div>
  )
}
