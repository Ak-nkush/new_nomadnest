import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'

const floatingCards = [
  { name: 'Priya K.', university: 'IIT Bombay', dest: 'Goa', match: 94, delay: '0s' },
  { name: 'Arjun M.', university: 'BITS Pilani', dest: 'Manali', match: 87, delay: '2s' },
  { name: 'Sneha R.', university: 'VIT Vellore', dest: 'Rishikesh', match: 81, delay: '4s' },
]

function FloatingCard({ card }) {
  return (
    <div
      className="w-52 rounded-2xl border border-sand-200 bg-white/80 p-4 shadow-lg backdrop-blur-sm"
      style={{ animation: `float 6s ease-in-out ${card.delay} infinite` }}
    >
      <div className="mb-2 flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-sand-300 to-rust-400 font-display text-sm font-bold text-white">
          {card.name[0]}
        </div>
        <div>
          <p className="font-body text-xs font-semibold text-forest-800">{card.name}</p>
          <p className="max-w-[100px] truncate font-mono text-xs text-sand-600">{card.university}</p>
        </div>
      </div>
      <div className="flex items-center justify-between">
        <span className="font-body text-xs text-forest-700">{card.dest}</span>
        <span className="rounded-full bg-forest-800 px-2 py-0.5 font-mono text-xs font-semibold text-cream">
          {card.match}%
        </span>
      </div>
    </div>
  )
}

