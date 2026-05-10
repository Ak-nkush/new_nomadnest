export default function ChipSelector({
  label,
  hint,
  options,
  selected,
  onToggle,
  multi = true,
  error,
  columns = 'auto',
}) {
  return (
    <div className="flex flex-col gap-2">
      {label && (
        <label className="font-body text-sm font-semibold text-forest-800">
          {label}
        </label>
      )}
      {hint && (
        <p className="font-body text-xs text-forest-600/60 -mt-1">{hint}</p>
      )}

      <div className={`flex flex-wrap gap-2 ${columns === 2 ? 'grid grid-cols-2' : ''}`}>
        {options.map((opt) => {
          const isSelected = multi
            ? selected.includes(opt.value)
            : selected === opt.value

          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onToggle(opt.value)}
              className={`
                flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-body
                transition-all duration-200 text-left
                ${isSelected
                  ? 'bg-forest-800 border-forest-800 text-cream shadow-sm'
                  : 'bg-white border-sand-200 text-forest-700 hover:border-forest-700/40 hover:bg-sand-50'
                }
              `}
            >
              {opt.icon && <span className="text-base leading-none">{opt.icon}</span>}
              <span className="font-medium">{opt.label}</span>
              {opt.pts && (
                <span className={`ml-auto font-mono text-[10px] px-1.5 py-0.5 rounded-full ${
                  isSelected ? 'bg-white/15 text-cream/70' : 'bg-sand-100 text-sand-600'
                }`}>
                  +{opt.pts}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {error && (
        <p className="font-body text-xs text-red-500 flex items-center gap-1 mt-1">
          <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd"/>
          </svg>
          {error}
        </p>
      )}
    </div>
  )
}
