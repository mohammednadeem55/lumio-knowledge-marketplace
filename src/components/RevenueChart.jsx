import { useEffect, useId, useState } from 'react'
import { usd } from '../lib/format'

const PX = 20, PT = 24, PB = 34
const useNarrow = () => {
  const [n, setN] = useState(() => window.innerWidth < 560)
  useEffect(() => {
    const on = () => setN(window.innerWidth < 560)
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])
  return n
}

/** Smooth curve through points (Catmull-Rom converted to cubic Beziers). */
function curve(pts) {
  if (pts.length < 2) return ''
  let d = `M${pts[0][0]},${pts[0][1]}`
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] ?? p2
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0]},${p2[1]}`
  }
  return d
}

/** Glowing area chart with hover readout. Includes a data table for screen readers. */
export default function RevenueChart({ series }) {
  const narrow = useNarrow()
  const W = narrow ? 360 : 720, H = narrow ? 280 : 240
  const uid = useId().replace(/:/g, '')
  const [hover, setHover] = useState(null)
  const max = Math.max(1, ...series.map((p) => p.value)) * 1.15
  const step = (W - PX * 2) / Math.max(1, series.length - 1)
  const pts = series.map((p, i) => [PX + i * step, PT + (1 - p.value / max) * (H - PT - PB)])
  const line = curve(pts)
  const area = `${line} L${pts[pts.length - 1][0]},${H - PB} L${pts[0][0]},${H - PB} Z`
  const total = series.reduce((s, p) => s + p.value, 0)
  const peak = series.reduce((b, p, i) => (p.value > series[b].value ? i : b), 0)
  const fmt = (d) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  const active = hover ?? peak
  const tipLeft = Math.min(Math.max((pts[active][0] / W) * 100, 12), 88)

  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - r.left) / r.width) * W
    setHover(Math.min(series.length - 1, Math.max(0, Math.round((x - PX) / step))))
  }

  return (
    <figure className="fchart" style={{ margin: 0 }}>
      <div className="fchart-plot" onPointerMove={onMove} onPointerLeave={() => setHover(null)}>
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`Earnings per day, last ${series.length} days. Total ${usd(Math.round(total * 100) / 100)}.`}>
          <defs>
            <linearGradient id={`a${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#2563eb" stopOpacity="0" />
            </linearGradient>
            <linearGradient id={`l${uid}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#60a5fa" />
              <stop offset="100%" stopColor="#22d3ee" />
            </linearGradient>
            <filter id={`g${uid}`} x="-10%" y="-30%" width="120%" height="160%">
              <feGaussianBlur stdDeviation="5" result="b" />
              <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
          </defs>
          {[0, 1, 2, 3].map((t) => {
            const y = PT + (t / 3) * (H - PT - PB)
            return <line key={t} x1={PX} x2={W - PX} y1={y} y2={y} stroke="rgba(148,180,255,0.14)" strokeDasharray="2 6" />
          })}
          {pts.map((p, i) => <line key={i} x1={p[0]} x2={p[0]} y1={H - PB} y2={H - PB + 5} stroke="rgba(148,180,255,0.3)" />)}
          <path d={area} fill={`url(#a${uid})`} className="fchart-area" />
          <path d={line} fill="none" stroke={`url(#l${uid})`} strokeWidth="2.5" strokeLinecap="round" filter={`url(#g${uid})`} className="fchart-line" pathLength="1" />
          <line x1={pts[active][0]} x2={pts[active][0]} y1={PT - 8} y2={H - PB} stroke="rgba(125,211,252,0.5)" strokeDasharray="3 4" />
          <circle cx={pts[active][0]} cy={pts[active][1]} r="9" fill="#22d3ee" opacity="0.25" className="fchart-pulse" />
          <circle cx={pts[active][0]} cy={pts[active][1]} r="4.5" fill="#0b1b3f" stroke="#7dd3fc" strokeWidth="2" />
          {series.map((p, i) =>
            i === 0 || i === series.length - 1 || (i % (narrow ? 6 : 4) === 0 && series.length - 1 - i > 2) ? (
              <text key={i} x={pts[i][0]} y={H - 10} textAnchor={i === 0 ? 'start' : i === series.length - 1 ? 'end' : 'middle'} fontSize="11" fill="#8da2cc">{fmt(p.date)}</text>
            ) : null,
          )}
        </svg>
        <div className="fchart-tip" data-below={pts[active][1] / H < 0.32}
          style={{ left: `${tipLeft}%`, top: `${(pts[active][1] / H) * 100}%` }} aria-hidden="true">
          <strong>{usd(series[active].value)}</strong>
          <span>{fmt(series[active].date)} · {series[active].sales} sale{series[active].sales === 1 ? '' : 's'}</span>
        </div>
      </div>
      <table className="sr-only">
        <caption>Earnings per day</caption>
        <thead><tr><th>Date</th><th>Earnings</th><th>Sales</th></tr></thead>
        <tbody>{series.map((p, i) => <tr key={i}><td>{fmt(p.date)}</td><td>{usd(p.value)}</td><td>{p.sales}</td></tr>)}</tbody>
      </table>
    </figure>
  )
}
