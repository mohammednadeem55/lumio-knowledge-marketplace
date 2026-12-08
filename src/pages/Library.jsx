import { useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../components/Icons'
import ListingCard from '../components/ListingCard'
import { GridSkeleton, useReady } from '../components/Skeleton'
import { date, money } from '../lib/format'
import { useStore } from '../lib/store'

export default function Library() {
  const { orders, user, byId, seller, wishlist } = useStore()
  const [tab, setTab] = useState('purchased')
  const ready = useReady('library', 400)

  const mine = orders.filter((o) => o.userId === user.id)
  const saved = wishlist
    .filter((w) => w.userId === user.id)
    .map((w) => byId(w.listingId))
    .filter((l) => l && l.status === 'published')

  return (
    <div className="container page">
      <h1>Your library</h1>
      <p className="muted mt-8">Everything you have unlocked, plus content you saved for later.</p>

      <div className="tabs mt-32" role="tablist" aria-label="Library sections">
        <button role="tab" aria-selected={tab === 'purchased'} onClick={() => setTab('purchased')}>Purchased ({mine.length})</button>
        <button role="tab" aria-selected={tab === 'saved'} onClick={() => setTab('saved')}>Saved ({saved.length})</button>
      </div>

      {!ready && <div className="mt-24"><GridSkeleton count={3} /></div>}
      {ready && tab === 'purchased' &&
        (mine.length === 0 ? (
          <div className="empty mt-24">
            <span className="empty-icon"><Icon name="inbox" size={22} /></span>
            <h3>Nothing here yet</h3>
            <p className="muted mt-8">Unlocked content will appear here and stay after you refresh.</p>
            <Link className="btn primary mt-24" to="/marketplace">Browse the marketplace</Link>
          </div>
        ) : (
          <div className="card list mt-24">
            {mine.map((o) => {
              const listing = byId(o.listingId)
              return (
                <div key={o.id} className="item">
                  <span className="tile"><Icon name="book" size={18} /></span>
                  <div className="grow">
                    <h3>{o.title}</h3>
                    <p className="small muted">
                      {listing ? seller(listing).name : 'Unknown creator'} · Order {o.id} · {date(o.at)} · {money(o.price)}
                      {o.code && <> · code {o.code}</>}
                    </p>
                  </div>
                  <div className="row gap-8">
                    <Link className="btn sm" to={`/receipt/${o.id}`} aria-label={`Receipt for ${o.title}`}><Icon name="receipt" size={14} />Receipt</Link>
                    <Link className="btn sm primary" to={`/read/${o.listingId}`}><Icon name="book" size={14} />Read</Link>
                  </div>
                </div>
              )
            })}
          </div>
        ))}

      {ready && tab === 'saved' &&
        (saved.length === 0 ? (
          <div className="empty mt-24">
            <span className="empty-icon"><Icon name="heart" size={22} /></span>
            <h3>No saved content</h3>
            <p className="muted mt-8">Use “Save for later” on a listing to keep it here.</p>
            <Link className="btn primary mt-24" to="/marketplace">Browse the marketplace</Link>
          </div>
        ) : (
          <div className="grid mt-24">{saved.map((l) => <ListingCard key={l.id} listing={l} />)}</div>
        ))}
    </div>
  )
}
