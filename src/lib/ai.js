// Simulated AI for the prototype. Nothing here calls a model: results come from
// small deterministic rules, delivered with a short delay so the UI behaves like
// the real thing. Swap each function body for a fetch('/api/ai/...') later.
import { CATEGORIES, TYPES } from '../data/seed'

export const wait = (ms) => new Promise((r) => setTimeout(r, ms))

const STOP = new Set(['a', 'an', 'the', 'and', 'or', 'for', 'to', 'of', 'in', 'on', 'with', 'how', 'my', 'your', 'about', 'guide', 'that', 'is', 'are', 'i', 'want', 'something', 'show', 'me', 'find'])
const titleCase = (s) => s.replace(/\b([a-z])/g, (m) => m.toUpperCase())
const words = (s) => s.toLowerCase().replace(/[^a-z0-9\s$.-]/g, ' ').split(/\s+/).filter(Boolean)

const CAT_HINTS = {
  Marketing: ['marketing', 'email', 'seo', 'ads', 'growth', 'outreach', 'brand', 'audience', 'copy', 'content'],
  Productivity: ['notion', 'productivity', 'workflow', 'template', 'automation', 'habits', 'focus', 'crm'],
  Business: ['business', 'pricing', 'sales', 'revenue', 'strategy', 'finance', 'customers', 'consulting'],
  Startups: ['startup', 'founder', 'fundraising', 'pitch', 'deck', 'seed', 'investor', 'launch'],
  Engineering: ['code', 'python', 'engineering', 'api', 'javascript', 'software', 'dev', 'architecture', 'data'],
}
const TYPE_HINTS = { audio: ['audio', 'podcast', 'talk', 'listen'], video: ['video', 'watch', 'course', 'walkthrough'], files: ['files', 'download', 'pack', 'bundle', 'kit'], link: ['link', 'notion', 'template', 'doc'], text: ['read', 'article', 'guide', 'playbook', 'text'] }

export function guessCategory(text) {
  const w = words(text)
  let best = null
  let top = 0
  for (const c of CATEGORIES) {
    const score = w.filter((x) => CAT_HINTS[c]?.includes(x)).length
    if (score > top) { top = score; best = c }
  }
  return best
}

/** Creator assistant: from a one-line idea, draft a title, free preview and category. */
export async function draftListing({ idea, type = 'text' }) {
  await wait(900 + Math.random() * 500)
  const topic = idea.trim().replace(/[.!?]+$/, '')
  const cleaned = topic.replace(/^(an?|the)\s+(guide|playbook|course|talk|template|toolkit)\s+(to|on|for|about)\s+/i, '').replace(/^(how to|learn|learning)\s+/i, '')
  const small = new Set(['a', 'an', 'the', 'and', 'or', 'for', 'to', 'of', 'in', 'on', 'with'])
  const subject = cleaned.split(/\s+/).slice(0, 7).map((w, i) => (i > 0 && small.has(w.toLowerCase()) ? w.toLowerCase() : titleCase(w))).join(' ') || titleCase(topic)
  const format = { text: 'Playbook', link: 'Template Kit', audio: 'Audio Briefing', video: 'Video Walkthrough', files: 'Toolkit' }[type] ?? 'Guide'
  const title = `${subject}: A Practical ${format}`.slice(0, 90)
  const teaser = [
    `Most advice on ${subject.toLowerCase()} stays vague. This ${format.toLowerCase()} gets specific.`,
    `Inside you will find the exact steps, real examples and the mistakes worth avoiding, written for people who want to apply it this week.`,
    `The free preview covers why it matters and the first step. Unlock the full piece for the complete walkthrough.`,
  ].join('\n\n')
  return { title, teaser, category: guessCategory(topic) }
}

/** Explains an LPM suggestion in plain language. */
export async function explainPrice({ suggestion }) {
  await wait(700)
  const { price, basis, steps, confidence, low, high } = suggestion
  const pct = (n) => `${Math.abs(Math.round(n * 100))}%`
  const moves = steps.filter((st) => st.pct).map((st) => `${st.pct > 0 ? 'up' : 'down'} ${pct(st.pct)} for ${String(st.label).toLowerCase()}`)
  const lead = `The base comes from ${String(basis.label).toLowerCase()}.`
  const adj = moves.length ? ` Adjusted ${moves.join(', ')}.` : ' No adjustments apply yet.'
  return `${lead}${adj} That lands on $${price}, typically $${low} to $${high}, with ${confidence.toLowerCase()} confidence. Treat it as a starting point and test it before changing it.`
}

/** Smart search: turn a sentence into marketplace filters. Returns null if it is just keywords. */
export function parseQuery(input) {
  const raw = input.trim()
  if (raw.split(/\s+/).length < 3) return null
  const lower = raw.toLowerCase()
  const f = {}
  const chips = []

  const under = lower.match(/(?:under|below|less than|max|up to|<)\s*\$?(\d+)/)
  const over = lower.match(/(?:over|above|more than|min|>)\s*\$?(\d+)/)
  if (under) { f.max = under[1]; chips.push(`Under $${under[1]}`) }
  if (over) { f.min = over[1]; chips.push(`Over $${over[1]}`) }
  if (/\b(free|no cost)\b/.test(lower)) { f.free = '1'; chips.push('Free') }
  if (/\b(cheap|affordable|budget)\b/.test(lower) && !f.max) { f.max = '15'; chips.push('Under $15') }

  for (const [t, hints] of Object.entries(TYPE_HINTS)) {
    if (hints.some((h) => new RegExp(`\\b${h}\\b`).test(lower)) && TYPES[t]) { f.type = t; chips.push(TYPES[t].label); break }
  }
  const cat = guessCategory(raw)
  if (cat) { f.cat = cat; chips.push(cat) }

  const keep = words(raw).filter((w) => !STOP.has(w) && !/^\$?\d+$/.test(w) && !['under', 'below', 'over', 'above', 'less', 'than', 'cheap', 'free', 'budget', 'affordable', 'max', 'min', 'up'].includes(w) && !Object.values(TYPE_HINTS).flat().includes(w) && !Object.values(CAT_HINTS).flat().includes(w))
  if (keep.length) f.q = keep.slice(0, 3).join(' ')
  if (!chips.length && !f.q) return null
  return { filters: f, chips, url: `/marketplace?${new URLSearchParams(f).toString()}` }
}
