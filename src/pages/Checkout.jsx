import { useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import BackLink from '../components/BackLink'
import Icon from '../components/Icons'
import { money } from '../lib/format'
import { useStore } from '../lib/store'

const METHODS = [
  { id: 'ok', label: 'Visa ending 4242', note: 'Demo card · approves' },
  { id: 'declined', label: 'Visa ending 0002', note: 'Demo card · declines' },
]

export default function Checkout() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user, byId, seller, isOwner, orderFor, purchase, quote, priceFor } = useStore()
  const [card, setCard] = useState('ok')
  const [status, setStatus] = useState('idle') // idle | processing | failed
  const [error, setError] = useState('')
  const busy = useRef(false)
  const [codeInput, setCodeInput] = useState('')
  const [applied, setApplied] = useState('')
  const [codeError, setCodeError] = useState('')

  const listing = byId(id)
  if (!listing || listing.status !== 'published') return <Navigate to={`/l/${id}`} replace />
  if (!user) {
    // Guests can browse freely; the account step happens at purchase time.
    const next = encodeURIComponent(`/l/${listing.id}/checkout`)
    return (
      <div className="narrow page">
        <BackLink to={`/l/${listing.id}`}>Back to listing</BackLink>
        <div className="card pad stack gap-24 mt-24" style={{ textAlign: 'center', alignItems: 'center' }}>
          <span className="empty-icon" style={{ margin: 0 }}><Icon name="lock" size={22} /></span>
          <div className="stack gap-8">
            <h1 style={{ fontSize: 26 }}>Create an account to unlock this</h1>
            <p className="muted" style={{ maxWidth: 420 }}>
              <strong style={{ color: 'var(--ink)' }}>{listing.title}</strong> by {seller(listing).name} is {money(priceFor(listing))}. Sign up or log in to continue to checkout.
            </p>
          </div>
          <div className="row gap-12 wrap" style={{ justifyContent: 'center' }}>
            <Link className="btn primary" to={`/signup?next=${next}`}>Sign up</Link>
            <Link className="btn" to={`/login?next=${next}`}>Log in</Link>
          </div>
        </div>
      </div>
    )
  }
  // Guard rails: creators cannot buy their own content; owners are never charged twice.
  // (Skipped while our own payment is completing so we land on the content, not the listing.)
  if (status !== 'processing' && (isOwner(listing) || orderFor(listing.id))) return <Navigate to={`/l/${id}`} replace />

  const q = quote(listing.id, applied)
  const total = q.price
  const base = priceFor(listing)
  const applyCode = (e) => {
    e.preventDefault()
    const v = quote(listing.id, codeInput)
    if (!codeInput.trim()) return
    if (v.error) return setCodeError(v.error)
    setApplied(codeInput.trim().toUpperCase())
    setCodeError('')
    setCodeInput('')
  }

  const pay = async () => {
    if (busy.current) return
    busy.current = true
    setStatus('processing')
    setError('')
    try {
      const { order } = await purchase(listing.id, { card, code: applied })
      navigate(`/read/${listing.id}`, { replace: true, state: { orderId: order.id } })
    } catch (e) {
      setError(e.message)
      setStatus('failed')
      busy.current = false
    }
  }

  return (
    <div className="narrow page">
      <BackLink to={`/l/${listing.id}`}>Back to listing</BackLink>
      <h1 className="mt-16">Confirm your purchase</h1>
      <ol className="pstepper" aria-label="Checkout progress">
        <li data-state="done"><span><Icon name="check" size={13} strokeWidth={3} /></span>Review</li>
        <li data-state={status === 'processing' ? 'done' : 'current'} aria-current={status === 'processing' ? undefined : 'step'}><span>{status === 'processing' ? <Icon name="check" size={13} strokeWidth={3} /> : 2}</span>Pay</li>
        <li data-state={status === 'processing' ? 'current' : 'todo'}><span>3</span>Unlock</li>
      </ol>

      <div className="card pad stack gap-16 mt-32">
        <div className="row between gap-16">
          <div>
            <h3>{listing.title}</h3>
            <p className="small muted">by {seller(listing).name}</p>
          </div>
          <strong>{money(base)}</strong>
        </div>
        <hr className="divider" />
        {q.coupon && (
          <div className="row between muted">
            <span className="row gap-8"><Icon name="tag" size={15} />{q.coupon.code} ({q.coupon.percent}% off)</span>
            <span>−{money(Math.round((base - total) * 100) / 100)}</span>
          </div>
        )}
        <div className="row between"><strong>Total</strong><strong>{money(total)}</strong></div>
      </div>

      <form className="mt-24 stack gap-8" onSubmit={applyCode}>
        <label className="field">
          <span>Discount code</span>
          <div className="row gap-8">
            <input className="input" value={codeInput} onChange={(e) => setCodeInput(e.target.value)} placeholder="Enter code" autoCapitalize="characters" aria-invalid={!!codeError} disabled={status === 'processing'} />
            <button className="btn" type="submit" disabled={status === 'processing'}>Apply</button>
          </div>
        </label>
        {codeError && <span className="error" role="alert">{codeError}</span>}
        {applied && (
          <span className="small row gap-8" style={{ color: 'var(--ok)' }}>
            <Icon name="check" size={14} strokeWidth={2.5} />Code {applied} applied.
            <button type="button" className="link small" onClick={() => setApplied('')}>Remove</button>
          </span>
        )}
      </form>

      <fieldset className="stack gap-12" style={{ border: 0, padding: 0, margin: '32px 0 0' }} disabled={status === 'processing'}>
        <legend className="eyebrow" style={{ marginBottom: 12 }}>Payment method</legend>
        {METHODS.map((m) => (
          <label key={m.id} className="method">
            <input type="radio" name="card" checked={card === m.id} onChange={() => setCard(m.id)} />
            <span className="tile"><Icon name="card" size={18} /></span>
            <div>
              <div style={{ fontWeight: 500 }}>{m.label}</div>
              <div className="small muted">{m.note}</div>
            </div>
          </label>
        ))}
      </fieldset>

      {status === 'failed' && (
        <div className="notice danger mt-24 row gap-8" role="alert">
          <Icon name="alert" size={16} />
          <span><strong>Payment failed.</strong> {error}</span>
        </div>
      )}

      <button className="btn primary block mt-24" onClick={pay} disabled={status === 'processing'}>
        {status === 'processing' ? (<><span className="spinner" aria-hidden="true" /> Processing…</>) : status === 'failed' ? `Retry payment · ${money(total)}` : `Confirm and pay ${money(total)}`}
      </button>
      <p className="small muted mt-16 row gap-8" style={{ justifyContent: 'center', textAlign: 'center' }}>
        <Icon name="shield" size={14} />Payments are simulated. Retrying or refreshing will never charge you twice.
      </p>
    </div>
  )
}
