const steps = [
  {
    number: '01',
    icon: '🎓',
    title: 'Register with your College Email',
    description: 'Sign up using your institutional email. NomadNest only accepts recognized academic domains and then confirms ownership with an email OTP.',
    accent: 'from-sand-200 to-sand-300',
  },
  {
    number: '02',
    icon: '✈️',
    title: 'Post Your Trip',
    description: 'Add your destination, travel dates, and purpose — internship, field visit, home visit, or casual trip. Set your visibility preferences.',
    accent: 'from-rust-400/20 to-rust-400/5',
  },
  {
    number: '03',
    icon: '🧭',
    title: 'Get Matched Intelligently',
    description: 'Our 8-criteria algorithm scores compatibility across budget, travel style, interests, personality, and more. Only 40%+ matches are shown.',
    accent: 'from-forest-700/10 to-forest-700/5',
  },
  {
    number: '04',
    icon: '💬',
    title: 'Connect & Travel Safe',
    description: 'Send a connection request, chat once accepted, and travel together. Your emergency contact is automatically notified at every step.',
    accent: 'from-sand-300/60 to-sand-100',
  },
]

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="py-28 bg-cream relative">
      <div className="max-w-7xl mx-auto px-6">
        {/* Header */}
        <div className="max-w-2xl mb-20">
          <span className="inline-block font-mono text-xs tracking-[0.2em] uppercase text-rust-500 mb-4">
            The Process
          </span>
          <h2 className="font-display font-black text-4xl sm:text-5xl text-forest-900 leading-tight mb-4">
            From Registration
            <br />
            to <span className="italic text-rust-500">Adventure</span>
          </h2>
          <p className="font-body text-forest-700/70 text-base leading-relaxed">
            Four steps stand between you and your next travel companion. Secure, verified, and student-exclusive at every stage.
          </p>
        </div>

        {/* Steps */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {steps.map((step, i) => (
            <div key={i} className="group relative">
              {/* Connector line (desktop) */}
              {i < steps.length - 1 && (
                <div className="hidden lg:block absolute top-10 left-[calc(100%+12px)] w-6 h-px bg-sand-300 z-10" />
              )}

              <div className={`bg-gradient-to-br ${step.accent} border border-sand-200/80 rounded-3xl p-6 h-full hover:shadow-xl hover:-translate-y-1 transition-all duration-300`}>
                {/* Number + Icon */}
                <div className="flex items-start justify-between mb-5">
                  <span className="font-mono text-5xl font-bold text-sand-300/80 leading-none select-none">
                    {step.number}
                  </span>
                  <span className="text-3xl">{step.icon}</span>
                </div>

                <h3 className="font-display font-bold text-lg text-forest-900 mb-3 leading-snug">
                  {step.title}
                </h3>
                <p className="font-body text-sm text-forest-700/70 leading-relaxed">
                  {step.description}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Bottom CTA */}
        <div className="mt-16 flex justify-center">
          <a
            href="#"
            className="inline-flex items-center gap-2 bg-forest-800 text-cream font-body font-semibold text-sm px-8 py-4 rounded-full hover:bg-rust-500 transition-all duration-300 shadow-md hover:shadow-xl"
          >
            Create Your Free Account
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
            </svg>
          </a>
        </div>
      </div>
    </section>
  )
}
