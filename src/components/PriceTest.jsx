import { useState } from 'react'
import { money } from '../lib/format'
import { useStore } from '../lib/store'
import { useToast } from '../lib/toast'
import Icon from './Icons'

const rate = (s, v) => (v ? `${((s / v) * 100).toFixed(1)}%` : '—')

/** A/B test two prices on a live listing. Each visitor consistently sees one price. */
export default function PriceTest({ listing }) {
  const { startExperiment, endExperiment } = useStore()
  const toast = useToast()
  const [b, setB] = useState('')
  const [error, setError] = useState('')
  const e = listing.exp

  if (!e) {
    return (
      <div className="card pad stack gap-12">
        <h3 className="row gap-8"><Icon name="flask" size={17} />Test a different price</h3>
        <p className="small muted">Show half of visitors a second price and compare how many buy. You decide the winner.</p>
        <div className="row gap-8 wrap">
          <input className="input" style={{ maxWidth: 140 }} inputMode="decimal" placeholder={`Not ${money(listing.price)}`} value={b} onChange={(ev) => setB(ev.target.value)} aria-label="Price B in dollars" />
          <button className="btn" onClick={() => { try { startExperiment(listing.id, Number(b)); setError(''); setB(''); toast('Price test started.') } catch (err) { setError(err.message) } }}>Start test</button>
        </div>
        {error && <span className="error" role="alert">{error}</span>}
      </div>
    )
  }
  const aRate = e.aViews ? e.aSales / e.aViews : 0
  const bRate = e.bViews ? e.bSales / e.bViews : 0
  const enough = e.aViews >= 30 && e.bViews >= 30
  const lead = bRate > aRate ? 'B' : aRate > bRate ? 'A' : null
  return (
    <div className="card pad stack gap-12">
      <h3 className="row gap-8"><Icon name="flask" size={17} />Price test running <span className="badge accent">live</span></h3>
      <table className="abtable">
        <thead><tr><th /><th>Price</th><th>Views</th><th>Sales</th><th>Conversion</th></tr></thead>
        <tbody>
          <tr data-lead={lead === 'A'}><th>A (current)</th><td>{money(listing.price)}</td><td>{e.aViews}</td><td>{e.aSales}</td><td>{rate(e.aSales, e.aViews)}</td></tr>
          <tr data-lead={lead === 'B'}><th>B (test)</th><td>{money(e.price)}</td><td>{e.bViews}</td><td>{e.bSales}</td><td>{rate(e.bSales, e.bViews)}</td></tr>
        </tbody>
      </table>
      <p className="small muted">{enough ? (lead ? `Price ${lead} converts better so far. Compare revenue per view before you decide.` : 'No clear difference yet.') : 'Collect at least 30 views on each price before trusting the result.'}</p>
      <div className="row gap-8 wrap">
        <button className="btn sm" onClick={() => { endExperiment(listing.id, 'A'); toast(`Kept ${money(listing.price)}.`) }}>Keep A</button>
        <button className="btn sm primary" onClick={() => { endExperiment(listing.id, 'B'); toast(`Price is now ${money(e.price)}.`) }}>Apply B</button>
      </div>
    </div>
  )
}
