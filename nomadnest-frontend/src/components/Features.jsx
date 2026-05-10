const features = [
  {
    icon: '🔮',
    title: '8-Criteria Compatibility',
    description: 'A 100-point algorithm scores travel purpose, budget, style, interests, personality, accommodation, language, and trust level.',
    tag: 'Matching',
  },
  {
    icon: '🏅',
    title: 'Multi-Level Trust Score',
    description: 'Earn points via profile completeness, email verification, LinkedIn linking, trip history, and peer reviews. Badges from New Member to Verified Companion.',
    tag: 'Trust',
  },
  {
    icon: '💬',
    title: 'Gated Real-Time Chat',
    description: 'Socket.io powered messaging — but only after a connection request is mutually accepted. No unsolicited messages, ever.',
    tag: 'Messaging',
  },
  {
    icon: '🆘',
    title: 'Emergency Contact Alerts',
    description: 'Your trusted contact gets automatic email/SMS when your trip starts, ends, or if you don\'t check in within 24 hours of your return date.',
    tag: 'Safety',
  },
  {
    icon: '⭐',
    title: 'Blind Review System',
    description: 'Airbnb-style reviews — both travellers submit independently, and reviews only go live once both are in. No bias, no retaliation.',
    tag: 'Reviews',
  },
  {
    icon: '🔒',
    title: 'Institutional Verification',
    description: 'Email OTP on a recognized institutional domain plus admin-reviewed student ID checks. Verified students earn the highest trust badges.',
    tag: 'Verification',
  },
]

export default function Features() {
  return (
    <section id="features" className="py-28 bg-forest-900 relative overflow-hidden clip-diagonal">
      {/* Background decoration */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-20 right-20 w-96 h-96 rounded-full bg-rust-500/5 blur-3xl" />
        <div className="absolute bottom-20 left-20 w-72 h-72 rounded-full bg-sand-400/5 blur-3xl" />
        {/* Subtle grid */}
        <svg className="absolute inset-0 w-full h-full opacity-[0.03]" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="grid" x="0" y="0" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#fdf6ec" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid)" />
        </svg>
      </div>

      <div className="relative max-w-7xl mx-auto px-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 mb-16">
          <div>
            <span className="inline-block font-mono text-xs tracking-[0.2em] uppercase text-rust-400 mb-4">
              Platform Features
            </span>
            <h2 className="font-display font-black text-4xl sm:text-5xl text-cream leading-tight">
              Built Different.
              <br />
              <span className="text-stroke text-sand-300">Built Safe.</span>
            </h2>
          </div>
          <p className="font-body text-cream/50 text-sm max-w-xs leading-relaxed md:text-right">
            Every feature is designed with the student community's safety and genuine connection in mind.
          </p>
        </div>

        {/* Feature cards grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {features.map((f, i) => (
            <div
              key={i}
              className="group bg-white/5 border border-white/10 rounded-2xl p-6 hover:bg-white/10 hover:border-rust-400/30 transition-all duration-300 hover:-translate-y-1 cursor-default"
            >
              <div className="flex items-start justify-between mb-4">
                <span className="text-3xl">{f.icon}</span>
                <span className="font-mono text-[10px] tracking-widest uppercase text-rust-400 bg-rust-400/10 px-2.5 py-1 rounded-full">
                  {f.tag}
                </span>
              </div>
              <h3 className="font-display font-bold text-base text-cream mb-2">
                {f.title}
              </h3>
              <p className="font-body text-sm text-cream/50 leading-relaxed">
                {f.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
