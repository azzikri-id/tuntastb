const PATHS = {
  check: <path d="M5 12.5l4.2 4.2L19 7" />,
  x: <path d="M6 6l12 12M18 6L6 18" />,
  bell: (
    <>
      <path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15L6 16z" />
      <path d="M10 20.5a2 2 0 0 0 4 0" />
    </>
  ),
  home: (
    <>
      <path d="M4 11l8-6.5 8 6.5" />
      <path d="M6 9.5V20h12V9.5" />
    </>
  ),
  history: (
    <>
      <path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3" />
      <path d="M4 4.5v3.2h3.2" />
      <path d="M12 8v4.3l2.8 1.7" />
    </>
  ),
  chat: <path d="M5 5.5h14a1 1 0 0 1 1 1V16a1 1 0 0 1-1 1h-8l-4.5 3.5V17H5a1 1 0 0 1-1-1V6.5a1 1 0 0 1 1-1z" />,
  user: (
    <>
      <circle cx="12" cy="8.5" r="3.6" />
      <path d="M4.8 20c.9-3.6 3.7-5.6 7.2-5.6s6.3 2 7.2 5.6" />
    </>
  ),
  phone: (
    <path d="M6.5 4h3l1.4 4-2 1.3a10 10 0 0 0 5.8 5.8l1.3-2 4 1.4v3a2 2 0 0 1-2 2A15.5 15.5 0 0 1 4.5 6a2 2 0 0 1 2-2z" />
  ),
  video: (
    <>
      <rect x="3.5" y="6.5" width="12" height="11" rx="2" />
      <path d="M15.5 10.5l5-3v9l-5-3" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="6" />
      <path d="M20 20l-4.6-4.6" />
    </>
  ),
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  back: <path d="M19 12H5M11 6l-6 6 6 6" />,
  pill: (
    <>
      <rect x="3.2" y="8.6" width="17.6" height="6.8" rx="3.4" transform="rotate(-35 12 12)" />
      <path d="M9.4 8.3l5.2 7.4" />
    </>
  ),
  calendar: (
    <>
      <rect x="4" y="5.5" width="16" height="14.5" rx="2" />
      <path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" />
    </>
  ),
  flask: (
    <>
      <path d="M9.5 3.5h5M10.5 3.5v5.5L5.4 18a1.6 1.6 0 0 0 1.4 2.4h10.4a1.6 1.6 0 0 0 1.4-2.4L13.5 9V3.5" />
      <path d="M7.6 14.5h8.8" />
    </>
  ),
  note: (
    <>
      <path d="M6 3.5h8.5L18.5 7.5V20.5H6z" />
      <path d="M9 11h6.5M9 14.5h6.5M9 18h4" />
    </>
  ),
  house: (
    <>
      <path d="M3.5 11.5L12 4.5l8.5 7" />
      <path d="M6 10v10h4.5v-5.5h3V20H18V10" />
    </>
  ),
  people: (
    <>
      <circle cx="9" cy="8.5" r="3.2" />
      <path d="M3.5 19.5c.7-3.2 2.9-5 5.5-5s4.8 1.8 5.5 5" />
      <circle cx="16.5" cy="9.5" r="2.6" />
      <path d="M15.8 14.6c2.3.2 4 1.8 4.7 4.4" />
    </>
  ),
  play: <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" />,
  wifi: (
    <>
      <path d="M3.5 9.5a12.5 12.5 0 0 1 17 0" />
      <path d="M6.5 12.8a8 8 0 0 1 11 0" />
      <path d="M9.5 16a3.6 3.6 0 0 1 5 0" />
      <circle cx="12" cy="19" r=".6" fill="currentColor" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="10.5" width="14" height="10" rx="2" />
      <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
    </>
  ),
  eye: (
    <>
      <path d="M2.8 12S6 5.8 12 5.8 21.2 12 21.2 12 18 18.2 12 18.2 2.8 12 2.8 12z" />
      <circle cx="12" cy="12" r="2.8" />
    </>
  ),
  sync: (
    <>
      <path d="M19.5 10A7.5 7.5 0 0 0 6 7.2L4.5 9" />
      <path d="M4.5 4.5V9H9" />
      <path d="M4.5 14A7.5 7.5 0 0 0 18 16.8l1.5-1.8" />
      <path d="M19.5 19.5V15H15" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
    </>
  ),
  skip: <path d="M6 6l7 6-7 6M15 6v12" />,
  book: (
    <>
      <path d="M12 6.5C10 5 7 4.6 3.8 5v13.5c3.2-.4 6.2 0 8.2 1.5 2-1.5 5-1.9 8.2-1.5V5C17 4.6 14 5 12 6.5z" />
      <path d="M12 6.5V20" />
    </>
  ),
  send: <path d="M4 12L20 4.5 15.5 20l-4-6.5L4 12zM11.5 13.5L20 4.5" />,
  stetoskop: (
    <>
      <path d="M6.5 4H5v5.5a4.5 4.5 0 0 0 9 0V4h-1.5" />
      <path d="M9.5 14v1.5a4.5 4.5 0 0 0 9 0V13" />
      <circle cx="18.5" cy="11" r="2" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  logout: (
    <>
      <path d="M14 4.5h4a1.5 1.5 0 0 1 1.5 1.5v12a1.5 1.5 0 0 1-1.5 1.5h-4" />
      <path d="M10 16.5L5.5 12 10 7.5M5.5 12H15" />
    </>
  ),
  flag: (
    <>
      <path d="M6 21V4" />
      <path d="M6 4.5h11l-2.5 4 2.5 4H6" />
    </>
  ),
}

export default function Icon({ name, size = 20, stroke = 1.8, className, style }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      style={style}
    >
      {PATHS[name]}
    </svg>
  )
}
