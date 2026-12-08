import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { typeOf } from '../components/Content'
import FilterDrawer from '../components/FilterDrawer'
import Icon from '../components/Icons'
import ListingCard from '../components/ListingCard'
import { GridSkeleton, useReady } from '../components/Skeleton'
import { CATEGORIES, TYPES } from '../data/seed'
import { useStore } from '../lib/store'

const SORTS = {
  popular: { label: 'Most popular', fn: (a, b) => b.sales - a.sales },
  newest: { label: 'Newest', fn: (a, b) => b.createdAt - a.createdAt },
  low: { label: 'Price: low to high', fn: (a, b) => a.price - b.price },
  high: { label: 'Price: high to low', fn: (a, b) => b.price - a.price },
  rated: { label: 'Top rated', fn: null },
}

export default function Marketplace() {
  const { listings, seller, ratingFor } = useStore()
  const ready = useReady('marketplace')
  const [params, setParams] = useSearchParams()
  const [drawer, setDrawer] = useState(false)
  const q = params.get('q') ?? ''
  const cat = params.get('cat') ?? ''
  const type = TYPES[params.get('type')] ? params.get('type') : ''
  const sort = SORTS[params.get('sort')] ? params.get('sort') : 'popular'
  const min = params.get('min') ?? ''
  const max = params.get('max') ?? ''
  const rating = ['4', '4.5'].includes(params.get('rating')) ? params.get('rating') : ''
  const free = params.get('free') === '1'

  const update = (key, value) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }
  const clearAll = () => setParams(q ? { q } : {}, { replace: true })

  const results = useMemo(() => {
    const term = q.trim().toLowerCase()
    const lo = min === '' ? 0 : Number(min)
    const hi = max === '' ? Infinity : Number(max)
    const list = listings
      .filter((l) => l.status === 'published')
      .filter((l) => !cat || l.category === cat)
      .filter((l) => !type || typeOf(l) === type)
      .filter((l) => (free ? l.price === 0 : l.price >= lo && l.price <= hi))
      .filter((l) => !rating || ratingFor(l.id).avg >= Number(rating))
      .filter((l) => !term || [l.title, l.teaser, l.category, seller(l).name].some((f) => f.toLowerCase().includes(term)))
    return sort === 'rated' ? list.sort((a, b) => ratingFor(b.id).avg - ratingFor(a.id).avg || b.sales - a.sales) : list.sort(SORTS[sort].fn)
  }, [listings, q, cat, type, sort, min, max, rating, free, seller, ratingFor])

  const chips = [
    type && { key: 'type', label: TYPES[type].label },
    (min || max) && !free && { key: 'price', label: `$${min || 0} – ${max ? `$${max}` : 'any'}` },
    rating && { key: 'rating', label: `${rating}+ stars` },
    free && { key: 'free', label: 'Free only' },
    q && { key: 'q', label: `“${q}”` },
  ].filter(Boolean)
  const removeChip = (key) => {
    const next = new URLSearchParams(params)
    ;(key === 'price' ? ['min', 'max'] : [key]).forEach((k) => next.delete(k))
    setParams(next, { replace: true })
  }
  const filterCount = [type, min || max ? 'p' : '', rating, free ? 'f' : ''].filter(Boolean).length

  return (
    <div className="container">
      <section className="mp-head">
        <div>
          <h1>Marketplace</h1>
          <p className="muted mt-8" aria-live="polite">{ready ? `${results.length} ${results.length === 1 ? 'piece' : 'pieces'} of content from independent creators.` : 'Loading content…'}</p>
        </div>
        <div className="searchbar compact">
          <Icon name="search" size={18} />
          <input type="search" placeholder="Search guides, talks, files" aria-label="Search content" value={q} onChange={(e) => update('q', e.target.value)} />
        </div>
      </section>

      <div className="filters">
        <div className="chips" role="group" aria-label="Category">
          <button className="chip" aria-pressed={!cat} onClick={() => update('cat', '')}>All</button>
          {CATEGORIES.map((c) => (
            <button key={c} className="chip" aria-pressed={cat === c} onClick={() => update('cat', c)}>{c}</button>
          ))}
        </div>
        <div className="selects">
          <button className="btn sm filter-btn" onClick={() => setDrawer(true)} aria-haspopup="dialog">
            <Icon name="sliders" size={15} />Filters{filterCount > 0 && <span className="count">{filterCount}</span>}
          </button>
          <label className="sel">
            <span>Sort</span>
            <select className="select" value={sort} onChange={(e) => update('sort', e.target.value)}>
              {Object.entries(SORTS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
            </select>
          </label>
        </div>
      </div>

      {chips.length > 0 && (
        <div className="active-chips" aria-label="Active filters">
          {chips.map((c) => (
            <button key={c.key} className="tagchip" onClick={() => removeChip(c.key)} aria-label={`Remove filter ${c.label}`}>{c.label}<Icon name="x" size={12} /></button>
          ))}
          <button className="link small" onClick={clearAll}>Clear all</button>
        </div>
      )}

      {!ready ? (
        <div style={{ paddingBottom: 96 }}><GridSkeleton count={6} /></div>
      ) : results.length ? (
        <div className="grid stagger" style={{ paddingBottom: 96 }}>
          {results.map((l, i) => <div key={l.id} style={{ '--i': Math.min(i, 8) }}><ListingCard listing={l} /></div>)}
        </div>
      ) : (
        <div className="empty" style={{ marginBottom: 96 }}>
          <span className="empty-icon"><Icon name="search" size={22} /></span>
          <h3>No results{q && <> for “{q}”</>}</h3>
          <p className="muted mt-8">Try a different keyword, widen the price range, or clear your filters.</p>
          <button className="btn mt-24" onClick={() => setParams({}, { replace: true })}>Clear search and filters</button>
        </div>
      )}

      <FilterDrawer open={drawer} onClose={() => setDrawer(false)} values={{ type, min, max, rating, free }} onChange={update} onClear={clearAll} count={results.length} />
    </div>
  )
}
