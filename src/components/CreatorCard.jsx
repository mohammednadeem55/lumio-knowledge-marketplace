import { Link } from 'react-router-dom'
import { useStore } from '../lib/store'
import { RatingBadge } from './Stars'
import { VerifiedBadge, initials } from './Preview'
import { BRAND } from '../brand'

export default function CreatorCard({ id }) {
  const { seller, sellerStats, ratingForSeller, isVerified } = useStore()
  const person = seller({ sellerId: id })
  const stats = sellerStats(id)
  const rating = ratingForSeller(id)
  return (
    <Link to={`/creator/${id}`} className="card creator-card">
      <span className="avatar lg" aria-hidden="true">{initials(person.name)}</span>
      <div className="stack gap-8 grow">
        <h3>{person.name}{isVerified(id) && <VerifiedBadge />}</h3>
        <p className="muted small clamp">{person.bio || `Independent creator on ${BRAND.name}.`}</p>
        <div className="row gap-12 wrap small muted">
          <span>{stats.items} published</span>
          <span>{stats.sales} sales</span>
          {rating.count > 0 && <RatingBadge rating={rating} />}
        </div>
      </div>
      <span className="arrow" aria-hidden="true">→</span>
    </Link>
  )
}
