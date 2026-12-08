import { useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import BackLink from '../components/BackLink'
import Icon from '../components/Icons'
import { money } from '../lib/format'
import { useStore } from '../lib/store'

export default function BundleCheckout() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user, bundles, seller, byId, bundleQuote, purchaseBundle, priceFor } = useStore()
  const [card, setCard] = useState('ok')
  const [status, setStatus] = useState('idle')
  const [error, setError] = useState('')
  const busy = useRef(false)

  const bundle = bundles.find((b) => b.id === id && b.active)
  if (!bundle) return <Navigate to="/marketplace" replace />
  const q = bundleQuote(bundle)
  const maker = seller({ sellerId: bundle.sellerId })
  const next = encodeURIComponent(`/bundle/${id}`)

  if (!user) {
    return (
      <div className="narrow page">
        <BackLink to="/marketplace">Marketplace</BackLink>
        <div className="card pad stack gap-24 mt-24" style={{ textAlign: 'center', alignItems: 'center' }}>
          <span className="empty-icon" style={{ margin: 0 }}><Icon name="gift" size={22} /></span>
          <div className="stack gap-8">
            <h1 style={{ fontSize: 26 }}>Create an account to get this bundle</h1>
            <p className="muted" style={{ maxWidth: 420 }}>{bundle.title} by {maker.name}: {q.items.length} items, {bundle.percent}% off.</p>
          </div>
          <div className="row gap-12 wrap" style={{ justifyContent: 'center' }}>
            <Link className="btn primary" to={`/signup?next=${next}`}>Sign up</Link>
            <Link className="btn" to={`/login?next=${next}`}>Log in</Link>
          </div>
        </div>
      </div>
    )
  }
  if (user.id === bundle.sellerId) return <Navigate to="/studio" replace />
  if (status === 'idle' && q.owing.length === 0) return <Navigate to="/library" replace />

  const pay = async () => {
    if (busy.current) return
    busy.current = true
    setStatus('processing'); setError('')
    try {
      await purchaseBundle(bundle.id, { card })
      navigate('/library', { replace: true })
    } catch (e) {
      setError(e.message); setStatus('failed'); busy.current = false
    }
  }

  return (
    <div className="narrow page">
      <BackLink to="/marketplace">Marketplace</BackLink>
      <h1 className="mt-16">{bundle.title}</h1>
      <p className="muted mt-8">A bundle by {maker.name}. Buy these together and save {bundle.percent}%.</p>

      <div className="card list mt-32">
        {q.items.map((l) => {
          const owned = !q.owing.includes(l)
          return (
            <div key={l.id} className="item">
              <span className="tile"><Icon name="book" size={18} /></span>
              <div className="grow"><h3>{l.title}</h3><p className="small muted">{owned ? 'You already own this' : money(priceFor(byId(l.id)))}</p></div>
              {owned && <span className="badge ok">Owned</span>}
            </div>
          )
        })}
      </div>

      <div className="card pad stack gap-12 mt-24">
        <div className="row between muted"><span>Subtotal</span><span>{money(q.subtotal)}</span></div>
        <div className="row between" style={{ color: 'var(--ok)' }}><span className="row gap-8"><Icon name="tag" size={15} />Bundle discount ({bundle.percent}%)</span><span>−{money(q.saving)}</span></div>
        <hr className="divider" />
        <div className="row between"><strong>Total</strong><strong>{money(q.total)}</strong></div>
      </div>

      <fieldset className="stack gap-12" style={{ border: 0, padding: 0, margin: '32px 0 0' }} disabled={status === 'processing'}>
        <legend className="eyebrow" style={{ marginBottom: 12 }}>Payment method</legend>
        {[['ok', 'Visa ending 4242', 'Demo card · approves'], ['declined', 'Visa ending 0002', 'Demo card · declines']].map(([v, label, note]) => (
          <label key={v} className="method">
            <input type="radio" name="card" checked={card === v} onChange={() => setCard(v)} />
            <span className="tile"><Icon name="card" size={18} /></span>
            <div><div style={{ fontWeight: 500 }}>{label}</div><div className="small muted">{note}</div></div>
          </label>
        ))}
      </fieldset>
      {status === 'failed' && <div className="notice danger mt-24 row gap-8" role="alert"><Icon name="alert" size={16} /><span><strong>Payment failed.</strong> {error}</span></div>}
      <button className="btn primary block mt-24" onClick={pay} disabled={status === 'processing'}>
        {status === 'processing' ? (<><span className="spinner" aria-hidden="true" /> Processing…</>) : `Confirm and pay ${money(q.total)}`}
      </button>
    </div>
  )
}
