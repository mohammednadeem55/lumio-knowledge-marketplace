import { useState } from 'react'
import BackLink from '../components/BackLink'
import Icon from '../components/Icons'
import { date, usd } from '../lib/format'
import { useStore } from '../lib/store'
import { useToast } from '../lib/toast'

export default function Payouts() {
  const { user, payoutSummary, payoutsFor, salesFor, requestPayout } = useStore()
  const toast = useToast()
  const [error, setError] = useState('')
  const sum = payoutSummary(user.id)
  const payouts = payoutsFor(user.id)
  const sales = salesFor(user.id)

  const request = () => {
    try { const amt = requestPayout(); setError(''); toast(`Payout of ${usd(amt)} requested.`) } catch (e) { setError(e.message) }
  }
  const exportCsv = () => {
    const esc = (v) => `"${String(v).replace(/"/g, '""')}"`
    const rows = [['Order', 'Date', 'Title', 'Price', 'Fee', 'Net', 'Code'], ...sales.map((s) => [s.id, new Date(s.at).toISOString(), s.title, s.price, s.fee, s.net, s.code])]
    const blob = new Blob([rows.map((r) => r.map(esc).join(',')).join('\n')], { type: 'text/csv' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'zzazz-sales.csv'
    a.click()
    URL.revokeObjectURL(a.href)
  }

  return (
    <div className="container page">
      <BackLink to="/studio">Studio</BackLink>
      <div className="row between wrap gap-16 mt-16">
        <div><h1>Payouts</h1><p className="muted mt-8">Earnings after the 10% platform fee. Sales settle after 7 days.</p></div>
        <button className="btn primary" onClick={request} disabled={sum.available < 20}><Icon name="wallet" size={16} />Request payout</button>
      </div>
      {error && <div className="notice danger mt-16" role="alert">{error}</div>}

      <div className="kpis mt-32">
        <div className="card pad stat"><span className="eyebrow">Available</span><strong>{usd(sum.available)}</strong><span className="small muted">{sum.available >= 20 ? 'Ready to pay out' : 'Minimum payout is $20'}</span></div>
        <div className="card pad stat"><span className="eyebrow">Pending</span><strong>{usd(sum.pending)}</strong><span className="small muted">Last 7 days</span></div>
        <div className="card pad stat"><span className="eyebrow">Paid out</span><strong>{usd(sum.paid)}</strong></div>
        <div className="card pad stat"><span className="eyebrow">Lifetime</span><strong>{usd(sum.lifetime)}</strong></div>
      </div>

      <h2 className="mt-48">Payout history</h2>
      {payouts.length === 0 ? <div className="empty mt-16"><span className="empty-icon"><Icon name="wallet" size={22} /></span><h3>No payouts yet</h3><p className="muted mt-8">Request your first payout once you have $20 available.</p></div> : (
        <div className="card list mt-16">{payouts.map((p) => <div key={p.id} className="item"><span className="tile"><Icon name="wallet" size={18} /></span><div className="grow"><h3>{usd(p.amount)}</h3><p className="small muted">{date(p.at)} · {p.id}</p></div><span className="badge ok">{p.status}</span></div>)}</div>
      )}

      <div className="row between wrap gap-12 mt-48"><h2>Sales</h2><button className="btn sm" onClick={exportCsv} disabled={!sales.length}><Icon name="download" size={14} />Export CSV</button></div>
      {sales.length === 0 ? <div className="empty mt-16"><h3>No sales yet</h3></div> : (
        <div className="card mt-16 tablewrap">
          <table className="datatable">
            <thead><tr><th>Date</th><th>Content</th><th className="num">Price</th><th className="num">Fee</th><th className="num">You earn</th></tr></thead>
            <tbody>{sales.slice(0, 50).map((s) => <tr key={s.id}><td>{date(s.at)}</td><td>{s.title}{s.code && <span className="badge ml">{s.code}</span>}</td><td className="num">{usd(s.price)}</td><td className="num">−{usd(s.fee)}</td><td className="num"><strong>{usd(s.net)}</strong></td></tr>)}</tbody>
          </table>
        </div>
      )}
    </div>
  )
}
