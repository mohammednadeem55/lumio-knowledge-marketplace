import { Link } from 'react-router-dom'
import { money } from '../lib/format'
import Icon from './Icons'
import { TypeBadge } from './Content'
import Cover from './Cover'
import { useStore } from '../lib/store'
import { RatingBadge } from './Stars'

export default function ListingCard({ listing }) {
  const { seller, orderFor, isOwner, ratingFor, priceFor, isVerified } = useStore()
  const owned = !!orderFor(listing.id)
  const mine = isOwner(listing)

  return (
    <Link to={`/l/${listing.id}`} className="card listing">
      <div className="cover">
        <Cover listing={listing} />
      </div>
      <div className="stack gap-8 pad grow">
        <div className="row between gap-8">
          <span className="eyebrow">{listing.category}</span>
          <TypeBadge listing={listing} />
          {mine ? <span className="badge">Yours</span> : owned && <span className="badge ok">Owned</span>}
        </div>
        <h3>{listing.title}</h3>
        <p className="muted small clamp">{listing.teaser}</p>
        <div className="row between mt-8" style={{ marginTop: 'auto', paddingTop: 12 }}>
          <div className="row gap-8 wrap">
            <span className="small muted row gap-4">{seller(listing).name}{isVerified(listing.sellerId) && <Icon name="badge" size={13} className="verified" label="Verified creator" />}</span>
            <RatingBadge rating={ratingFor(listing.id)} />
          </div>
          <strong>{money(priceFor(listing))}</strong>
        </div>
      </div>
    </Link>
  )
}