export default function Hero() {
  const heroRef = useRef(null)

  useEffect(() => {
    const els = heroRef.current?.querySelectorAll('.animate-on-load')
    els?.forEach((el, i) => {
      setTimeout(() => {
        el.style.opacity = '1'
        el.style.transform = 'translateY(0)'
      }, i * 150)
    })
  }, [])

  return (
    <section ref={heroRef} className="relative flex min-h-screen items-center overflow-hidden bg-cream">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute right-10 top-20 h-[520px] w-[520px] rounded-full bg-sand-100 opacity-60 blur-3xl" />
        <div className="absolute bottom-10 left-10 h-[350px] w-[350px] rounded-full bg-rust-400/10 blur-3xl" />
        <div className="absolute left-1/3 top-1/2 h-[200px] w-[200px] rounded-full bg-forest-700/5 blur-2xl" />
        <svg className="absolute inset-0 h-full w-full opacity-[0.035]" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="dots" x="0" y="0" width="28" height="28" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="1.5" fill="#1e3a2f" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#dots)" />
        </svg>
      </div>

      <div className="relative mx-auto grid max-w-7xl items-center gap-16 px-6 pb-20 pt-32 lg:grid-cols-2">
        <div>
          <div
            className="animate-on-load mb-8 inline-flex items-center gap-2 rounded-full border border-forest-800/15 bg-forest-800/8 px-4 py-1.5"
            style={{ opacity: 0, transform: 'translateY(20px)', transition: 'opacity 0.6s ease, transform 0.6s ease' }}
          >
            <span className="h-2 w-2 animate-pulse rounded-full bg-rust-400" />
            <span className="font-mono text-xs font-medium uppercase tracking-wide text-forest-800">Student-Exclusive Platform</span>
          </div>

          <h1
            className="animate-on-load mb-6 font-display text-5xl font-black leading-[1.05] text-forest-900 sm:text-6xl lg:text-7xl"
            style={{ opacity: 0, transform: 'translateY(24px)', transition: 'opacity 0.7s ease, transform 0.7s ease' }}
          >
            Find Your
            <br />
            <span className="relative inline-block">
              <span className="italic text-rust-500">Perfect</span>
            </span>
            <br />
            Travel Mate.
          </h1>

          <p
            className="animate-on-load mb-10 max-w-md font-body text-base leading-relaxed text-forest-700/80 sm:text-lg"
            style={{ opacity: 0, transform: 'translateY(20px)', transition: 'opacity 0.7s ease, transform 0.7s ease' }}
          >
            NomadNest connects verified college students travelling to the same destination. Safety-first, student-exclusive, intelligently matched.
          </p>

          <div
            className="animate-on-load mb-12 flex flex-wrap gap-4"
            style={{ opacity: 0, transform: 'translateY(20px)', transition: 'opacity 0.7s ease, transform 0.7s ease' }}
          >
            <Link
              to="/register"
              className="inline-flex items-center gap-2 rounded-full bg-forest-800 px-7 py-4 font-body text-sm font-semibold text-cream shadow-md transition-all duration-300 hover:-translate-y-0.5 hover:bg-rust-500 hover:shadow-lg"
            >
              Start Your Journey
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
              </svg>
            </Link>
            <a
              href="#how-it-works"
              className="inline-flex items-center gap-2 rounded-full border border-forest-800/30 px-7 py-4 font-body text-sm font-medium text-forest-800 transition-all duration-300 hover:border-forest-800 hover:bg-forest-800/5"
            >
              How it works
            </a>
          </div>

          <div
            className="animate-on-load flex items-center gap-4"
            style={{ opacity: 0, transform: 'translateY(20px)', transition: 'opacity 0.7s ease, transform 0.7s ease' }}
          >
            <div className="flex -space-x-2">
              {['S', 'A', 'R', 'K'].map((l, i) => (
                <div
                  key={i}
                  className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-cream bg-gradient-to-br text-xs font-bold text-white"
                  style={{ background: ['#c49550', '#1e3a2f', '#d4603a', '#8a6133'][i] }}
                >
                  {l}
                </div>
              ))}
            </div>
            <div>
              <p className="font-body text-sm font-semibold text-forest-800">500+ students</p>
              <p className="font-body text-xs text-forest-600">designed for verified campus travel</p>
            </div>
          </div>
        </div>

        <div className="relative hidden h-[520px] items-center justify-center lg:flex">
          <div className="relative h-72 w-72">
            <div className="absolute inset-0 rounded-full bg-gradient-to-br from-sand-200 to-sand-300 opacity-60" />
            <div className="absolute inset-6 flex items-center justify-center rounded-full bg-gradient-to-br from-forest-800 to-forest-900 shadow-2xl">
              <div className="text-center">
                <p className="font-display text-sm font-bold text-cream">Travel Together</p>
                <p className="mt-1 font-mono text-xs text-cream/60">8-criteria match</p>
              </div>
            </div>
            <div className="absolute inset-[-24px] rounded-full border border-dashed border-sand-300 opacity-60" />
            <div className="absolute inset-[-48px] rounded-full border border-dashed border-sand-200 opacity-40" />

            {['Route', 'Campus', 'Fit', 'Explore'].map((label, i) => (
              <div
                key={i}
                className="absolute flex h-10 min-w-10 items-center justify-center rounded-full bg-white px-3 shadow-md"
                style={{
                  top: `${50 + 58 * Math.sin((i * Math.PI * 2) / 4 - Math.PI / 4)}%`,
                  left: `${50 + 58 * Math.cos((i * Math.PI * 2) / 4 - Math.PI / 4)}%`,
                  transform: 'translate(-50%, -50%)',
                }}
              >
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-forest-700">{label}</span>
              </div>
            ))}
          </div>

          <div className="absolute left-0 top-8 z-10">
            <FloatingCard card={floatingCards[0]} />
          </div>
          <div className="absolute bottom-16 left-4 z-10">
            <FloatingCard card={floatingCards[1]} />
          </div>
          <div className="absolute right-0 top-24 z-10">
            <FloatingCard card={floatingCards[2]} />
          </div>

          <div
            className="absolute bottom-8 right-4 z-10 rounded-2xl bg-rust-500 px-4 py-3 text-white shadow-lg"
            style={{ animation: 'float 5s ease-in-out 1s infinite' }}
          >
            <p className="font-mono text-xs font-semibold">New Match</p>
            <p className="mt-0.5 font-body text-xs opacity-80">94% compatible</p>
          </div>
        </div>
      </div>

      <div className="absolute bottom-8 left-1/2 flex -translate-x-1/2 flex-col items-center gap-2 opacity-50">
        <span className="font-mono text-xs uppercase tracking-widest text-forest-700">Scroll</span>
        <div className="h-8 w-px animate-bounce bg-gradient-to-b from-forest-700 to-transparent" />
      </div>
    </section>
  )
}
