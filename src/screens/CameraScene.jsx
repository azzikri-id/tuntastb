/** Ilustrasi pratinjau kamera: siluet pasien, panduan oval wajah, dan tangan memegang obat. */
export default function CameraScene({ detected = false, className = '' }) {
  return (
    <svg className={`cam-scene ${className}`} viewBox="0 0 320 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <radialGradient id="camBg" cx="50%" cy="40%" r="75%">
          <stop offset="0" stopColor="#2d4038" />
          <stop offset="1" stopColor="#111a16" />
        </radialGradient>
      </defs>
      <rect width="320" height="300" fill="url(#camBg)" />
      {/* jendela samar di belakang */}
      <rect x="22" y="26" width="64" height="88" rx="6" fill="#ffffff" opacity=".05" />
      <rect x="236" y="40" width="58" height="70" rx="6" fill="#ffffff" opacity=".04" />
      {/* bahu dan kepala */}
      <path d="M34 300c10-58 58-86 126-86s116 28 126 86z" fill="#3a4f45" />
      <rect x="140" y="186" width="40" height="38" rx="14" fill="#4a3a30" />
      <ellipse cx="160" cy="138" rx="50" ry="60" fill="#5b463a" />
      <path d="M110 128c0-40 22-60 50-60s52 20 52 58c-8-18-22-28-50-28s-42 12-52 30z" fill="#241a15" />
      {/* tangan dengan tablet */}
      <g className="cam-hand">
        <path d="M188 214c6-20 16-34 30-38 10-3 16 4 12 12l-8 14c10 2 14 10 9 18-6 10-22 16-34 16-8 0-12-10-9-22z" fill="#6a5142" />
        <g transform="translate(206 168) rotate(-30)">
          <rect x="-15" y="-6.5" width="30" height="13" rx="6.5" fill="#E8A33D" />
          <path d="M0 -6.5h8.5a6.5 6.5 0 0 1 0 13H0z" fill="#F5EFE4" />
        </g>
      </g>
      {/* panduan wajah */}
      <ellipse
        className={`cam-guide ${detected ? 'is-ok' : ''}`}
        cx="160"
        cy="138"
        rx="74"
        ry="92"
        fill="none"
        strokeWidth="2.5"
        strokeDasharray="7 7"
      />
    </svg>
  )
}
