import { Link, Navigate, useLocation, useParams } from 'react-router-dom'
import BackLink from '../components/BackLink'
import ContentView, { TypeBadge } from '../components/Content'
import Icon from '../components/Icons'
import { Byline, Prose } from '../components/Preview'
import Confetti from '../components/Confetti'
import ReadingProgress from '../components/ReadingProgress'
import { date, money } from '../lib/format'
import { useStore } from '../lib/store'

export default function Read() {
  const { id } = useParams()
  const { state } = useLocation()
  const { byId, seller, canAccess, orderFor, isOwner } = useStore()

  const listing = byId(id)
  // Access control: only buyers and the creator can see the full content.
  if (!listing || !canAccess(listing)) return <Navigate to={`/l/${id}`} replace />

  const order = orderFor(listing.id)
  const fresh = state?.orderId && order?.id === state.orderId

  return (
    <div className="narrow page">
      <ReadingProgress />
      {fresh && <Confetti />}
      {fresh && (
        <div className="notice ok row gap-8" role="status" style={{ marginBottom: 32 }}>
          <Icon name="check" size={18} strokeWidth={2.5} />
          <span><strong>Payment successful.</strong> {money(order.price)} · Order {order.id}. Your content is unlocked below.</span>
        </div>
      )}
      <BackLink to={isOwner(listing) ? '/studio' : '/library'}>{isOwner(listing) ? 'Studio' : 'Library'}</BackLink>
      <div className="stack gap-16 mt-24">
        <div className="row gap-8"><span className="eyebrow">{listing.category}</span><TypeBadge listing={listing} /></div>
        <h1>{listing.title}</h1>
        <Byline seller={seller(listing)} extra={order ? `Purchased ${date(order.at)}` : 'Your listing'} />
      </div>
      <hr className="divider mt-32" />
      <div className="stack gap-32 mt-32">
        <div className="stack gap-12">
          <span className="eyebrow">Preview</span>
          <Prose text={listing.teaser || '—'} />
        </div>
        <div className="stack gap-12">
          <span className="eyebrow">Full content</span>
          <ContentView listing={listing} />
        </div>
      </div>
    </div>
  )
}
