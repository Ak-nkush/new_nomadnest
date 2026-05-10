import { Link } from 'react-router-dom'

const STEPS = [
  { number: 1, label: 'Your Photo & Bio',     icon: '🪪' },
  { number: 2, label: 'Travel Preferences',   icon: '✈️' },
  { number: 3, label: 'Interests & Style',    icon: '🎯' },
  { number: 4, label: 'Emergency Contact',    icon: '🆘' },
  { number: 5, label: 'Upload Student ID',    icon: '🎓' },
]

export default function OnboardingLayout({ currentStep, children }) {
  const pct = Math.round(((currentStep - 1) / (STEPS.length - 1)) * 100)

  return (
    <div className="min-h-screen bg-cream flex">
      {/* ── Sidebar ── */}
      <aside className="hidden lg:flex flex-col w-72 bg-forest-900 relative overflow-hidden shrink-0">
        {/* bg blobs */}
        <div className="absolute top-0 right-0 w-48 h-48 rounded-full bg-rust-500/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-40 h-40 rounded-full bg-sand-400/5 blur-3xl pointer-events-none" />

        {/* Logo */}
        <div className="relative z-10 p-8 border-b border-white/10">
          <Link to="/" className="flex items-center gap-2 group w-fit">
            <div className="w-8 h-8 bg-rust-500 rounded-full flex items-center justify-center group-hover:bg-rust-400 transition-colors">
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                <path d="M8 1L14 5V11L8 15L2 11V5L8 1Z" fill="#fdf6ec" />
                <circle cx="8" cy="8" r="2.5" fill="#d4603a" />
              </svg>
            </div>
            <span className="font-display font-bold text-lg text-cream">NomadNest</span>
          </Link>
        </div>

        {/* Steps */}
        <div className="relative z-10 flex-1 px-8 py-8 flex flex-col gap-1">
          <p className="font-mono text-[10px] tracking-[0.2em] uppercase text-cream/30 mb-6">
            Profile Setup
          </p>

          {STEPS.map((step) => {
            const done    = currentStep > step.number
            const active  = currentStep === step.number
            const pending = currentStep < step.number
            return (
              <div key={step.number} className="flex items-center gap-3 py-2.5 group">
                {/* indicator */}
                <div className={`
                  w-8 h-8 rounded-full flex items-center justify-center text-sm shrink-0
                  transition-all duration-300
                  ${done   ? 'bg-emerald-500'        : ''}
                  ${active ? 'bg-rust-500 shadow-lg shadow-rust-500/30' : ''}
                  ${pending ? 'bg-white/8 border border-white/15' : ''}
                `}>
                  {done ? (
                    <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/>
                    </svg>
                  ) : (
                    <span className={`font-mono text-xs font-bold ${active ? 'text-white' : 'text-white/30'}`}>
                      {step.number}
                    </span>
                  )}
                </div>

                {/* connector line */}
                <div className="flex flex-col flex-1 min-w-0">
                  <span className={`font-body text-sm transition-colors duration-200 truncate
                    ${done   ? 'text-emerald-400' : ''}
                    ${active ? 'text-cream font-semibold' : ''}
                    ${pending ? 'text-cream/30' : ''}
                  `}>
                    {step.label}
                  </span>
                </div>

                <span className="text-base opacity-60">{step.icon}</span>
              </div>
            )
          })}
        </div>

        {/* Progress bar */}
        <div className="relative z-10 px-8 py-6 border-t border-white/10">
          <div className="flex justify-between items-center mb-2">
            <span className="font-mono text-xs text-cream/40">Progress</span>
            <span className="font-mono text-xs font-bold text-cream">{pct}%</span>
          </div>
          <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-rust-500 to-rust-400 rounded-full transition-all duration-700 ease-out"
              style={{ width: `${pct}%` }}
            />
          </div>
          <p className="font-body text-xs text-cream/30 mt-3 leading-relaxed">
            Complete your profile to start getting matched with travel companions.
          </p>
        </div>
      </aside>

      {/* ── Main content ── */}
      <main className="flex-1 flex flex-col">
        {/* Mobile top bar */}
        <div className="lg:hidden flex items-center justify-between px-6 py-4 border-b border-sand-200 bg-white">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-7 h-7 bg-forest-800 rounded-full flex items-center justify-center">
              <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
                <path d="M8 1L14 5V11L8 15L2 11V5L8 1Z" fill="#fdf6ec"/>
                <circle cx="8" cy="8" r="2.5" fill="#1e3a2f"/>
              </svg>
            </div>
            <span className="font-display font-bold text-base text-forest-900">NomadNest</span>
          </Link>
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs text-forest-600">{currentStep}/{STEPS.length}</span>
            <div className="w-24 h-1.5 bg-sand-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-rust-500 rounded-full transition-all duration-500"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Step content */}
        <div className="flex-1 flex items-start justify-center px-6 py-10 lg:py-16 overflow-y-auto">
          <div className="w-full max-w-xl">
            {children}
          </div>
        </div>
      </main>
    </div>
  )
}
