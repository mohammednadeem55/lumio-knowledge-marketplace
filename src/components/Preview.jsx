import { Link } from 'react-router-dom'
import { paragraphs } from '../lib/format'
import { useStore } from '../lib/store'
import Icon from './Icons'

export const initials = (name) => name.split(' ').map((p) => p[0]).join('').slice(0, 2)

export function LockedBlock() {
  return (
    <div className="locked" aria-label="Locked content">
      <div className="row gap-8">
        <Icon name="lock" size={16} />
        <strong>The full content is locked</strong>
      </div>
      <p className="muted small mt-8">Unlock to read the rest. It appears here instantly and stays in your library.</p>
      <div className="bar" style={{ width: '92%' }} />
      <div className="bar" style={{ width: '78%' }} />
      <div className="bar" style={{ width: '85%' }} />
      <div className="bar" style={{ width: '40%' }} />
    </div>
  )
}

export function Prose({ text }) {
  return (
    <div className="prose">
      {paragraphs(text).map((p, i) => <p key={i}>{p}</p>)}
    </div>
  )
}

export function Byline({ seller, extra }) {
  const { isVerified } = useStore()
  return (
    <div className="row gap-12">
      <span className="avatar" aria-hidden="true">{initials(seller.name)}</span>
      <div>
        <div style={{ fontWeight: 500 }}>
          {seller.id ? <Link className="link-plain" to={`/creator/${seller.id}`}>{seller.name}</Link> : seller.name}
          {seller.id && isVerified(seller.id) && <VerifiedBadge />}
        </div>
        {extra && <div className="small muted">{extra}</div>}
      </div>
    </div>
  )
}

export function VerifiedBadge() {
  return (
    <span className="verified-pill" title="Verified creator: 2+ published pieces, 50+ sales and a 4.5+ average rating from 3+ reviews">
      <Icon name="badge" size={13} />Verified
    </span>
  )
}
