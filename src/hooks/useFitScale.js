import { useEffect, useState } from 'react'

const PHONE_H = 792

/**
 * Skala bingkai HP supaya muat di tinggi layar.
 * reserve: ruang vertikal (px) yang dipakai elemen lain, mis. header dan jarak.
 */
export function useFitScale(max = 1, reserve = 100, min = 0.5) {
  const calc = () => Math.max(min, Math.min(max, (window.innerHeight - reserve) / PHONE_H))
  const [k, setK] = useState(calc)
  useEffect(() => {
    const fit = () => setK(calc())
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [max, reserve, min])
  return k
}
