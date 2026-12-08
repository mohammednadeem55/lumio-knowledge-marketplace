import { useEffect, useState } from 'react'

/** Simulated network latency so loading states are real UI, shown once per page load per key. */
const seen = new Set()
export function useReady(key, ms = 550) {
  const [ready, setReady] = useState(seen.has(key))
  useEffect(() => {
    if (seen.has(key)) return undefined
    const t = setTimeout(() => { seen.add(key); setReady(true) }, ms)
    return () => clearTimeout(t)
  }, [key, ms])
  return ready
}

export function CardSkeleton() {
  return (
    <div className="card listing skeleton-card" aria-hidden="true">
      <div className="sk sk-cover" />
      <div className="stack gap-12 pad">
        <div className="sk sk-line" style={{ width: '40%' }} />
        <div className="sk sk-line lg" style={{ width: '85%' }} />
        <div className="sk sk-line" style={{ width: '100%' }} />
        <div className="sk sk-line" style={{ width: '70%' }} />
      </div>
    </div>
  )
}

export function GridSkeleton({ count = 6 }) {
  return (
    <div className="grid" role="status" aria-label="Loading content">
      {Array.from({ length: count }, (_, i) => <CardSkeleton key={i} />)}
    </div>
  )
}
