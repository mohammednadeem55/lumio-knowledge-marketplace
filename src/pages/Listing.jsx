import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { TypeBadge, includes } from '../components/Content'
import BackLink from '../components/BackLink'
import Cover from '../components/Cover'
import Icon from '../components/Icons'
import { Byline, LockedBlock, Prose } from '../components/Preview'
import { typeOf } from '../components/Content'
import { TYPES } from '../data/seed'
import Reviews from '../components/Reviews'
import { RatingBadge } from '../components/Stars'
import { money } from '../lib/format'
import { useStore } from '../lib/store'
import { useToast } from '../lib/toast'

function Missing({ text }) {
  return (
    <div className="container page">
      <div className="empty">
        <h3>{text}</h3>
        <Link className="btn mt-24" to="/marketplace">Back to marketplace</Link>
      </div>
    </div>
  )
}

export default function Listing() {
  const { id } = useParams()
  const { user, byId, seller, sellerStats, isOwner, orderFor, report, ratingFor, recordView, isSaved, toggleSave, priceFor, bundlesWith, bundleQuote } = useStore()
  const toast = useToast()
  const [reporting, setReporting] = useState(false)
  const [pop, setPop] = useState(0)

  // Count one view per browser session, never the creator's own.
  useEffect(() => {
    const l = byId(id)
    if (!l || l.status !== 'published' || isOwner(l)) return
    const key = `zzazz:viewed:${id}`
    if (sessionStorage.getItem(key)) return
    sessionStorage.setItem(key, '1')
    recordView(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  const listing = byId(id)
  if (!listing) return <Missing text="Listing not found" />

  const mine = isOwner(listing)
  const owned = !!orderFor(listing.id)
  if (listing.status !== 'published' && !mine && !owned) return <Missing text="This listing is no longer available" />

  const creator = seller(listing)
  const stats = sellerStats(listing.sellerId)
  const price = priceFor(listing)
  const bundles = bundlesWith(listing.id).filter((b) => !mine)
  const type = typeOf(listing)
  const words = (listing.body ?? '').trim().split(/\s+/).filter(Boolean).length
  const facts = [
    { icon: type, label: 'Format', value: TYPES[type].label },
    { icon: type === 'files' ? 'files' : 'book', label: type === 'text' ? 'Length' : type === 'files' ? 'Files' : 'Delivery', value: type === 'text' ? `${Math.max(1, Math.round(words / 200))} min read` : type === 'files' ? `${listing.files?.length ?? 0} download${(listing.files?.length ?? 0) === 1 ? '' : 's'}` : 'Online, any device' },
    { icon: 'unlock', label: 'Access', value: 'Lifetime' },
    { icon: 'bolt', label: 'Delivery', value: 'Instant' },
  ]

  const submitReport = (reason) => {
    report(listing.id, reason)
    setReporting(false)
    toast('Thanks. We will review this listing.')
  }

  return (
    <div className="container page">
      <BackLink to="/marketplace">Marketplace</BackLink>
      <div className="layout mt-24">
        <article className="stack gap-24">
          <div className="banner"><Cover listing={listing} /></div>
          <div className="stack gap-16">
            <div className="row gap-8">
              <span className="eyebrow">{listing.category}</span>
              <TypeBadge listing={listing} />
              {listing.status !== 'published' && <span className="badge warn">{listing.status}</span>}
            </div>
            <h1>{listing.title}</h1>
            <Byline seller={creator} extra={`${stats.items} published · ${stats.sales} sales`} />
            <RatingBadge rating={ratingFor(listing.id)} />
          </div>
          <hr className="divider" />
          <dl className="facts">
            {facts.map((f) => (
              <div key={f.label}>
                <dt><Icon name={f.icon} size={15} />{f.label}</dt>
                <dd>{f.value}</dd>
              </div>
            ))}
          </dl>
          <div className="stack gap-12">
            <span className="eyebrow">Free preview</span>
            <Prose text={listing.teaser || 'No preview has been added yet.'} />
          </div>
          {mine || owned ? (
            <div className="notice row gap-8"><Icon name="shield" size={16} />You have full access to this content.</div>
          ) : (
            <LockedBlock />
          )}
        </article>

        <aside className="aside card pad stack gap-16">
          <div className="price">{money(price)}</div>
          {mine ? (
            <>
              <p className="muted small">This is your listing. Creators cannot purchase their own content.</p>
              <Link className="btn primary block" to={`/read/${listing.id}`}><Icon name="eye" size={16} />Read full content</Link>
              <Link className="btn block" to={`/studio/${listing.id}`}><Icon name="edit" size={16} />Edit listing</Link>
            </>
          ) : owned ? (
            <>
              <p className="muted small">You own this. It lives in your library.</p>
              <Link className="btn primary block" to={`/read/${listing.id}`}><Icon name="book" size={16} />Read</Link>
            </>
          ) : (
            <>
              <Link className="btn primary block" to={`/l/${listing.id}/checkout`}><Icon name="unlock" size={16} />Unlock for {money(price)}</Link>
              <ul className="perks small">
                <li><Icon name="check" size={15} />{includes(listing)}</li>
                <li><Icon name="bolt" size={15} />Instant access after payment</li>
                <li><Icon name="book" size={15} />Saved to your library</li>
              </ul>
              {bundles.map((b) => {
                const bq = bundleQuote(b)
                return (
                  <Link key={b.id} to={`/bundle/${b.id}`} className="bundle-offer">
                    <span className="row gap-8"><Icon name="gift" size={16} /><strong>{b.title}</strong></span>
                    <span className="small muted">{bq.items.length} items · {b.percent}% off · {money(bq.total)} total</span>
                  </Link>
                )
              })}
              <details className="refund small">
                <summary><Icon name="shield" size={14} />Refund and safety policy</summary>
                <p className="muted">If the content does not match its description, report the listing within 7 days of purchase and we will review it. Payments and access are protected: you are never charged twice for the same item.</p>
              </details>
            </>
          )}
          {!mine && (
            <>
              <hr className="divider" />
              {user ? (
                <button className="btn block" aria-pressed={isSaved(listing.id)} onClick={() => { toggleSave(listing.id); setPop((n) => n + 1); toast(isSaved(listing.id) ? 'Removed from saved.' : 'Saved for later.') }}>
                  <span key={pop} className={pop ? 'heart-pop' : ''} style={{ display: 'inline-flex' }}><Icon name="heart" size={16} filled={isSaved(listing.id)} /></span>{isSaved(listing.id) ? 'Saved' : 'Save for later'}
                </button>
              ) : (
                <Link className="btn block" to={`/login?next=${encodeURIComponent(`/l/${listing.id}`)}`}><Icon name="heart" size={16} />Save for later</Link>
              )}
              {reporting ? (
                <div className="stack gap-8">
                  <span className="small">Why are you reporting this?</span>
                  {['Spam or misleading', 'Copied from elsewhere', 'Inappropriate content'].map((r) => (
                    <button key={r} className="btn sm" onClick={() => submitReport(r)}>{r}</button>
                  ))}
                  <button className="link small" onClick={() => setReporting(false)}>Cancel</button>
                </div>
              ) : (
                <button className="link small row gap-8" style={{ alignSelf: 'flex-start' }} onClick={() => setReporting(true)}><Icon name="flag" size={14} />Report listing</button>
              )}
            </>
          )}
        </aside>
      </div>
      <div className="mt-48" style={{ maxWidth: 760 }}><Reviews listing={listing} /></div>
      {!mine && !owned && (
        <div className="buybar" role="region" aria-label="Purchase">
          <div><div className="small muted">Price</div><strong>{money(price)}</strong></div>
          <Link className="btn primary" to={`/l/${listing.id}/checkout`}><Icon name="unlock" size={16} />Unlock now</Link>
        </div>
      )}
      <p className="small muted mt-48">{creator.bio}</p>
    </div>
  )
}
