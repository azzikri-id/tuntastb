export function LogoMark({ size = 28 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
      <circle cx="14" cy="14" r="14" fill="#E8A33D" />
      <rect x="7.5" y="10.5" width="13" height="7" rx="3.5" fill="#2F5D50" />
      <path d="M14 10.5h3a3.5 3.5 0 0 1 0 7h-3z" fill="#F5EFE4" />
    </svg>
  )
}

export default function Logo({ size = 28, light = false, className = '' }) {
  return (
    <span className={`logo ${light ? 'logo--light' : ''} ${className}`}>
      <LogoMark size={size} />
      <span className="logo__word">
        Tuntas<b>TB</b>
      </span>
    </span>
  )
}
