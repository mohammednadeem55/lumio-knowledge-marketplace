import { useState } from 'react'
import { COUPON_PERCENTS } from '../data/seed'
import { useStore } from '../lib/store'
import Icon from './Icons'

/** Creator-side discount codes for one listing. */
export default function CouponManager({ listingId }) {
  const { couponsFor, addCoupon, toggleCoupon, orders } = useStore()
  const [code, setCode] = useState('')
  const [percent, setPercent] = useState(20)
  const [error, setError] = useState('')
  const coupons = couponsFor(listingId)

  const submit = (e) => {
    e.preventDefault()
    try {
      addCoupon({ listingId, code, percent })
      setCode('')
      setError('')
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="card pad stack gap-16">
      <div>
        <h3 className="row gap-8"><Icon name="tag" size={16} />Discount codes</h3>
        <p className="small muted mt-8">Share a code with your audience. Buyers enter it at checkout.</p>
      </div>

      {coupons.length > 0 && (
        <div className="list">
          {coupons.map((c) => {
            const used = orders.filter((o) => o.listingId === listingId && o.code === c.code).length
            return (
              <div key={c.id} className="row between gap-12 wrap" style={{ padding: '12px 0' }}>
                <div className="row gap-12 wrap">
                  <span className="code">{c.code}</span>
                  <span className="small">{c.percent}% off</span>
                  <span className="small muted">{used} use{used === 1 ? '' : 's'}</span>
                  {!c.active && <span className="badge warn">Disabled</span>}
                </div>
                <button type="button" className="btn sm" onClick={() => toggleCoupon(c.id)}>{c.active ? 'Disable' : 'Enable'}</button>
              </div>
            )
          })}
        </div>
      )}

      <form className="row gap-8 wrap" onSubmit={submit} style={{ alignItems: 'flex-end' }}>
        <label className="field" style={{ flex: '1 1 160px' }}>
          <span>New code</span>
          <input className="input" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={16} placeholder="LAUNCH20" aria-invalid={!!error} />
        </label>
        <label className="field">
          <span>Discount</span>
          <select className="select" value={percent} onChange={(e) => setPercent(Number(e.target.value))}>
            {COUPON_PERCENTS.map((p) => <option key={p} value={p}>{p}% off</option>)}
          </select>
        </label>
        <button className="btn" type="submit"><Icon name="plus" size={15} />Add</button>
      </form>
      {error && <span className="error" role="alert">{error}</span>}
    </div>
  )
}
