// Simulated "do it for me" assistant. A small rule-based intent parser maps a
// sentence to real store actions. No model is involved: swap `plan` for a call
// to a tool-using model later and keep the same { reply, actions } contract.
import { PRICE_LIMITS, TYPES } from '../data/seed'
import { usd as money, validatePrice } from './format'
import { draftListing, parseQuery } from './ai'
import { suggestPrice } from './pricing'
import { answer, buildIndex, retrieve } from './rag'
import { applyTheme } from './theme'
import { BRAND } from '../brand'

const STOP = new Set(['a', 'an', 'the', 'my', 'me', 'to', 'of', 'for', 'on', 'in', 'and', 'it', 'is', 'please', 'can', 'you', 'i', 'want', 'listing', 'listings', 'guide', 'price', 'set', 'change', 'make', 'update', 'publish', 'unpublish', 'buy', 'open', 'show', 'find', 'go', 'at', 'as', 'all', 'now', 'down', 'take', 'hide', 'pause', 'purchase', 'unlock', 'that', 'this', 'your', 'you', 'how', 'what', 'much', 'have', 'with', 'from'])
const PAGES = [
  { re: /\bhome\b/, to: '/', label: 'Home' },
  { re: /\bmarket ?place\b|\bbrowse\b|\bexplore\b/, to: '/marketplace', label: 'Marketplace' },
  { re: /\bcreators?\b/, to: '/creators', label: 'Creators' },
  { re: /\blibrary\b|\bpurchases\b|\bwhat i bought\b/, to: '/library', label: 'Library' },
  { re: /\bpayouts?\b/, to: '/studio/payouts', label: 'Payouts', creator: true },
  { re: /\bstudio\b|\bdashboard\b/, to: '/studio', label: 'Studio', creator: true },
  { re: /\bsettings?\b|\baccount\b|\bprofile settings\b/, to: '/settings', label: 'Settings' },
]

const tokens = (s) => s.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter((w) => w.length > 1 && !STOP.has(w))
function matchListing(text, pool) {
  const t = tokens(text)
  if (!t.length) return null
  const scored = pool.map((l) => ({ l, s: t.filter((w) => l.title.toLowerCase().includes(w)).length })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s)
  if (!scored.length) return null
  if (scored[1] && scored[1].s === scored[0].s) return { ambiguous: scored.filter((x) => x.s === scored[0].s).map((x) => x.l).slice(0, 3) }
  return { listing: scored[0].l }
}

export const SUGGESTIONS = {
  creator: ['Create a guide about cold email outreach', 'How much have I earned?', 'Publish my drafts', 'Request a payout', 'Set the price of Pricing Your First SaaS Product to $19'],
  buyer: ['Find cheap audio talks about pricing', 'Open my library', 'Switch to dark mode', 'Mark my notifications as read'],
  guest: ['Find guides about startups under $20', 'Show me the creators', 'Switch to dark mode', 'Take me to sign up'],
}

const say = (reply, extra = {}) => ({ reply, actions: [], ...extra })

