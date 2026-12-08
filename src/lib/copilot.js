// Simulated editor co-pilot: turns a sentence into edits to the listing form.
// Rule-based, no model. Returns { patch, notes } or null when it does not understand.
import { CATEGORIES, PRICE_LIMITS, TYPES } from '../data/seed'
import { draftListing, wait } from './ai'
import { usd } from './format'

const caps = (s) => s.replace(/\b([a-z])/g, (m) => m.toUpperCase())
const firstSentences = (s, n) => (s.replace(/\s+/g, ' ').match(/[^.!?]+[.!?]+/g) ?? [s]).slice(0, n).join(' ').trim()

export const EXAMPLES = ['Make the title shorter', 'Set the price to $12', 'Move it to Startups', 'Make the preview shorter']

export async function editForm(command, form) {
  const text = command.trim()
  const t = text.toLowerCase()
  const patch = {}
  const notes = []

  const rename = text.match(/(?:rename(?: it)?|call it|name it|title(?: it)?)\s*(?:to|as|:)?\s*["“]?(.{3,90}?)["”]?\s*$/i)
  if (rename && /^(rename|call|name|title)|title (to|as|:)/i.test(text)) { patch.title = rename[1]; notes.push('Renamed the title') }
  else if (/(short|trim|tight|condense).*title|title.*(short|tight)/.test(t)) {
    const base = form.title.split(/[:\-–—]/)[0].trim()
    patch.title = base.length >= 8 ? base : form.title.split(/\s+/).slice(0, 6).join(' ')
    notes.push('Shortened the title')
  } else if (/(punch|catch|sharp|better|improve|stronger).*title|title.*(punch|catch|sharper|better|stronger)/.test(t)) {
    const base = form.title.split(/[:\-–—]/)[0].trim() || form.title
    patch.title = `${base}: What Actually Works`.slice(0, 90)
    notes.push('Gave the title a stronger angle')
  }

  const cat = CATEGORIES.find((c) => t.includes(c.toLowerCase()))
  if (cat && /(categor|move|put|file|under|switch|set|change)/.test(t) && cat !== form.category) { patch.category = cat; notes.push(`Set the category to ${cat}`) }

  const free = /\b(make it|set it|mark it|it should be)?\s*\bfree\b/.test(t) && !/\bnot free\b/.test(t) && /(make|set|mark|should|go|be)/.test(t)
  const priceMatch = t.match(/\$\s?(\d+(?:\.\d{1,2})?)|\b(?:price|cost|charge)\b[^0-9]{0,12}(\d+(?:\.\d{1,2})?)/)
  if (free) { patch.free = true; notes.push('Marked it as free') }
  else if (priceMatch) {
    const n = Number(priceMatch[1] ?? priceMatch[2])
    if (n < PRICE_LIMITS.min || n > PRICE_LIMITS.max) return { patch: {}, notes: [], error: `Prices run from ${usd(PRICE_LIMITS.min)} to ${usd(PRICE_LIMITS.max)}.` }
    patch.price = String(n); patch.free = false; notes.push(`Set the price to ${usd(n)}`)
  } else if (/\b(not free|paid|start charging)\b/.test(t)) { patch.free = false; notes.push('Made it a paid listing') }

  const type = Object.keys(TYPES).find((k) => new RegExp(`\\b${k}\\b`).test(t))
  if (type && /(switch|change|make it|turn|convert)/.test(t) && type !== form.type && !patch.category) { patch.type = type; notes.push(`Changed the content type to ${TYPES[type].label}`) }

  if (/(clear|empty|reset|remove).*(preview|teaser)/.test(t)) { patch.teaser = ''; notes.push('Cleared the free preview') }
  else if (/(short|trim|tight|condense).*(preview|teaser|description)|(preview|teaser|description).*(short|tight)/.test(t) && form.teaser) {
    patch.teaser = firstSentences(form.teaser, 2); notes.push('Shortened the free preview')
  } else if (/(longer|expand|more detail|elaborate).*(preview|teaser|description)|(preview|teaser).*(longer|expand)/.test(t) && form.teaser) {
    patch.teaser = `${form.teaser.trim()}\n\nYou will also get the templates, examples and checklists used throughout, so you can apply it the same day.`; notes.push('Expanded the free preview')
  } else if (/(rewrite|improve|redo|regenerate|polish|fix).*(preview|teaser|description)|(preview|teaser).*(better|improve|rewrite)/.test(t)) {
    const out = await draftListing({ idea: form.title || text, type: form.type })
    patch.teaser = out.teaser; notes.push('Rewrote the free preview')
  }

  if (!notes.length) return null
  await wait(600)
  return { patch, notes, titleCase: caps }
}
