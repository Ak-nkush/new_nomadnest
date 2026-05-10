import StarRating from './StarRating'

export default function StarPicker({ label, desc, value = 0, onChange, className = '' }) {
  return (
    <div className={`space-y-1.5 ${className}`}>
      <div className="flex items-center gap-2">
        <div className="w-2 h-2 bg-forest-600 rounded-full" />
        <span className="font-body font-semibold text-sm text-forest-900">{label}</span>
      </div>
      <StarRating 
        value={value} 
        onChange={onChange} 
        size={20} 
      />
      {desc && (
        <p className="font-body text-[11px] text-sand-500 leading-relaxed">{desc}</p>
      )}
    </div>
  )
}

