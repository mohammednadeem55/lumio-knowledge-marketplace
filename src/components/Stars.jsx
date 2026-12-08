import Icon from './Icons'

/** Read-only star row. Pair with visible text; the row itself is decorative. */
export function Stars({ value, size = 15 }) {
  return (
    <span className="stars" aria-hidden="true">
      {[1, 2, 3, 4, 5].map((n) => (
        <Icon key={n} name="star" size={size} filled={n <= Math.round(value)} className={n <= Math.round(value) ? 'on' : 'off'} />
      ))}
    </span>
  )
}

/** Compact rating for cards and profiles. Renders nothing without reviews. */
export function RatingBadge({ rating }) {
  if (!rating.count) return null
  return (
    <span className="rating" title={`${rating.avg.toFixed(1)} out of 5 from ${rating.count} review${rating.count === 1 ? '' : 's'}`}>
      <Icon name="star" size={13} filled className="on" />
      <strong>{rating.avg.toFixed(1)}</strong>
      <span className="muted">({rating.count})</span>
    </span>
  )
}

export function StarInput({ value, onChange }) {
  return (
    <div className="starinput" role="radiogroup" aria-label="Your rating">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} star${n === 1 ? '' : 's'}`} onClick={() => onChange(n)}>
          <Icon name="star" size={26} filled={n <= value} className={n <= value ? 'on' : 'off'} />
        </button>
      ))}
    </div>
  )
}
