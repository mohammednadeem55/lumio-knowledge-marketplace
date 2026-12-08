import { PRICE_LIMITS } from '../data/seed'

/*
 * Liquid pricing: a transparent, rule-based suggestion that moves with the
 * market. Every input is a live signal from the marketplace, so the suggestion
 * changes as listings, sales and reviews change. Suggestions never change a
 * price on their own; the creator always decides.
 *
 *   price = median(comparable listings) x (1 + sum of adjustments)
 *
 * Adjustments (each shown to the creator, total capped to -20% / +30%):
 *   Depth      text by length, files by count, audio and video for production effort
 *   Demand     the category's average sales per listing versus the whole market
 *   Reputation a creator with strong reviews can price a little higher
 */

export const RULES = {
  minComps: 3, // comparables needed before trusting a tier
  demandHigh: 1.25, // category sales vs market average
  demandLow: 0.75,
  reputationAvg: 4.5,
  reputationMinReviews: 3,
  cap: { min: -0.2, max: 0.3 },
  rangeSpread: 0.15,
  insightMinViews: 200,
}

const DEFAULT_BASE = { text: 9, link: 8, audio: 12, video: 15, files: 10 }

const median = (nums) => {
  const s = [...nums].sort((a, b) => a - b)
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}
const mean = (nums) => (nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : 0)
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n))
const words = (t) => (t.trim() ? t.trim().split(/\s+/).length : 0)

const live = (listings, excludeId) =>
  listings.filter((l) => l.status === 'published' && l.price > 0 && l.id !== excludeId)

export function suggestPrice({ draft, listings, sellerRating }) {
  const pool = live(listings, draft.id)
  const type = draft.type ?? 'text'

  // 1. Base: the most specific comparable group that has enough listings.
  const tiers = [
    { label: `${draft.category} ${type} listings`, items: pool.filter((l) => l.category === draft.category && (l.type ?? 'text') === type) },
    { label: `${draft.category} listings`, items: pool.filter((l) => l.category === draft.category) },
    { label: 'paid listings across the marketplace', items: pool },
  ]
  const tier = tiers.find((t) => t.items.length >= RULES.minComps)
  const base = tier ? median(tier.items.map((l) => l.price)) : DEFAULT_BASE[type] ?? 9
  const basis = tier
    ? { label: `Median of ${tier.items.length} ${tier.label}`, count: tier.items.length }
    : { label: 'Starting point for this content type (not enough comparable listings yet)', count: 0 }

  const steps = []

  // 2. Depth.
  if (type === 'text') {
    const w = words(draft.body ?? '')
    if (w >= 1000) steps.push({ label: 'In-depth text', note: `${w} words`, pct: 0.1 })
    else if (w > 0 && w < 300) steps.push({ label: 'Short text', note: `${w} words`, pct: -0.1 })
  } else if (type === 'files') {
    const n = draft.files?.length ?? 0
    if (n > 1) steps.push({ label: 'Multiple files', note: `${n} files`, pct: Math.min(0.15, (n - 1) * 0.05) })
  } else if (type === 'audio' || type === 'video') {
    steps.push({ label: `${type === 'video' ? 'Video' : 'Audio'} production effort`, note: 'Recorded media', pct: 0.1 })
  }

  // 3. Demand: how well this category sells compared with the whole market.
  const cat = pool.filter((l) => l.category === draft.category)
  if (cat.length >= 2 && pool.length >= RULES.minComps) {
    const ratio = mean(cat.map((l) => l.sales)) / Math.max(1, mean(pool.map((l) => l.sales)))
    if (ratio >= RULES.demandHigh) steps.push({ label: 'High demand', note: `${draft.category} sells ${ratio.toFixed(1)}x the market average`, pct: 0.1 })
    else if (ratio <= RULES.demandLow) steps.push({ label: 'Softer demand', note: `${draft.category} sells ${ratio.toFixed(1)}x the market average`, pct: -0.1 })
  }

  // 4. Reputation.
  if (sellerRating && sellerRating.count >= RULES.reputationMinReviews && sellerRating.avg >= RULES.reputationAvg) {
    steps.push({ label: 'Strong reviews', note: `${sellerRating.avg.toFixed(1)} from ${sellerRating.count} reviews`, pct: 0.05 })
  }

  const total = clamp(steps.reduce((s, x) => s + x.pct, 0), RULES.cap.min, RULES.cap.max)
  const bound = (n) => clamp(Math.round(n), PRICE_LIMITS.min, PRICE_LIMITS.max)
  const price = bound(base * (1 + total))

  return {
    price,
    low: bound(price * (1 - RULES.rangeSpread)),
    high: bound(price * (1 + RULES.rangeSpread)),
    base: Math.round(base * 100) / 100,
    basis,
    steps,
    totalPct: total,
    confidence: basis.count >= 5 ? 'High' : basis.count >= RULES.minComps ? 'Medium' : 'Low',
  }
}

/**
 * Pricing signal for a live listing: its conversion (sales per view) against
 * the same category. Needs enough views to mean anything.
 */
export function pricingInsight(listing, listings, rating) {
  if (listing.status !== 'published' || listing.price === 0) return null
  const views = listing.views ?? 0
  if (views < RULES.insightMinViews) {
    return { tone: 'neutral', text: `Not enough traffic for a pricing signal yet (${views} of ${RULES.insightMinViews} views).` }
  }
  const peers = live(listings, listing.id).filter((l) => l.category === listing.category && (l.views ?? 0) >= RULES.insightMinViews)
  if (peers.length < 2) return { tone: 'neutral', text: 'Not enough comparable listings in this category for a signal.' }

  const peerConv = peers.reduce((s, l) => s + l.sales, 0) / peers.reduce((s, l) => s + l.views, 0)
  const conv = listing.sales / views
  const rel = peerConv ? conv / peerConv : 1
  const strong = rating?.count >= RULES.reputationMinReviews ? rating.avg >= 4.5 : true

  if (rel >= 1.25 && strong) {
    const to = clamp(Math.round(listing.price * 1.15), PRICE_LIMITS.min, PRICE_LIMITS.max)
    return { tone: 'up', suggested: to, text: `Converting ${rel.toFixed(1)}x the category rate. Demand looks strong: consider testing $${to}.` }
  }
  if (rel <= 0.6) {
    const to = clamp(Math.round(listing.price * 0.85), PRICE_LIMITS.min, PRICE_LIMITS.max)
    return { tone: 'down', suggested: to, text: `Converting ${rel.toFixed(1)}x the category rate. Try a stronger preview, or test $${to}.` }
  }
  return { tone: 'ok', text: 'Priced in line with the market.' }
}
