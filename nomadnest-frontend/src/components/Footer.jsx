import { Link } from 'react-router-dom'
import NomadNestLogo from './NomadNestLogo'

export default function Footer() {
  return (
    <>
      <section id="about" className="relative overflow-hidden bg-forest-900 py-28">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute left-1/2 top-0 h-[600px] w-[600px] -translate-x-1/2 rounded-full bg-rust-500/5 blur-3xl" />
        </div>

        <div className="relative mx-auto max-w-5xl px-6">
          <div className="grid gap-12 lg:grid-cols-[1.1fr,0.9fr] lg:items-center">
            <div>
              <span className="mb-6 inline-block font-mono text-xs uppercase tracking-[0.2em] text-rust-400">
                About NomadNest
              </span>
              <h2 className="mb-6 font-display text-5xl font-black leading-tight text-cream sm:text-6xl">
                Built for students
                <br />
                <span className="italic text-rust-400">who travel smarter.</span>
              </h2>
              <p className="mb-10 max-w-2xl font-body text-base leading-relaxed text-cream/60">
                NomadNest helps college students find compatible travel companions with stronger trust signals, better coordination, and a safety-first experience from registration to return.
              </p>
              <div className="flex flex-wrap gap-4">
                <Link
                  to="/register"
                  className="inline-flex items-center justify-center rounded-full bg-rust-500 px-7 py-4 font-body text-sm font-semibold text-white transition-all duration-300 hover:bg-rust-400 hover:shadow-lg hover:shadow-rust-500/20"
                >
                  Create Account
                </Link>
                <a
                  href="#features"
                  className="inline-flex items-center justify-center rounded-full border border-white/20 px-7 py-4 font-body text-sm font-medium text-cream transition-all duration-300 hover:border-rust-400 hover:bg-white/5"
                >
                  Explore Features
                </a>
              </div>
            </div>

            <div className="rounded-[2rem] border border-white/10 bg-white/5 p-8 backdrop-blur-sm">
              <NomadNestLogo theme="dark" showTagline />
              <div className="mt-8 space-y-5">
                {[
                  ['Verified community', 'Institutional email checks and student identity review create a more trusted network.'],
                  ['Intentional matching', 'Compatibility scoring helps students connect around destination, budget, and travel style.'],
                  ['Safer coordination', 'Messaging, trip visibility, and alerts are designed to support real-world student travel.'],
                ].map(([title, body]) => (
                  <div key={title} className="border-t border-white/10 pt-5 first:border-t-0 first:pt-0">
                    <p className="font-display text-lg font-bold text-cream">{title}</p>
                    <p className="mt-1 font-body text-sm leading-relaxed text-cream/55">{body}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-white/10 bg-forest-900 py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-6 md:flex-row">
          <NomadNestLogo theme="dark" />

          <div className="flex items-center gap-6">
            {['Privacy', 'Terms', 'Safety', 'Contact'].map((link) => (
              <a key={link} href="#" className="font-body text-xs text-cream/40 transition-colors hover:text-cream/80">
                {link}
              </a>
            ))}
          </div>

          <p className="font-mono text-xs text-cream/30">© 2025-2026 NomadNest · Student Travel Platform</p>
        </div>
      </footer>
    </>
  )
}
