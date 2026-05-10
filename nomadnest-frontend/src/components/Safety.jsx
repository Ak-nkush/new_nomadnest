const safetyPoints = [
  {
    icon: '🛂',
    title: 'Institutional Email Gate',
    body: 'Registration requires a recognized university or college email domain, and ownership is confirmed with a one-time verification code.',
  },
  {
    icon: '🪪',
    title: 'Student ID Verification',
    body: 'Upload your Student ID for manual admin review. Only verified students earn the Gold badge and appear higher in match results.',
  },
  {
    icon: '🚫',
    title: 'Silent Block System',
    body: 'Block anyone, anytime. The blocked student is silently removed from your matches, searches, and cannot message you — no notification sent.',
  },
  {
    icon: '📣',
    title: 'Transparent Report Flow',
    body: 'Report a profile or message with reason and evidence. Admin investigates and you receive an outcome notification. Full audit trail maintained.',
  },
]

export default function Safety() {
  return (
    <section id="safety" className="py-28 bg-cream clip-diagonal-reverse">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          {/* Left: Visual */}
          <div className="relative">
            <div className="relative bg-gradient-to-br from-forest-800 to-forest-900 rounded-3xl p-10 shadow-2xl overflow-hidden">
              {/* Decorative circles */}
              <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-rust-500/10" />
              <div className="absolute -bottom-10 -left-10 w-32 h-32 rounded-full bg-sand-400/10" />

              <div className="relative z-10">
                <div className="text-5xl mb-6">🛡️</div>
                <h3 className="font-display font-bold text-3xl text-cream mb-4 leading-tight">
                  Safety isn't<br />an afterthought.
                </h3>
                <p className="font-body text-cream/60 text-sm leading-relaxed mb-8">
                  Every layer of NomadNest — from registration to post-trip reviews — is designed to protect student travellers.
                </p>

                {/* Verification levels visual */}
                <div className="space-y-3">
                  {[
                    { label: 'Unverified', color: 'bg-red-400', width: 'w-1/4' },
                    { label: 'Email Verified', color: 'bg-yellow-400', width: 'w-2/4' },
                    { label: 'ID Verified', color: 'bg-emerald-400', width: 'w-3/4' },
                    { label: 'Fully Verified', color: 'bg-amber-400', width: 'w-full' },
                  ].map((v) => (
                    <div key={v.label} className="flex items-center gap-3">
                      <div className="w-36 bg-white/10 rounded-full h-2 overflow-hidden">
                        <div className={`${v.color} ${v.width} h-full rounded-full`} />
                      </div>
                      <span className="font-mono text-xs text-cream/60">{v.label}</span>
                    </div>
                  ))}
                </div>
                <p className="font-mono text-xs text-cream/30 mt-4">
                  Verification level = better visibility in match results
                </p>
              </div>
            </div>

            {/* Floating alert card */}
            <div className="absolute -bottom-6 -right-6 bg-white border border-sand-200 rounded-2xl p-4 shadow-xl max-w-[200px]"
              style={{ animation: 'float 5s ease-in-out 1.5s infinite' }}>
              <p className="text-xs font-mono font-bold text-forest-800">🆘 Trip Alert Sent</p>
              <p className="text-xs text-forest-600 font-body mt-1">Emergency contact notified at trip start</p>
            </div>
          </div>

          {/* Right: Safety points */}
          <div>
            <span className="inline-block font-mono text-xs tracking-[0.2em] uppercase text-rust-500 mb-4">
              Safety First
            </span>
            <h2 className="font-display font-black text-4xl sm:text-5xl text-forest-900 leading-tight mb-6">
              You're protected
              <br />
              at every step.
            </h2>
            <p className="font-body text-forest-700/70 text-base leading-relaxed mb-10">
              NomadNest isn't a generic travel app. It was built exclusively for students — with institutional verification and multi-layer safety controls baked in from day one.
            </p>

            <div className="space-y-6">
              {safetyPoints.map((point, i) => (
                <div key={i} className="flex gap-4 group">
                  <div className="flex-shrink-0 w-12 h-12 rounded-2xl bg-sand-100 flex items-center justify-center text-xl group-hover:bg-forest-800 transition-colors duration-300">
                    {point.icon}
                  </div>
                  <div>
                    <h4 className="font-display font-bold text-base text-forest-900 mb-1">
                      {point.title}
                    </h4>
                    <p className="font-body text-sm text-forest-700/70 leading-relaxed">
                      {point.body}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
