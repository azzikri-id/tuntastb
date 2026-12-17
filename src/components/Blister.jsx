import { STATUS, TODAY, addDays, fmtWithDay } from '../data/patients'

const CLS = { o: 'ok', p: 'pmo', v: 'wait', m: 'miss', t: 'today', h: 'hold', '-': 'none' }

function Mark({ code }) {
  if (code === 'o' || code === 'p')
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 12.5l4 4L18 8" pathLength="1" />
      </svg>
    )
  if (code === 'm')
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
        <path d="M12 6.5v6.5" pathLength="1" />
        <circle cx="12" cy="17.5" r=".6" fill="currentColor" />
      </svg>
    )
  if (code === 'v')
    return (
      <svg viewBox="0 0 24 24" fill="currentColor">
        <circle cx="7" cy="12" r="1.8" />
        <circle cx="12" cy="12" r="1.8" />
        <circle cx="17" cy="12" r="1.8" />
      </svg>
    )
  if (code === 'h')
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
        <path d="M9.5 8v8M14.5 8v8" />
      </svg>
    )
  if (code === 't')
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
        <rect x="4" y="9" width="16" height="6.5" rx="3.25" transform="rotate(-35 12 12)" />
      </svg>
    )
  return null
}

/**
 * Strip blister: deretan "gelembung" obat, satu per hari.
 * size: xs | sm | md | lg. tone: light | dark (latar di belakangnya).
 */
export default function Blister({
  strip,
  size = 'sm',
  cols = 7,
  tone = 'light',
  animate = false,
  play = true,
  delay = 0,
  step = 45,
  showDates = false,
  endDate = TODAY,
  className = '',
  gapEvery,
}) {
  const icons = size === 'md' || size === 'lg'
  const n = strip.length
  return (
    <div
      className={`blister blister--${size} blister--${tone} ${animate ? 'blister--anim' : ''} ${
        play ? 'is-play' : ''
      } ${gapEvery ? 'blister--weeks' : ''} ${className}`}
      style={{ '--cols': cols, '--delay': `${delay}ms`, '--step': `${step}ms` }}
      role="img"
      aria-label={`Strip ${n} hari: ${strip.filter((c) => c === 'o' || c === 'p').length} dosis diminum, ${
        strip.filter((c) => c === 'm').length
      } terlewat`}
    >
      {strip.map((code, i) => {
        const date = addDays(endDate, i - (n - 1))
        return (
          <span
            key={i}
            className={`bub bub--${CLS[code]} ${gapEvery && i % gapEvery === 0 && i > 0 ? 'bub--wk' : ''}`}
            style={{ '--i': i }}
            title={showDates ? `${fmtWithDay(date)} · ${STATUS[code]}` : undefined}
          >
            {icons && <Mark code={code} />}
          </span>
        )
      })}
    </div>
  )
}
