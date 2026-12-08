import { Link, useParams } from 'react-router-dom'
import BackLink from '../components/BackLink'
import Icon from '../components/Icons'
import ListingCard from '../components/ListingCard'
import { VerifiedBadge, initials } from '../components/Preview'
import { RatingBadge } from '../components/Stars'
import { useStore } from '../lib/store'

export default function CreatorProfile() {
  const { id } = useParams()
  const { listings, seller, sellerStats, ratingForSeller, isVerified, bundlesFor, bundleQuote, user } = useStore()
  const items = listings.filter((l) => l.sellerId === id && l.status === 'published')
  const person = seller({ sellerId: id })

  if (person.name === 'Unknown creator') {
    return (
      <div className="container page">
        <div className="empty">
          <span className="empty-icon"><Icon name="user" size={22} /></span>
          <h3>Creator not found</h3>
          <Link className="btn mt-24" to="/marketplace">Back to marketplace</Link>
        </div>
      </div>
    )
  }

  const stats = sellerStats(id)
  const rating = ratingForSeller(id)

  return (
    <div className="container page">
      <BackLink to="/marketplace">Marketplace</BackLink>
      <header className="profile-head mt-24">
        <span className="avatar lg" aria-hidden="true">{initials(person.name)}</span>
        <div className="stack gap-8 grow">
          <h1>{person.name}{isVerified(id) && <VerifiedBadge />}</h1>
          <p className="muted" style={{ maxWidth: 560 }}>{person.bio}</p>
          <div className="row gap-16 wrap small">
            <span className="row gap-8"><Icon name="files" size={15} />{stats.items} published</span>
            <span className="row gap-8"><Icon name="users" size={15} />{stats.sales} sales</span>
            {rating.count > 0 ? <RatingBadge rating={rating} /> : <span className="muted">No reviews yet</span>}
          </div>
        </div>
      </header>

      {bundlesFor(id).filter((b) => b.active).length > 0 && (
        <>
          <h2 className="mt-48">Bundles</h2>
          <div className="creators-grid mt-16">
            {bundlesFor(id).filter((b) => b.active).map((b) => {
              const q = bundleQuote(b)
              return (
                <Link key={b.id} to={`/bundle/${b.id}`} className="card creator-card">
                  <span className="tile"><Icon name="gift" size={18} /></span>
                  <div className="stack gap-8 grow"><h3>{b.title}</h3><p className="small muted">{q.items.length} items · save {b.percent}% · ${q.total}</p></div>
                  <span className="arrow" aria-hidden="true">→</span>
                </Link>
              )
            })}
          </div>
        </>
      )}
      <h2 className="mt-48">Published content</h2>
      {items.length ? (
        <div className="grid mt-16">{items.map((l) => <ListingCard key={l.id} listing={l} />)}</div>
      ) : (
        <div className="empty mt-16"><h3>Nothing published yet</h3></div>
      )}
    </div>
  )
}
