export default function StepNav({ onBack, onNext, nextLabel = 'Continue', loading = false, isFirst = false, isLast = false }) {
  return (
    <div className="flex gap-3 mt-8">
      {!isFirst && (
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-2 px-6 py-3.5 border border-sand-200 text-forest-700 font-body font-medium text-sm rounded-xl hover:bg-sand-50 hover:border-sand-300 transition-all duration-200"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16l-4-4m0 0l4-4m-4 4h18"/>
          </svg>
          Back
        </button>
      )}
      <button
        type="button"
        onClick={onNext}
        disabled={loading}
        className={`
          flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl font-body font-semibold text-sm
          transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed
          ${isLast
            ? 'bg-gradient-to-r from-rust-500 to-rust-600 text-white hover:from-rust-400 hover:to-rust-500 shadow-lg shadow-rust-500/25 hover:shadow-xl flex-1'
            : 'bg-forest-800 text-cream hover:bg-rust-500 flex-1'
          }
        `}
      >
        {loading ? (
          <>
            <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
            </svg>
            Saving...
          </>
        ) : (
          <>
            {nextLabel}
            {!isLast && (
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3"/>
              </svg>
            )}
            {isLast && <span className="text-lg">🚀</span>}
          </>
        )}
      </button>
    </div>
  )
}
