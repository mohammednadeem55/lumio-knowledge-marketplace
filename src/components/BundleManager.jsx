import { useState } from 'react'
import { money, usd } from '../lib/format'
import { useStore } from '../lib/store'
import { useToast } from '../lib/toast'
import Icon from './Icons'

export default function BundleManager({ mine }) {
  const { user, bundlesFor, addBundle, toggleBundle, deleteBundle, byId } = useStore()
  const toast = useToast()
  const published = mine.filter((l) => l.status === 'published')
  const bundles = bundlesFor(user.id)
  const [title, setTitle] = useState('')
  const [picked, setPicked] = useState([])
  const [percent, setPercent] = useState(20)
  const [error, setError] = useState('')

  const submit = (e) => {
    e.preventDefault()
    try {
      addBundle({ title, listingIds: picked, percent })
      setTitle(''); setPicked([]); setError('')
      toast('Bundle created.')
    } catch (err) { setError(err.message) }
  }
  const total = picked.reduce((s, id) => s + (byId(id)?.price ?? 0), 0)

  return (
    <section className="mt-48" aria-labelledby="bundles-h">
      <h2 id="bundles-h">Bundles</h2>
      <p className="muted mt-8">Sell several pieces together at a discount. Buyers see the offer on each listing.</p>
      {published.length < 2 ? (
        <div className="notice mt-16 row gap-8"><Icon name="info" size={16} />Publish at least two pieces to create a bundle.</div>
      ) : (
        <form className="card pad stack gap-16 mt-16" onSubmit={submit}>
          <label className="field"><span>Bundle name</span><input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Freelancer starter pack" maxLength={60} /></label>
          <fieldset className="fs"><legend>Include (choose 2 or more)</legend>
            <div className="stack gap-8">
              {published.map((l) => (
                <label key={l.id} className="pick"><input type="checkbox" checked={picked.includes(l.id)} onChange={(e) => setPicked((p) => (e.target.checked ? [...p, l.id] : p.filter((x) => x !== l.id)))} /><span className="grow">{l.title}</span><span className="muted small">{money(l.price)}</span></label>
              ))}
            </div>
          </fieldset>
          <div className="row gap-12 wrap">
            <label className="field sel"><span>Discount</span>
              <select className="select" value={percent} onChange={(e) => setPercent(Number(e.target.value))}>{[10, 15, 20, 25].map((p) => <option key={p} value={p}>{p}% off</option>)}</select>
            </label>
            {picked.length >= 2 && <span className="small muted">Buyers pay {usd(Math.round(total * (1 - percent / 100) * 100) / 100)} instead of {usd(total)}.</span>}
          </div>
          {error && <span className="error" role="alert">{error}</span>}
          <div><button className="btn primary" type="submit"><Icon name="gift" size={16} />Create bundle</button></div>
        </form>
      )}
      {bundles.length > 0 && (
        <div className="card list mt-16">
          {bundles.map((b) => (
            <div key={b.id} className="item">
              <span className="tile"><Icon name="gift" size={18} /></span>
              <div className="grow">
                <div className="row gap-8 wrap"><h3>{b.title}</h3><span className={`badge ${b.active ? 'ok' : ''}`}>{b.active ? 'active' : 'paused'}</span></div>
                <p className="small muted">{b.listingIds.length} items · {b.percent}% off</p>
              </div>
              <div className="row gap-8">
                <button className="btn sm" onClick={() => toggleBundle(b.id)}>{b.active ? 'Pause' : 'Activate'}</button>
                <button className="btn sm danger" onClick={() => deleteBundle(b.id)} aria-label={`Delete ${b.title}`}><Icon name="trash" size={14} /></button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
