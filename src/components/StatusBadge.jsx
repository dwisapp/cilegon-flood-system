const STATUS_CONFIG = {
  BAHAYA: {
    label: 'BAHAYA',
    bg: 'bg-red-600',
    text: 'text-white',
    border: 'border-red-500',
    dot: 'bg-red-400',
    pulse: true,
  },
  SIAGA: {
    label: 'SIAGA',
    bg: 'bg-amber-500',
    text: 'text-black',
    border: 'border-amber-400',
    dot: 'bg-amber-300',
    pulse: false,
  },
  AMAN: {
    label: 'AMAN',
    bg: 'bg-green-600',
    text: 'text-white',
    border: 'border-green-500',
    dot: 'bg-green-400',
    pulse: false,
  },
}

export default function StatusBadge({ status, size = 'md' }) {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.AMAN

  const sizeClass = {
    sm: 'text-xs px-2 py-0.5',
    md: 'text-sm px-3 py-1',
    lg: 'text-base px-4 py-1.5',
    xl: 'text-2xl px-6 py-2',
  }[size]

  const dotSize = {
    sm: 'w-1.5 h-1.5',
    md: 'w-2 h-2',
    lg: 'w-2.5 h-2.5',
    xl: 'w-3 h-3',
  }[size]

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-mono font-semibold rounded border ${config.bg} ${config.text} ${config.border} ${sizeClass}`}
    >
      <span className="relative flex">
        <span className={`${dotSize} rounded-full ${config.dot}`} />
        {config.pulse && (
          <span
            className={`animate-ping absolute inline-flex h-full w-full rounded-full ${config.dot} opacity-75`}
          />
        )}
      </span>
      {config.label}
    </span>
  )
}
