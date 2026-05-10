import { useState } from 'react'

const Star = ({ filled, onClick, size = 20, color = '#E76F51' }) => (
  <svg 
    width={size} 
    height={size} 
    viewBox="0 0 24 24" 
    fill={filled ? color : 'none'} 
    stroke={filled ? color : '#D1D5DB'} 
    strokeWidth="1.5"
    strokeLinecap="round" 
    strokeLinejoin="round"
    className="cursor-pointer hover:stroke-[#F59E0B] transition-all duration-200 hover:scale-110"
    onClick={onClick}
    style={{ cursor: onClick ? 'pointer' : 'default' }}
  >
    <polygon points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26 12,2" />
  </svg>
)

export default function StarRating({ value = 0, onChange, size = 20, readonly = false, className = '' }) {
  const [hoverValue, setHoverValue] = useState(0)

  const handleClick = (starValue) => {
    if (!readonly && onChange) {
      onChange(Math.max(1, starValue)) // Min 1 star
    }
  }

  return (
    <div className={`flex items-center gap-1 ${className}`}>
      {Array.from({ length: 5 }, (_, i) => {
        const starValue = i + 1
        const isFilled = starValue <= (hoverValue || value)
        return (
          <Star 
            key={starValue}
            filled={isFilled}
            onClick={() => handleClick(starValue)}
            size={size}
            color="#F59E0B"
          />
        )
      })}
    </div>
  )
}

