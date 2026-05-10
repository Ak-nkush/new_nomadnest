export default function NomadNestLogo({
  theme = 'light',
  showTagline = false,
  showWordmark = true,
  className = '',
  iconClassName = '',
}) {
  const textColor = theme === 'dark' ? 'text-cream' : 'text-forest-800'
  const taglineColor = theme === 'dark' ? 'text-cream/60' : 'text-forest-700/70'

  return (
    <div className={`flex items-center gap-3 ${className}`.trim()}>
      <svg viewBox="0 0 88 108" aria-hidden="true" className={`h-11 w-9 shrink-0 ${iconClassName}`.trim()}>
        <path
          d="M44 4C21.36 4 3 22.36 3 45c0 31.2 32.8 56.9 38.83 61.31a3.6 3.6 0 0 0 4.34 0C52.2 101.9 85 76.2 85 45 85 22.36 66.64 4 44 4Z"
          fill="#16372d"
        />
        <circle cx="44" cy="44" r="25" fill="#fbf4e8" />
        <path
          d="M44 23c-10.4 0-19 8.05-19 18 0 10.74 9.24 20 19 20s19-9.26 19-20c0-9.95-8.6-18-19-18Zm0 4.8c7.62 0 13.87 5.98 13.87 13.2 0 .93-.1 1.85-.32 2.73-1.55-6.66-7.84-11.58-15.33-11.58-4.53 0-8.61 1.8-11.5 4.72 1.79-5.21 6.95-9.07 13.28-9.07Zm-14.1 16.54c1.61-4.67 6.26-8.04 11.8-8.04 7.07 0 12.84 5.48 13.29 12.34-2.48 4.62-7.5 7.76-13.29 7.76-6.91 0-12.57-4.47-13.8-10.46Zm26.07 1.45a14.96 14.96 0 0 1-10.18 9.98c4.36-3.16 7.18-8.16 7.18-13.8 0-.46-.02-.92-.07-1.37a14.5 14.5 0 0 1 3.07 5.19Z"
          fill="#c9754f"
        />
        <circle cx="67.5" cy="18.5" r="14.5" fill="#e48d5f" />
        <path
          d="m61.5 18.5 4.1 4.1 8.4-8.4"
          fill="none"
          stroke="#fbf4e8"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="4.4"
        />
      </svg>

      {showWordmark ? (
        <div className="leading-none">
          <p className={`font-body text-3xl font-semibold tracking-tight ${textColor}`}>NomadNest</p>
          {showTagline ? <p className={`mt-1 font-body text-xs ${taglineColor}`}>Find Your Perfect Travel Mate</p> : null}
        </div>
      ) : null}
    </div>
  )
}
