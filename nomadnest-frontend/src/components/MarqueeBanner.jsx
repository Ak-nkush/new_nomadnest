const items = [
  'Institutional Email Verified',
  'Student ID Checked',
  '8-Criteria Matching',
  'Real-Time Companion Discovery',
  'Safe Messaging Only',
  'Emergency Contact Alerts',
  'Blind Review System',
  'Multi-Layer Trust Score',
]

export default function MarqueeBanner() {
  const doubled = [...items, ...items]

  return (
    <div className="relative overflow-hidden border-y border-forest-700 bg-forest-800 py-4">
      <div className="flex w-max gap-0 animate-marquee">
        {doubled.map((item, i) => (
          <div key={i} className="shrink-0 px-8">
            <span className="whitespace-nowrap font-body text-sm font-medium tracking-wide text-cream/80">
              {item}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
