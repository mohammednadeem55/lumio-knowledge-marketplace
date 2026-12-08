import { typeOf } from './Content'

// background, mid tone, deep tone
const PALETTE = {
  Marketing: ['#ECEAFB', '#CFCBF5', '#4F46C8'],
  Productivity: ['#E6F2EA', '#BFE0CB', '#2F7A4F'],
  Business: ['#FBEEDD', '#F4D3A8', '#B45F0A'],
  Startups: ['#F7E8F0', '#EBC4D9', '#A12F6B'],
  Engineering: ['#E5EFF4', '#BDD9E6', '#2A6C8C'],
}

const seeded = (str) => {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619)
  return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0) % 1000) / 1000
}

function Motif({ type, rnd, mid, deep }) {
  switch (type) {
    case 'link':
      return (
        <g fill="none" stroke={deep} strokeWidth="7" strokeLinecap="round">
          <rect x="228" y="52" width="86" height="52" rx="26" transform="rotate(-18 271 78)" />
          <rect x="278" y="64" width="86" height="52" rx="26" transform="rotate(-18 321 90)" stroke={mid} />
        </g>
      )
    case 'audio':
      return (
        <g fill={deep}>
          {Array.from({ length: 20 }, (_, i) => {
            const h = 16 + rnd() * 70 * Math.sin((i / 19) * Math.PI) + 8
            return <rect key={i} x={226 + i * 8} y={80 - h / 2} width="4.5" height={h} rx="2.25" opacity={0.35 + (i % 3) * 0.3} />
          })}
        </g>
      )
    case 'video':
      return (
        <g>
          <rect x="228" y="36" width="140" height="88" rx="14" fill="#fff" opacity="0.9" />
          <circle cx="298" cy="80" r="22" fill={deep} />
          <path d="m291 69 18 11-18 11z" fill="#fff" />
        </g>
      )
    case 'files':
      return (
        <g>
          <rect x="262" y="30" width="78" height="98" rx="10" fill={mid} transform="rotate(8 301 79)" />
          <rect x="236" y="34" width="78" height="98" rx="10" fill="#fff" opacity="0.95" />
          <g fill={deep} opacity="0.8">
            <rect x="250" y="54" width="50" height="6" rx="3" />
            <rect x="250" y="70" width="36" height="6" rx="3" />
            <rect x="250" y="86" width="46" height="6" rx="3" />
          </g>
        </g>
      )
    default:
      return (
        <g>
          <rect x="236" y="26" width="110" height="112" rx="12" fill="#fff" opacity="0.95" />
          <g fill={deep}>
            <rect x="252" y="46" width="60" height="8" rx="4" />
            <rect x="252" y="66" width="78" height="6" rx="3" opacity="0.45" />
            <rect x="252" y="80" width="70" height="6" rx="3" opacity="0.45" />
            <rect x="252" y="94" width="76" height="6" rx="3" opacity="0.45" />
            <rect x="252" y="108" width="44" height="6" rx="3" opacity="0.45" />
          </g>
        </g>
      )
  }
}

/** Generated cover artwork: category colour, content-type motif, stable per listing. */
export default function Cover({ listing, className = '' }) {
  const [bg, mid, deep] = PALETTE[listing.category] ?? PALETTE.Marketing
  const type = typeOf(listing)
  const rnd = seeded(listing.id + type)
  const circles = [0, 1, 2].map(() => ({ cx: rnd() * 200, cy: 20 + rnd() * 130, r: 26 + rnd() * 52 }))

  return (
    <svg className={`art ${className}`} viewBox="0 0 400 160" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <rect width="400" height="160" fill={bg} />
      {circles.map((c, i) => <circle key={i} {...c} fill={mid} opacity={0.55 - i * 0.12} />)}
      <circle cx="372" cy="150" r="70" fill={mid} opacity="0.35" />
      <Motif type={type} rnd={rnd} mid={mid} deep={deep} />
    </svg>
  )
}
