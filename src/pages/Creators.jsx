import CreatorCard from '../components/CreatorCard'
import { useStore } from '../lib/store'

export default function Creators() {
  const { listings, sellerStats } = useStore()
  const ids = [...new Set(listings.filter((l) => l.status === 'published').map((l) => l.sellerId))]
    .sort((a, b) => sellerStats(b).sales - sellerStats(a).sales)
  return (
    <div className="container page">
      <h1>Creators</h1>
      <p className="muted mt-8">The people behind the content. Open a profile to see everything they have published.</p>
      <div className="creators-grid stagger mt-32">
        {ids.map((id, i) => <div key={id} style={{ '--i': i }}><CreatorCard id={id} /></div>)}
      </div>
    </div>
  )
}
