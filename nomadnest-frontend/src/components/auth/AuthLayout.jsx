import { Link } from 'react-router-dom'

const quotes = [
  { text: "Travel is the only thing you buy that makes you richer.", attr: "— Anonymous" },
  { text: "Not all those who wander are lost.", attr: "— J.R.R. Tolkien" },
  { text: "The world is a book and those who do not travel read only one page.", attr: "— St. Augustine" },
]

const randomQuote = quotes[Math.floor(Math.random() * quotes.length)]

export default function AuthLayout({ children }) {
  return (
    <div className="min-h-screen flex bg-cream">
      {/* Left: Brand Panel */}
      <div className="hidden lg:flex lg:w-[45%] bg-forest-900 flex-col relative overflow-hidden">
        {/* Background decoration */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 right-0 w-80 h-80 rounded-full bg-rust-500/10 blur-3xl" />
          <div className="absolute bottom-0 left-0 w-64 h-64 rounded-full bg-sand-400/5 blur-3xl" />
          {/* Dot grid */}
          <svg className="absolute inset-0 w-full h-full opacity-[0.04]" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern id="auth-dots" x="0" y="0" width="24" height="24" patternUnits="userSpaceOnUse">
                <circle cx="2" cy="2" r="1.2" fill="#fdf6ec" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#auth-dots)" />
          </svg>
        </div>

        {/* Logo */}
        <div className="relative z-10 p-10">
          <Link to="/" className="flex items-center gap-2 group w-fit">
            <div className="w-9 h-9 bg-rust-500 rounded-full flex items-center justify-center group-hover:bg-rust-400 transition-colors">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M8 1L14 5V11L8 15L2 11V5L8 1Z" fill="#fdf6ec" />
                <circle cx="8" cy="8" r="2.5" fill="#d4603a" />
              </svg>
            </div>
            <span className="font-display font-bold text-xl text-cream">NomadNest</span>
          </Link>
        </div>

        {/* Center content */}
        <div className="relative z-10 flex-1 flex flex-col justify-center px-12">
          {/* Big decorative text */}
          <p className="font-display font-black text-[80px] leading-none text-white/5 select-none mb-8 -ml-2">
            Travel<br />Together
          </p>

          {/* Floating match card preview */}
          <div className="bg-white/8 border border-white/10 rounded-2xl p-5 mb-8 backdrop-blur-sm max-w-xs">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-rust-400 to-rust-600 flex items-center justify-center text-white font-display font-bold">
                A
              </div>
              <div>
                <p className="text-cream text-sm font-semibold font-body">Arjun M.</p>
                <p className="text-cream/40 text-xs font-mono">BITS Pilani · Mumbai trip</p>
              </div>
              <div className="ml-auto bg-rust-500 text-white text-xs font-mono font-bold px-2.5 py-1 rounded-full">
                94%
              </div>
            </div>
            <div className="flex gap-2 flex-wrap">
              {['🎒 Backpacker', '📸 Photography', '🍜 Food'].map(tag => (
                <span key={tag} className="text-xs font-body text-cream/60 bg-white/5 px-2.5 py-1 rounded-full border border-white/10">
                  {tag}
                </span>
              ))}
            </div>
          </div>

          {/* Quote */}
          <div className="border-l-2 border-rust-500 pl-5">
            <p className="font-display italic text-cream/70 text-base leading-relaxed mb-2">
              "{randomQuote.text}"
            </p>
            <p className="font-mono text-xs text-cream/30">{randomQuote.attr}</p>
          </div>
        </div>

        {/* Bottom stats */}
        <div className="relative z-10 p-10 border-t border-white/10">
          <div className="flex gap-8">
            {[['500+', 'Students'], ['9K+', 'Universities'], ['8', 'Match Criteria']].map(([num, label]) => (
              <div key={label}>
                <p className="font-display font-black text-xl text-cream">{num}</p>
                <p className="font-mono text-xs text-cream/40">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right: Form Panel */}
      <div className="flex-1 flex flex-col justify-center items-center px-6 py-12 relative">
        {/* Mobile logo */}
        <div className="lg:hidden mb-10 self-start">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-forest-800 rounded-full flex items-center justify-center">
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                <path d="M8 1L14 5V11L8 15L2 11V5L8 1Z" fill="#fdf6ec" />
                <circle cx="8" cy="8" r="2.5" fill="#1e3a2f" />
              </svg>
            </div>
            <span className="font-display font-bold text-xl text-forest-900">NomadNest</span>
          </Link>
        </div>

        {/* Background decoration for form side */}
        <div className="absolute top-0 right-0 w-64 h-64 rounded-full bg-sand-100 blur-3xl opacity-60 pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-48 h-48 rounded-full bg-rust-400/5 blur-3xl pointer-events-none" />

        <div className="relative w-full max-w-md">
          {children}
        </div>
      </div>
    </div>
  )
}
