const PATH = [
  [40, 228],
  [72, 214],
  [104, 206],
  [134, 192],
  [162, 176],
  [192, 166],
  [220, 150],
  [246, 132],
]

/** Layar perayaan selesai fase intensif. play: jalankan animasi ilustrasi. */
export default function Milestone({ play = true, interactive = false }) {
  const tab = interactive ? 0 : -1
  return (
    <div className={`ph-screen ph-ms ${play ? 'is-play' : ''}`}>
      <svg className="ph-ms__art" viewBox="0 0 320 270" aria-hidden="true">
        <circle className="ms-sun" cx="84" cy="92" r="38" fill="#E8A33D" />
        <path className="ms-hill ms-hill--3" d="M-10 210 Q80 130 180 180 T340 150 V280 H-10z" fill="#B9CFC4" />
        <path className="ms-hill ms-hill--2" d="M-10 236 Q100 170 210 214 T340 196 V280 H-10z" fill="#5E8E7C" />
        <path className="ms-hill ms-hill--1" d="M-10 256 Q120 214 240 246 T340 236 V280 H-10z" fill="#2F5D50" />
        {PATH.map(([x, y], i) => (
          <circle key={i} className="ms-dot" cx={x} cy={y} r={i % 2 ? 5 : 6} fill="#F5EFE4" style={{ '--i': i }} />
        ))}
        <g transform="translate(262 82)">
          <g className="ms-flag">
            <rect x="0" y="0" width="3" height="56" rx="1.5" fill="#1E2B26" />
            <path className="ms-flag__cloth" d="M3 2h32l-7 9 7 9H3z" fill="#C2412D" />
          </g>
        </g>
      </svg>

      <div className="ph-ms__body">
        <p className="ph-ms__kicker">Hari ke-56 · 16 Jan 2027</p>
        <h3 className="ph-ms__title">Fase intensif selesai!</h3>
        <p className="ph-ms__text">
          Dua bulan paling berat sudah Bu Sari lewati. Mulai besok obat berganti ke fase lanjutan, tetap rekam setiap pagi ya.
        </p>
        <div className="ph-ms__stats">
          <div>
            <b>96%</b>
            <span>kepatuhan</span>
          </div>
          <div>
            <b>54/56</b>
            <span>dosis diminum</span>
          </div>
          <div>
            <b>+2,5 kg</b>
            <span>berat badan</span>
          </div>
        </div>
        <button className="ph-btn" tabIndex={tab}>
          Kirim kabar ke keluarga
        </button>
        <button className="ph-link" tabIndex={tab}>
          Nanti saja
        </button>
      </div>
    </div>
  )
}
