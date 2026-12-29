export function Spinner({ size = 20, className = '' }) {
  return (
    <svg
      width={size} height={size}
      viewBox="0 0 24 24" fill="none"
      className={`animate-spin text-vivid ${className}`}
    >
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3"
              strokeLinecap="round" strokeDasharray="40" strokeDashoffset="10" opacity="0.25" />
      <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="3"
            strokeLinecap="round" />
    </svg>
  )
}

export function SkeletonCard() {
  return (
    <div className="card animate-pulse">
      <div className="shimmer h-5 w-2/3 rounded mb-3" />
      <div className="shimmer h-3 w-full rounded mb-2" />
      <div className="shimmer h-3 w-4/5 rounded mb-4" />
      <div className="flex gap-2">
        <div className="shimmer h-8 w-24 rounded-lg" />
        <div className="shimmer h-8 w-16 rounded-lg" />
      </div>
    </div>
  )
}

export function PageLoader() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
      <Spinner size={32} />
      <p className="text-ink-400 text-sm font-display">Loading…</p>
    </div>
  )
}

export function EmptyState({ icon: Icon, title, subtitle, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-4 text-center">
      {Icon && (
        <div className="w-16 h-16 rounded-2xl bg-ink-800 flex items-center justify-center">
          <Icon size={28} className="text-ink-500" />
        </div>
      )}
      <div>
        <p className="font-display font-700 text-ink-200 mb-1">{title}</p>
        {subtitle && <p className="text-sm text-ink-500">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}
