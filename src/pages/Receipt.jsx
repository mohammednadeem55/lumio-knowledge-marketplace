import { Link, Navigate, useParams } from 'react-router-dom'
import BackLink from '../components/BackLink'
import Icon from '../components/Icons'
import { PLATFORM_FEE } from '../data/seed'
import { date, usd } from '../lib/format'
import { useStore } from '../lib/store'
import { BRAND } from '../brand'

export default function Receipt() {
  const { id } = useParams()
  const { orderById, byId, seller, user } = useStore()
  const order = orderById(id)
  if (!order) return <Navigate to="/library" replace />
  const listing = byId(order.listingId)
  const creator = listing ? seller(listing) : { name: 'Unknown creator' }
  const buyer = user.id === order.userId
  const discount = Math.round((order.listPrice - order.price) * 100) / 100

  return (
    <div className="narrow page">
      <div className="no-print"><BackLink to={buyer ? '/library' : '/studio'}>{buyer ? 'Library' : 'Studio'}</BackLink></div>
      <article className="receipt card pad stack gap-24 mt-24">
        <header className="row between wrap gap-16">
          <div className="row gap-12"><span className="logo-mark">{BRAND.mark}</span><div><h1 style={{ fontSize: 22 }}>Receipt</h1><p className="small muted">{BRAND.name} · simulated payment</p></div></div>
          <div className="small" style={{ textAlign: 'right' }}><div><strong>{order.id}</strong></div><div className="muted">{date(order.at)}</div></div>
        </header>
        <hr className="divider" />
        <div className="row between gap-16"><div><strong>{order.title}</strong><div className="small muted">Sold by {creator.name}</div></div><span>{usd(order.listPrice)}</span></div>
        {discount > 0 && <div className="row between muted"><span>Discount{order.code ? ` (${order.code})` : ''}</span><span>−{usd(discount)}</span></div>}
        <hr className="divider" />
        <div className="row between"><strong>Total paid</strong><strong>{usd(order.price)}</strong></div>
        {!buyer && <div className="notice small">Platform fee ({PLATFORM_FEE * 100}%): {usd(Math.round(order.price * PLATFORM_FEE * 100) / 100)} · You receive {usd(Math.round(order.price * (1 - PLATFORM_FEE) * 100) / 100)}</div>}
        <p className="small muted">Keep this receipt for your records. Refunds: report the listing within 7 days if it does not match its description.</p>
      </article>
      <div className="row gap-12 mt-24 no-print">
        <button className="btn primary" onClick={() => window.print()}><Icon name="download" size={16} />Download / print</button>
        {buyer && listing && <Link className="btn" to={`/read/${listing.id}`}>Open content</Link>}
      </div>
    </div>
  )
}
