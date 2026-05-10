const criteria = [
  { label: 'Travel Purpose', max: 20, score: 20, color: 'bg-rust-500' },
  { label: 'Budget Range', max: 20, score: 20, color: 'bg-rust-400' },
  { label: 'Travel Style', max: 15, score: 15, color: 'bg-sand-500' },
  { label: 'Shared Interests', max: 15, score: 12, color: 'bg-sand-400' },
  { label: 'Personality', max: 10, score: 10, color: 'bg-forest-700' },
  { label: 'Accommodation', max: 10, score: 10, color: 'bg-forest-600' },
  { label: 'Languages', max: 5, score: 5, color: 'bg-sand-600' },
  { label: 'Trust Score', max: 5, score: 3, color: 'bg-rust-600' },
]

const totalScore = criteria.reduce((acc, c) => acc + c.score, 0)

export default function MatchScore() {
  return (
    <section className="py-28 bg-sand-50">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          {/* Left: Text */}
          <div>
            <span className="inline-block font-mono text-xs tracking-[0.2em] uppercase text-rust-500 mb-4">
              The Algorithm
            </span>
            <h2 className="font-display font-black text-4xl sm:text-5xl text-forest-900 leading-tight mb-6">
              100-Point
              <br />
              <span className="italic text-rust-500">Compatibility</span>
              <br />
              Score
            </h2>
            <p className="font-body text-forest-700/70 text-base leading-relaxed mb-6">
              Not all travel companions are equal. NomadNest's algorithm scores potential matches across 8 weighted criteria — from budget alignment to personality compatibility — so you only see students you'll actually travel well with.
            </p>
            <div className="bg-forest-800/5 border border-forest-800/10 rounded-2xl p-5 inline-block">
              <p className="font-mono text-xs text-forest-700 mb-1">Minimum threshold</p>
              <p className="font-display font-bold text-3xl text-forest-900">40 / 100</p>
              <p className="font-body text-xs text-forest-600 mt-1">Profiles below this score are never shown</p>
            </div>
          </div>

          {/* Right: Score breakdown card */}
          <div className="bg-white border border-sand-200 rounded-3xl p-8 shadow-xl">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
              <div>
                <p className="font-mono text-xs text-forest-600 tracking-wide uppercase mb-1">Example Match</p>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-rust-400 to-rust-600 flex items-center justify-center text-white text-xs font-bold">P</div>
                  <span className="font-display font-bold text-forest-900">Priya K. × Arjun M.</span>
                </div>
              </div>
              <div className="text-right">
                <div className="font-display font-black text-4xl text-forest-900 leading-none">{totalScore}</div>
                <div className="font-mono text-xs text-rust-500">/ 100</div>
              </div>
            </div>

            {/* Match label */}
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-2 mb-6 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span className="font-body text-sm font-semibold text-emerald-700">Excellent Match — Highly Recommended</span>
            </div>

            {/* Criteria bars */}
            <div className="space-y-3">
              {criteria.map((c, i) => (
                <div key={i}>
                  <div className="flex justify-between items-center mb-1">
                    <span className="font-body text-xs text-forest-700">{c.label}</span>
                    <span className="font-mono text-xs font-semibold text-forest-900">
                      {c.score} <span className="text-forest-400 font-normal">/ {c.max}</span>
                    </span>
                  </div>
                  <div className="h-1.5 bg-sand-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${c.color} rounded-full transition-all duration-1000`}
                      style={{ width: `${(c.score / c.max) * 100}%` }}
                    />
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