/** Turn a sentence into a plan. Pure apart from reading the store snapshot in `ctx`. */
export function plan(input, ctx) {
  const { user, listings, store } = ctx
  const text = input.trim()
  const t = text.toLowerCase()
  const creator = user?.role === 'creator'
  const mine = listings.filter((l) => l.sellerId === user?.id)
  const live = listings.filter((l) => l.status === 'published')
  const creatorOnly = (what) => say(`${what} is for creator accounts. You can switch by signing up as a creator.`)

  if (!text) return say('Tell me what you would like to do.')
  if (/^(hi|hello|hey|help|what can you do|\?)/.test(t)) {
    return say(user ? 'I can find content, open pages, draft and publish listings, change prices, check earnings and request payouts. Just say what you need, for example the suggestions below. I always ask before changing anything.' : 'I can find content and open pages. Log in to let me draft listings, check earnings and more.')
  }

  // Theme
  if (/\b(dark|light)\b/.test(t) && /(mode|theme|switch|turn|make|use|enable)/.test(t)) {
    const to = /\blight\b/.test(t) ? 'light' : 'dark'
    return say(`Switching to ${to} mode.`, { actions: [{ label: `Switch to ${to} mode`, run: () => applyTheme(to) }] })
  }

  // Log out
  if (/\b(log|sign) ?out\b/.test(t)) {
    if (!user) return say('You are not logged in.')
    return say('I can log you out.', { confirm: `Log out of ${BRAND.name}?`, actions: [{ label: 'Log out', run: ({ navigate }) => { navigate('/'); store.logout() } }] })
  }

  // Notifications
  if (/notification/.test(t) && /(read|clear|dismiss)/.test(t)) {
    if (!user) return say('Log in to see notifications.')
    return say('Marking your notifications as read.', { actions: [{ label: 'Mark all notifications read', run: () => store.markNotificationsRead() }] })
  }

  // Payout (before earnings, which shares words)
  if (/\b(payout|withdraw|cash ?out|pay me)\b/.test(t) && /(request|withdraw|cash|send|pay me|get|take|transfer)/.test(t)) {
    if (!creator) return creatorOnly('Payouts')
    const { available } = store.payoutSummary(user.id)
    if (available < 20) return say(`You have ${money(available)} available. Payouts start at $20, so there is nothing to withdraw yet.`)
    return say(`You have ${money(available)} available to withdraw.`, { confirm: `Request a payout of ${money(available)}?`, actions: [{ label: `Request payout of ${money(available)}`, run: () => store.requestPayout() }, { label: 'Open payouts', nav: true, run: ({ navigate }) => navigate('/studio/payouts') }] })
  }

  // Earnings and stats
  if (/(earn|revenue|income|balance|how am i doing|how much|sales|stats|performance)/.test(t) && !/(find|search|under|cheap)/.test(t)) {
    if (!creator) return creatorOnly('Earnings')
    const sum = store.payoutSummary(user.id)
    const sales = store.salesFor(user.id)
    const best = [...mine].sort((a, b) => b.sales - a.sales)[0]
    return say('Here is where you stand.', {
      card: { title: 'Your earnings', rows: [['Lifetime net', money(sum.lifetime)], ['Available to withdraw', money(sum.available)], ['Pending (7 days)', money(sum.pending)], ['Paid out', money(sum.paid)], ['Orders', String(sales.length)], ...(best ? [['Top listing', `${best.title} (${best.sales} sales)`]] : [])] },
      actions: [{ label: 'Open Studio', nav: true, run: ({ navigate }) => navigate('/studio') }],
      close: false,
    })
  }

  // Publish
  if (/\bpublish\b/.test(t) && !/unpublish/.test(t)) {
    if (!creator) return creatorOnly('Publishing')
    const drafts = mine.filter((l) => l.status === 'draft')
    const hit = matchListing(text, drafts)
    let targets = []
    if (hit?.listing) targets = [hit.listing]
    else if (hit?.ambiguous) return say(`Which one? ${hit.ambiguous.map((l) => `“${l.title}”`).join(', ')}.`)
    else if (/\b(all|drafts|everything)\b/.test(t) || drafts.length === 1) targets = drafts
    if (!drafts.length) return say('You have no drafts to publish.')
    if (!targets.length) return say('Which draft should I publish? Name it, or say “publish all drafts”.')
    const ready = targets.filter((l) => l.title && l.teaser && (l.free || validatePrice(String(l.price), false) === ''))
    const skipped = targets.length - ready.length
    if (!ready.length) return say('Those drafts are missing a title, preview or price, so I cannot publish them yet. I can open the editor instead.', { actions: [{ label: 'Open the editor', nav: true, run: ({ navigate }) => navigate(`/studio/${targets[0].id}`) }] })
    return say(`Ready to publish ${ready.length} listing${ready.length > 1 ? 's' : ''}${skipped ? ` (${skipped} skipped: incomplete)` : ''}.`, {
      confirm: `Publish ${ready.map((l) => `“${l.title}”`).join(', ')}? It goes live in the marketplace.`,
      actions: [...ready.map((l) => ({ label: `Publish “${l.title}”`, run: () => store.setStatus(l.id, 'published') })), { label: 'Open Studio', nav: true, run: ({ navigate }) => navigate('/studio') }],
    })
  }

  // Unpublish
  if (/(unpublish|take down|hide|pause)/.test(t)) {
    if (!creator) return creatorOnly('Unpublishing')
    const hit = matchListing(text, mine.filter((l) => l.status === 'published'))
    if (hit?.ambiguous) return say(`Which one? ${hit.ambiguous.map((l) => `“${l.title}”`).join(', ')}.`)
    if (!hit?.listing) return say('I could not find a live listing with that name.')
    const l = hit.listing
    return say(`I can move “${l.title}” back to drafts.`, { confirm: `Unpublish “${l.title}”? Buyers who already own it keep access.`, actions: [{ label: `Unpublish “${l.title}”`, run: () => store.setStatus(l.id, 'draft') }] })
  }

  // Change price
  const priceMatch = t.match(/\$\s?(\d+(?:\.\d{1,2})?)|\b(?:to|at|for)\s+(\d+(?:\.\d{1,2})?)\b/)
  if (/price|cost|charge/.test(t) && priceMatch && /(set|change|make|update|charge|lower|raise|reduce|increase)/.test(t)) {
    if (!creator) return creatorOnly('Changing prices')
    const n = Number(priceMatch[1] ?? priceMatch[2])
    const err = validatePrice(String(n), false)
    if (err) return say(`${err} Prices must be between ${money(PRICE_LIMITS.min)} and ${money(PRICE_LIMITS.max)}.`)
    const stripped = text.replace(priceMatch[0], ' ')
    const hit = matchListing(stripped, mine)
    if (hit?.ambiguous) return say(`Which one? ${hit.ambiguous.map((l) => `“${l.title}”`).join(', ')}.`)
    if (!hit?.listing) return say('I could not tell which listing you mean. Try including part of its title.')
    const l = hit.listing
    return say(`“${l.title}” is ${money(l.price)} today.`, { confirm: `Change the price of “${l.title}” from ${money(l.price)} to ${money(n)}?`, actions: [{ label: `Set price to ${money(n)}`, run: () => store.saveListing({ ...l, price: n, free: false }) }] })
  }

  // Create a listing
  if (/^(please\s+)?(create|draft|write|start|new|make|add)\b/.test(t) && !/(account|profile)/.test(t)) {
    if (!creator) return creatorOnly('Creating content')
    const idea = text.replace(/^(please\s+)?(create|draft|write|start|new|make|add)\s+(me\s+)?(a|an|the)?\s*(new\s+)?(listing|guide|playbook|course|template|talk|video|audio|post|content|piece)?\s*(about|on|for|called|titled)?\s*/i, '').trim() || text
    const type = Object.keys(TYPES).find((k) => new RegExp(`\\b${k}\\b`).test(t)) ?? 'text'
    const out = {}
    const id = `l_${Date.now().toString(36)}`
    return say('I will draft it, price it from market data and open it for you to review. Nothing is published.', {
      actions: [
        { label: 'Draft title, category and preview', run: async () => { Object.assign(out, await draftListing({ idea, type })) } },
        { label: 'Suggest a price from market data', run: () => { out.price = suggestPrice({ draft: { id, category: out.category ?? 'Business', type, body: '', files: [] }, listings, sellerRating: store.ratingForSeller(user.id) }).price } },
        { label: 'Save as a draft', run: () => store.saveListing({ id, sellerId: user.id, title: out.title, category: out.category ?? 'Business', teaser: out.teaser, type, body: '', url: '', files: [], price: out.price ?? 9, free: false, status: 'draft', sales: 0, publishAt: null, createdAt: Date.now() }) },
        { label: 'Open in the editor', nav: true, run: ({ navigate }) => navigate(`/studio/${id}`) },
      ],
      close: true,
    })
  }

  // Buy: take them to the listing, never pay on their behalf
  if (/\b(buy|purchase|unlock|get)\b/.test(t) && !/(payout|how)/.test(t)) {
    const hit = matchListing(text, live)
    if (hit?.listing) return say(`Opening “${hit.listing.title}”. You complete the payment yourself, I never pay on your behalf.`, { actions: [{ label: `Open “${hit.listing.title}”`, nav: true, run: ({ navigate }) => navigate(`/l/${hit.listing.id}`) }], close: true })
  }

  // Pages
  const nav = /\b(go|open|take|show|navigate|bring|head|visit|see|view)\b/.test(t) || t.split(/\s+/).length <= 3 || /\bsign ?up\b|\blog ?in\b/.test(t)
  if (/\bsign ?up\b/.test(t)) return say('Taking you to sign up.', { actions: [{ label: 'Open sign up', nav: true, run: ({ navigate }) => navigate('/signup') }], close: true })
  if (/\blog ?in\b/.test(t)) return say('Taking you to log in.', { actions: [{ label: 'Open log in', nav: true, run: ({ navigate }) => navigate('/login') }], close: true })
  const page = nav && PAGES.find((p) => p.re.test(t))
  if (page && !/(find|search|looking|under|cheap|about)/.test(t)) {
    if (page.creator && !creator) return creatorOnly(page.label)
    return say(`Opening ${page.label}.`, { actions: [{ label: `Open ${page.label}`, nav: true, run: ({ navigate }) => navigate(page.to) }], close: true })
  }

  // Open a specific listing
  if (/\b(open|show|view|read)\b/.test(t)) {
    const hit = matchListing(text, live)
    if (hit?.listing) return say(`Opening “${hit.listing.title}”.`, { actions: [{ label: 'Open listing', nav: true, run: ({ navigate }) => navigate(`/l/${hit.listing.id}`) }], close: true })
  }

  // Questions: retrieve from listings, creators and reviews, then answer with citations
  const question = /\?\s*$|^(how|what|why|which|who|when|is|are|does|do|should|can|tips|tell me|explain|recommend|best)\b/.test(t)
  if (question) {
    const index = buildIndex({ listings, reviews: store.reviews ?? [], seller: store.seller, canAccess: store.canAccess })
    const hits = retrieve(index, text)
    const found = answer(text, hits)
    if (found) {
      const top = found.sources[0]
      return say(found.text, {
        sources: found.sources,
        actions: [
          { label: `Search ${index.n} passages across listings, previews and reviews`, run: () => {} },
          { label: `Rank by relevance and quote ${found.sources.length} source${found.sources.length > 1 ? 's' : ''}`, run: () => {} },
          { label: `Open “${top.title}”`, nav: true, run: ({ navigate }) => navigate(`/l/${top.listingId}`) },
        ],
        close: true,
      })
    }
  }

  // Search (also the fallback)
  const parsed = parseQuery(text)
  const q = tokens(text.replace(/\b(find|search|looking for|show me|recommend|browse)\b/gi, ' ')).slice(0, 4).join(' ')
  const url = parsed ? parsed.url : `/marketplace${q ? `?q=${encodeURIComponent(q)}` : ''}`
  const chips = parsed?.chips ?? (q ? [`“${q}”`] : [])
  return say(chips.length ? `Searching the marketplace for ${chips.join(', ')}.` : 'Opening the marketplace.', { chips, actions: [{ label: 'Search the marketplace', nav: true, run: ({ navigate }) => navigate(url) }], close: true })
}
