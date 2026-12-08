import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import CreatorCard from '../components/CreatorCard'
import Cover from '../components/Cover'
import Icon from '../components/Icons'
import ListingCard from '../components/ListingCard'
import { Reveal } from '../components/Motion'
import { CATEGORIES, TYPES } from '../data/seed'
import { useStore } from '../lib/store'

const HERO_TILES = [
  { id: 'hero-a', category: 'Marketing', type: 'video' },
  { id: 'hero-b', category: 'Business', type: 'audio' },
  { id: 'hero-c', category: 'Productivity', type: 'files' },
]

const BUYER_STEPS = [
  { icon: 'search', title: 'Find something worth it', text: 'Browse by category or type and read a free preview first.' },
  { icon: 'card', title: 'Unlock in seconds', text: 'Pay once. No subscription, and never charged twice.' },
  { icon: 'book', title: 'Keep it forever', text: 'Everything you buy lives in your library, ready to open.' },
]
const CREATOR_STEPS = [
  { icon: 'edit', title: 'Create', text: 'Text, links, audio, video or files, with a free preview.' },
  { icon: 'tag', title: 'Price', text: 'Get a suggested price from live market data, then decide.' },
  { icon: 'chart', title: 'Track', text: 'Watch views, sales and earnings in your Studio.' },
]
const TYPE_ICON = { text: 'text', link: 'link', audio: 'audio', video: 'video', files: 'files' }

export default function Home() {
  const { listings, user, sellerStats } = useStore()
  const navigate = useNavigate()
  const [q, setQ] = useState('')

  const live = listings.filter((l) => l.status === 'published')
  const topCreators = [...new Set(live.map((l) => l.sellerId))].sort((a, b) => sellerStats(b).sales - sellerStats(a).sales).slice(0, 3)
  const featured = [...live].sort((a, b) => b.sales - a.sales).slice(0, 3)

  const search = (e) => {
    e.preventDefault()
    navigate(q.trim() ? `/marketplace?q=${encodeURIComponent(q.trim())}` : '/marketplace')
  }

  return (
    <>
      <div className="container">
        <section className="hero">
          <div className="stack gap-16 hero-copy">
            <span className="pill rise" style={{ '--i': 0 }}><Icon name="bolt" size={14} />Pay once. Own it forever.</span>
            <h1 className="rise" style={{ '--i': 1 }}>Knowledge worth <span className="hl">paying for.</span></h1>
            <p className="rise" style={{ '--i': 2 }}>Read a free preview, unlock the full piece in seconds, and keep it in your library. Creators set the price and keep 90%.</p>
            <form className="searchbar mt-16 rise" style={{ '--i': 3 }} onSubmit={search} role="search">
              <Icon name="search" size={20} />
              <input type="search" placeholder="Search guides, talks, files" aria-label="Search content" value={q} onChange={(e) => setQ(e.target.value)} />
              <button type="submit">Search</button>
            </form>
            <div className="hero-cta rise" style={{ '--i': 4 }}>
              <Link className="btn" to="/marketplace">Browse marketplace</Link>
              <Link className="btn ghost" to={user?.role === 'creator' ? '/studio/new' : '/signup'}>Start selling<span className="arrow" aria-hidden="true">→</span></Link>
            </div>
          </div>
          <div className="hero-art" aria-hidden="true">
            {HERO_TILES.map((t, i) => (
              <div key={t.id} className={`hero-tile t${i}`}><Cover listing={t} /></div>
            ))}
          </div>
        </section>

        <section className="section">
          <Reveal className="section-head">
            <div>
              <span className="eyebrow">Trending</span>
              <h2 className="mt-8">Popular right now</h2>
            </div>
            <Link className="link-arrow" to="/marketplace">View all<span className="arrow" aria-hidden="true">→</span></Link>
          </Reveal>
          <div className="grid mt-24">
            {featured.map((l, i) => <Reveal key={l.id} delay={i * 90}><ListingCard listing={l} /></Reveal>)}
          </div>
        </section>

        <section className="section">
          <Reveal className="section-head">
            <div>
              <span className="eyebrow">Browse</span>
              <h2 className="mt-8">Explore by category</h2>
            </div>
          </Reveal>
          <div className="cats mt-24">
            {CATEGORIES.map((c, i) => (
              <Reveal key={c} delay={i * 60}>
                <Link className="cat card" to={`/marketplace?cat=${encodeURIComponent(c)}`}>
                  <span className="cat-dot" data-cat={c} />
                  <strong>{c}</strong>
                  <span className="muted small">{(n => `${n} listing${n === 1 ? '' : 's'}`)(live.filter((l) => l.category === c).length)}</span>
                  <span className="arrow" aria-hidden="true">→</span>
                </Link>
              </Reveal>
            ))}
          </div>
          <Reveal className="types mt-24">
            {Object.entries(TYPES).map(([k, t]) => (
              <Link key={k} className="chip" to={`/marketplace?type=${k}`}><Icon name={TYPE_ICON[k]} size={14} />&nbsp;{t.label}</Link>
            ))}
          </Reveal>
        </section>

        <section className="section">
          <Reveal className="section-head">
            <div>
              <span className="eyebrow">Creators</span>
              <h2 className="mt-8">Learn from people who do the work</h2>
            </div>
            <Link className="link-arrow" to="/creators">All creators<span className="arrow" aria-hidden="true">→</span></Link>
          </Reveal>
          <div className="creators-grid mt-24">
            {topCreators.map((id, i) => <Reveal key={id} delay={i * 90}><CreatorCard id={id} /></Reveal>)}
          </div>
        </section>

        <section className="section">
          <div className="how">
            <Reveal className="card pad stack gap-16">
              <span className="eyebrow">For buyers</span>
              <h2>Unlock what you need</h2>
              <ol className="steps">
                {BUYER_STEPS.map((s, i) => (
                  <li key={s.title}><span className="step-icon"><Icon name={s.icon} size={18} /></span><div><strong>{s.title}</strong><p className="muted small">{s.text}</p></div></li>
                ))}
              </ol>
            </Reveal>
            <Reveal delay={120} className="card pad stack gap-16">
              <span className="eyebrow">For creators</span>
              <h2>Turn what you know into income</h2>
              <ol className="steps">
                {CREATOR_STEPS.map((s) => (
                  <li key={s.title}><span className="step-icon"><Icon name={s.icon} size={18} /></span><div><strong>{s.title}</strong><p className="muted small">{s.text}</p></div></li>
                ))}
              </ol>
            </Reveal>
          </div>
        </section>

        <Reveal as="section" className="cta">
          <div>
            <h2>Ready to share what you know?</h2>
            <p>Create a free account, publish in minutes, and keep 90% of every sale.</p>
          </div>
          <div className="row gap-12 wrap">
            <Link className="btn light" to={user?.role === 'creator' ? '/studio/new' : '/signup'}>Start selling</Link>
            <Link className="btn outline-light" to="/marketplace">Browse content</Link>
          </div>
        </Reveal>
      </div>
    </>
  )
}
