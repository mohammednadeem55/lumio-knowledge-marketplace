// Local retrieval for the assistant (the "R" in RAG). It indexes only what the
// current user may see: public previews, creator bios and reviews, plus the full
// text of content they own or bought. Ranking is BM25. The answer step is a
// template that quotes the best sentences with citations; a real model would
// slot in after `retrieve` and receive the same passages as context.

import { BRAND } from '../brand'

const STOP = new Set('a an the and or but if of to in on for with at by from as is are was were be been it its this that these those i you we they my your our their me us what which who whom how why when where do does did can could should would will may might about into than then so not no yes any some more most very also just over under out up down off one two get gets got have has had there here such per via'.split(' '))
const stem = (w) => w.replace(/(ing|edly|ed|ly|es|s)$/, (m, _x, i) => (w.length - m.length >= 3 ? '' : m))
export const tokenize = (s) => s.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter((w) => w.length > 1 && !STOP.has(w)).map(stem)

const paragraphs = (s) => (s || '').split(/\n{2,}|\n/).map((p) => p.trim()).filter((p) => p.length > 20)

export function buildIndex({ listings, reviews, seller, canAccess }) {
  const chunks = []
  for (const l of listings.filter((x) => x.status === 'published')) {
    const who = seller(l)
    const base = { listingId: l.id, title: l.title }
    chunks.push({ ...base, kind: 'Overview', text: `${l.title}. ${l.category} ${l.type ?? ''} by ${who.name}.` })
    for (const p of paragraphs(l.teaser)) chunks.push({ ...base, kind: 'Preview', text: p })
    if (who.bio) chunks.push({ ...base, kind: 'Creator', text: `${who.name}: ${who.bio}` })
    for (const r of reviews.filter((x) => x.listingId === l.id && x.text)) chunks.push({ ...base, kind: 'Review', text: r.text })
    if (canAccess(l)) for (const p of paragraphs(l.body)) chunks.push({ ...base, kind: 'Full text', text: p })
  }
  const docs = chunks.map((c) => ({ ...c, terms: tokenize(`${c.title} ${c.text}`) }))
  const df = new Map()
  for (const d of docs) for (const t of new Set(d.terms)) df.set(t, (df.get(t) ?? 0) + 1)
  const avg = docs.reduce((s, d) => s + d.terms.length, 0) / Math.max(1, docs.length)
  return { docs, df, avg, n: docs.length }
}

export function retrieve(index, query, k = 6) {
  const q = [...new Set(tokenize(query))]
  if (!q.length) return []
  const k1 = 1.4
  const b = 0.75
  return index.docs
    .map((d) => {
      const tf = new Map()
      for (const t of d.terms) tf.set(t, (tf.get(t) ?? 0) + 1)
      let score = 0
      let hit = 0
      for (const t of q) {
        const f = tf.get(t)
        if (!f) continue
        hit += 1
        const idf = Math.log(1 + (index.n - (index.df.get(t) ?? 0) + 0.5) / ((index.df.get(t) ?? 0) + 0.5))
        score += idf * ((f * (k1 + 1)) / (f + k1 * (1 - b + (b * d.terms.length) / index.avg)))
      }
      const weight = { Review: 0.6, Creator: 0.8, Overview: 0.7 }[d.kind] ?? 1
      const titleTerms = new Set(tokenize(d.title))
      const titleCov = q.filter((t) => titleTerms.has(t)).length / q.length
      return { ...d, score: score * weight * (1 + 1.5 * titleCov) * (0.6 + 0.4 * (hit / q.length)), coverage: hit / q.length }
    })
    .filter((d) => d.score > 0)
    .sort((a, b2) => b2.score - a.score)
    .slice(0, k)
}

const sentences = (s) => s.match(/[^.!?]+[.!?]?/g)?.map((x) => x.trim()).filter((x) => x.length > 25) ?? [s]

/** Compose an extractive answer with numbered citations. Returns null if nothing relevant. */
export function answer(question, hits) {
  const q = new Set(tokenize(question))
  const top = hits.filter((h) => h.kind !== 'Overview' && h.coverage >= 0.34)
  if (!top.length) return null
  const sources = []
  const lines = []
  const seen = new Set()
  for (const h of top) {
    if (lines.length >= 3) break
    const best = sentences(h.text).map((s) => ({ s, sc: tokenize(s).filter((t) => q.has(t)).length })).sort((a, b) => b.sc - a.sc)[0]
    if (!best || best.sc < 1 || seen.has(best.s)) continue
    seen.add(best.s)
    let n = sources.findIndex((x) => x.listingId === h.listingId && x.kind === h.kind)
    if (n < 0) { sources.push({ listingId: h.listingId, title: h.title, kind: h.kind }); n = sources.length - 1 }
    lines.push(`${best.s.replace(/\s+/g, ' ')} [${n + 1}]`)
  }
  if (!lines.length) return null
  return { text: `From what is on ${BRAND.name}:\n${lines.map((l) => `• ${l}`).join('\n')}`, sources }
}
