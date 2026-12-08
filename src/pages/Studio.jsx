import { Link } from 'react-router-dom'
import { typeOf } from '../components/Content'
import Icon from '../components/Icons'
import BundleManager from '../components/BundleManager'
import Onboarding from '../components/Onboarding'
import RevenueChart from '../components/RevenueChart'
import { RatingBadge } from '../components/Stars'
import { TYPES } from '../data/seed'
import { money, usd } from '../lib/format'
import { pricingInsight } from '../lib/pricing'
import { useStore } from '../lib/store'
import { useToast } from '../lib/toast'

const TONE = { published: 'ok', draft: '', unpublished: 'warn', scheduled: 'accent' }
const compact = (n) => new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(n)
const pct = (n) => `${(Math.round(n * 1000) / 10).toFixed(1)}%`

export default function Studio() {
  const { user, listings, setStatus, earnings, revenueSeries, ratingFor, ratingForSeller } = useStore()
  const toast = useToast()

  const mine = listings.filter((l) => l.sellerId === user.id).sort((a, b) => b.createdAt - a.createdAt)
  const sales = mine.reduce((s, l) => s + l.sales, 0)
  const views = mine.reduce((s, l) => s + (l.views ?? 0), 0)
  const earned = mine.reduce((s, l) => s + earnings(l), 0)
  const rating = ratingForSeller(user.id)
  const series = revenueSeries(user.id, 14)
  const recent = series.reduce((s, p) => s + p.value, 0)

  const toggle = (l) => {
    const next = l.status === 'published' ? 'unpublished' : 'published'
    setStatus(l.id, next)
    toast(next === 'published' ? 'Listing is live again.' : 'Listing removed from the marketplace. Existing buyers keep access.')
  }

  return (
    <div className="container page">
      <div className="row between wrap gap-16">
        <div>
          <h1>Studio</h1>
          <p className="muted mt-8">Create, price and publish your content.</p>
        </div>
        <div className="row gap-8 wrap"><Link className="btn" to="/studio/payouts"><Icon name="wallet" size={16} />Payouts</Link><Link className="btn" to={`/creator/${user.id}`}><Icon name="user" size={16} />Public profile</Link><Link className="btn primary" to="/studio/new"><Icon name="plus" size={16} />New content</Link></div>
      </div>

      <Onboarding mine={mine} />

      <div className="kpis mt-32">
        <div className="card pad stat"><span className="eyebrow row gap-8"><Icon name="dollar" size={14} />Earnings</span><strong>{usd(Math.round(earned * 100) / 100)}</strong></div>
        <div className="card pad stat"><span className="eyebrow row gap-8"><Icon name="users" size={14} />Total sales</span><strong>{sales}</strong></div>
        <div className="card pad stat"><span className="eyebrow row gap-8"><Icon name="eye" size={14} />Views</span><strong>{compact(views)}</strong></div>
        <div className="card pad stat"><span className="eyebrow row gap-8"><Icon name="chart" size={14} />Conversion</span><strong>{views ? pct(sales / views) : '—'}</strong></div>
        <div className="card pad stat">
          <span className="eyebrow row gap-8"><Icon name="star" size={14} />Rating</span>
          <strong>{rating.count ? rating.avg.toFixed(1) : '—'}</strong>
          {rating.count > 0 && <span className="small muted">{rating.count} review{rating.count === 1 ? '' : 's'}</span>}
        </div>
      </div>

      <div className="card pad mt-24 stack gap-16 tech">
        <div className="row between wrap gap-8">
          <h3><span className="live-dot" aria-hidden="true" />Earnings, last 14 days</h3>
          <span className="small tech-sub">{usd(Math.round(recent * 100) / 100)} after fees</span>
        </div>
        <RevenueChart series={series} />
      </div>

      <h2 className="mt-48">Your content</h2>
      {mine.length === 0 && (
        <div className="empty mt-16">
          <span className="empty-icon"><Icon name="edit" size={22} /></span>
          <h3>Create your first piece</h3>
          <p className="muted mt-8">Publish text, a link, audio, video or files, set a price, and start earning.</p>
          <Link className="btn primary mt-24" to="/studio/new"><Icon name="plus" size={16} />New content</Link>
        </div>
      )}
      <div className="card list mt-16" hidden={mine.length === 0}>
        {mine.map((l) => {
          const v = l.views ?? 0
          const r = ratingFor(l.id)
          const tip = pricingInsight(l, listings, r)
          return (
            <div key={l.id} className="item">
              <div className="grow">
                <div className="row gap-8 wrap">
                  <h3>{l.title || 'Untitled'}</h3>
                  <span className={`badge ${TONE[l.status]}`}>{l.status}</span>
                  {l.exp?.active && <span className="badge accent"><Icon name="flask" size={11} />price test</span>}
                  {l.status === 'scheduled' && l.publishAt && <span className="small muted">goes live {new Date(l.publishAt).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</span>}
                </div>
                <p className="small muted metrics">
                  <span>{TYPES[typeOf(l)].label}</span>
                  <span>{l.free || l.price === 0 ? 'Free' : money(l.price)}</span>
                  <span>{compact(v)} views</span>
                  <span>{l.sales} sales</span>
                  <span>{v ? pct(l.sales / v) : '0%'} conversion</span>
                  <span>{usd(Math.round(earnings(l) * 100) / 100)} earned</span>
                  <RatingBadge rating={r} />
                </p>
                {tip && (
                  <p className={`insight ${tip.tone}`}><Icon name="bolt" size={14} /><span>{tip.text}</span></p>
                )}
              </div>
              <div className="row gap-8">
                {(l.status === 'published' || l.status === 'unpublished') && (
                  <button className="btn sm" onClick={() => toggle(l)}>{l.status === 'published' ? 'Unpublish' : 'Republish'}</button>
                )}
                {l.status === 'published' && <Link className="btn sm" to={`/l/${l.id}`}>View</Link>}
                <Link className="btn sm primary" to={`/studio/${l.id}`}><Icon name="edit" size={14} />Edit</Link>
              </div>
            </div>
          )
        })}
      </div>

      <BundleManager mine={mine} />
    </div>
  )
}
