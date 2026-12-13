import { useEffect, useState } from 'react'
import { useInView } from '../hooks/useInView'

const fmt = (n, decimals) =>
  n.toLocaleString('id-ID', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })

/** Angka yang menghitung naik saat pertama kali terlihat. */
export default function CountUp({ to, from = 0, decimals = 0, duration = 1600, prefix = '', suffix = '' }) {
  const [ref, inView] = useInView({ threshold: 0.6 })
  const [val, setVal] = useState(from)

  useEffect(() => {
    if (!inView) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) {
      setVal(to)
      return
    }
    let raf
    const t0 = performance.now()
    const tick = (t) => {
      const k = Math.min(1, (t - t0) / duration)
      const eased = 1 - Math.pow(1 - k, 4)
      setVal(from + (to - from) * eased)
      if (k < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [inView, to, from, duration])

  return (
    <span ref={ref} className="countup">
      {prefix}
      {fmt(val, decimals)}
      {suffix}
    </span>
  )
}
