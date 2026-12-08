import { useEffect, useMemo, useState } from 'react'

const COLORS = ['#2563eb', '#22d3ee', '#7aa8ff', '#f59e0b', '#34d399', '#f472b6']

/** One-time celebration after a purchase. Purely decorative, skipped for reduced motion. */
export default function Confetti() {
  const [show, setShow] = useState(() => !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const t = setTimeout(() => setShow(false), 3200)
    return () => clearTimeout(t)
  }, [])
  const bits = useMemo(
    () => Array.from({ length: 46 }, (_, i) => ({ id: i, left: Math.random() * 100, delay: Math.random() * 0.5, dur: 1.8 + Math.random() * 1.4, color: COLORS[i % COLORS.length], rot: Math.random() * 360, w: 6 + Math.random() * 6 })),
    [],
  )
  if (!show) return null
  return (
    <div className="confetti" aria-hidden="true">
      {bits.map((b) => (
        <i key={b.id} style={{ left: `${b.left}%`, width: b.w, height: b.w * 1.6, background: b.color, animationDelay: `${b.delay}s`, animationDuration: `${b.dur}s`, '--rot': `${b.rot}deg` }} />
      ))}
    </div>
  )
}
