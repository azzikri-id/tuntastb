export default function PhoneFrame({ children, dark = false, luring = false, jam = '07.02', scale = 1, className = '' }) {
  return (
    <div className={`phone-scale ${className}`} style={{ '--k': scale }}>
      <div className={`phone ${dark ? 'phone--dark' : ''}`}>
        <div className="phone__screen">
          <div className="phone__status" aria-hidden="true">
            <span className="phone__jam">{jam}</span>
            <span className="phone__cam" />
            <span className="phone__icons">
              {luring && <span className="phone__luring">tanpa sinyal</span>}
              <svg width="16" height="10" viewBox="0 0 16 10" opacity={luring ? 0.3 : 1}>
                <rect x="0" y="6" width="3" height="4" rx="1" fill="currentColor" />
                <rect x="4.3" y="4" width="3" height="6" rx="1" fill="currentColor" />
                <rect x="8.6" y="2" width="3" height="8" rx="1" fill="currentColor" opacity=".35" />
                <rect x="12.9" y="0" width="3" height="10" rx="1" fill="currentColor" opacity=".35" />
              </svg>
              <svg width="22" height="11" viewBox="0 0 22 11">
                <rect x=".75" y=".75" width="18" height="9.5" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.2" opacity=".5" />
                <rect x="2.5" y="2.5" width="11" height="6" rx="1.2" fill="currentColor" />
                <rect x="20" y="3.5" width="1.6" height="4" rx=".8" fill="currentColor" opacity=".5" />
              </svg>
            </span>
          </div>
          {children}
        </div>
      </div>
    </div>
  )
}
