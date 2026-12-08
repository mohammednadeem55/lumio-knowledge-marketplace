import { createContext, useContext, useEffect, useMemo, useReducer, useRef } from 'react'
import { PLATFORM_FEE, CREATORS, DEMO_USERS, SEED, SEED_COUPONS, SEED_ORDERS, SEED_REVIEWS } from '../data/seed'
import { BRAND } from '../brand'

/*
 * Client-side stand-in for a backend. State is persisted to localStorage so
 * accounts, purchases and drafts survive a refresh. The rules enforced here
 * (authentication, access control, no self-purchase, idempotent checkout) and
 * password hashing must live on the server in production.
 */

const KEY = 'zzazz:v5'

const fresh = () => ({
  listings: SEED,
  orders: SEED_ORDERS,
  reports: [],
  users: DEMO_USERS,
  sessionId: null,
  reviews: SEED_REVIEWS,
  wishlist: [],
  coupons: SEED_COUPONS,
  notifications: [
    { id: 'n_seed1', userId: 'u_avery', type: 'sale', text: 'New sale: "Setting Your Freelance Rate"', to: '/studio', at: Date.now() - 3_600_000, read: false },
    { id: 'n_seed2', userId: 'u_avery', type: 'review', text: 'A buyer rated "Setting Your Freelance Rate" 5 stars', to: '/l/l_rate-guide', at: Date.now() - 86_400_000, read: false },
    { id: 'n_seed3', userId: 'u_buyer', type: 'unlock', text: `Welcome to ${BRAND.name}. Browse the marketplace to unlock your first piece.`, to: '/marketplace', at: Date.now() - 7_200_000, read: false },
  ],
  bundles: [],
  payouts: [],
  flags: {},
})

const round2 = (n) => Math.round(n * 100) / 100

const initial = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY))
    if (saved?.listings && saved?.users && saved?.reviews && saved?.coupons && saved?.notifications) return saved
  } catch {
    /* fall through to seed */
  }
  return fresh()
}

const hash32 = (str) => {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619)
  return h >>> 0
}
const visitorId = () => {
  try {
    let v = sessionStorage.getItem('zzazz:vid')
    if (!v) { v = Math.random().toString(36).slice(2); sessionStorage.setItem('zzazz:vid', v) }
    return v
  } catch { return 'anon' }
}
/** Which price a visitor sees for a listing running a price test. */
const variantOf = (l) => (l.exp?.active && hash32(visitorId() + l.id) % 2 === 1 ? 'B' : 'A')
const priceOf = (l) => (variantOf(l) === 'B' ? l.exp.price : l.price)
const note = (userId, type, text, to) => ({ id: `n_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`, userId, type, text, to, at: Date.now(), read: false })

const sha = async (email, password) => {
  const data = new TextEncoder().encode(`zzazz:${email}:${password}`)
  const digest = await crypto.subtle.digest('SHA-256', data)
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

function reducer(state, action) {
  switch (action.type) {
    case 'signup':
      return { ...state, users: [...state.users, action.user], sessionId: action.user.id }
    case 'login':
      return { ...state, sessionId: action.id }
    case 'logout':
      return { ...state, sessionId: null }
    case 'upsert': {
      const exists = state.listings.some((l) => l.id === action.listing.id)
      const track = ['title', 'teaser', 'body', 'price']
      const merge = (l) => {
        const next = { ...l, ...action.listing }
        const live = l.status !== 'draft'
        const changed = track.some((k) => k in action.listing && action.listing[k] !== l[k])
        const last = l.versions?.[0]
        if (live && changed && (!last || Date.now() - last.at > 60_000)) {
          next.versions = [{ at: Date.now(), title: l.title, teaser: l.teaser, body: l.body, price: l.price }, ...(l.versions ?? [])].slice(0, 10)
        }
        return next
      }
      return {
        ...state,
        listings: exists ? state.listings.map((l) => (l.id === action.listing.id ? merge(l) : l)) : [...state.listings, action.listing],
      }
    }
    case 'status':
      return {
        ...state,
        listings: state.listings.map((l) => (l.id === action.id ? { ...l, status: action.status } : l)),
      }
    case 'orders': {
      const bump = (l) => {
        const mine = action.orders.filter((o) => o.listingId === l.id)
        if (!mine.length) return l
        let next = { ...l, sales: l.sales + mine.length }
        if (l.exp?.active) {
          const e = { ...l.exp }
          for (const o of mine) o.variant === 'B' ? (e.bSales += 1) : (e.aSales += 1)
          next = { ...next, exp: e }
        }
        return next
      }
      return {
        ...state,
        orders: [...action.orders, ...state.orders],
        listings: state.listings.map(bump),
        notifications: [...(action.notes ?? []), ...state.notifications],
      }
    }
    case 'notify':
      return { ...state, notifications: [...action.notes, ...state.notifications] }
    case 'notifRead':
      return { ...state, notifications: state.notifications.map((n) => (n.userId === action.userId ? { ...n, read: true } : n)) }
    case 'bundleAdd':
      return { ...state, bundles: [...state.bundles, action.bundle] }
    case 'bundleToggle':
      return { ...state, bundles: state.bundles.map((b) => (b.id === action.id ? { ...b, active: !b.active } : b)) }
    case 'bundleDelete':
      return { ...state, bundles: state.bundles.filter((b) => b.id !== action.id) }
    case 'payout':
      return { ...state, payouts: [action.payout, ...state.payouts], notifications: [action.note, ...state.notifications] }
    case 'profile':
      return { ...state, users: state.users.map((u) => (u.id === action.id ? { ...u, ...action.patch } : u)) }
    case 'flag':
      return { ...state, flags: { ...state.flags, [action.key]: action.value } }
    case 'deleteUser': {
      const mine = new Set(state.listings.filter((l) => l.sellerId === action.id).map((l) => l.id))
      return {
        ...state,
        users: state.users.filter((u) => u.id !== action.id),
        listings: state.listings.filter((l) => l.sellerId !== action.id),
        coupons: state.coupons.filter((c) => !mine.has(c.listingId)),
        bundles: state.bundles.filter((b) => b.sellerId !== action.id),
        wishlist: state.wishlist.filter((w) => w.userId !== action.id),
        notifications: state.notifications.filter((n) => n.userId !== action.id),
        sessionId: null,
      }
    }
    case 'publishDue': {
      const now = Date.now()
      const due = state.listings.filter((l) => l.status === 'scheduled' && l.publishAt && l.publishAt <= now)
      if (!due.length) return state
      const ids = new Set(due.map((l) => l.id))
      return {
        ...state,
        listings: state.listings.map((l) => (ids.has(l.id) ? { ...l, status: 'published', publishAt: null } : l)),
        notifications: [...due.map((l) => note(l.sellerId, 'publish', `"${l.title}" is now live`, `/l/${l.id}`)), ...state.notifications],
      }
    }
    case 'review':
      return {
        ...state,
        reviews: [action.review, ...state.reviews.filter((r) => !(r.listingId === action.review.listingId && r.authorId === action.review.authorId))],
        notifications: action.note ? [action.note, ...state.notifications] : state.notifications,
      }
    case 'reviewDelete':
      return { ...state, reviews: state.reviews.filter((r) => r.id !== action.id) }
    case 'view':
      return {
        ...state,
        listings: state.listings.map((l) => {
          if (l.id !== action.id) return l
          const next = { ...l, views: (l.views ?? 0) + 1 }
          if (l.exp?.active) next.exp = { ...l.exp, [action.variant === 'B' ? 'bViews' : 'aViews']: l.exp[action.variant === 'B' ? 'bViews' : 'aViews'] + 1 }
          return next
        }),
      }
    case 'wish': {
      const has = state.wishlist.some((w) => w.userId === action.userId && w.listingId === action.listingId)
      return {
        ...state,
        wishlist: has
          ? state.wishlist.filter((w) => !(w.userId === action.userId && w.listingId === action.listingId))
          : [...state.wishlist, { userId: action.userId, listingId: action.listingId }],
      }
    }
    case 'couponAdd':
      return { ...state, coupons: [...state.coupons, action.coupon] }
    case 'couponToggle':
      return { ...state, coupons: state.coupons.map((c) => (c.id === action.id ? { ...c, active: !c.active } : c)) }
    case 'report':
      return { ...state, reports: [...state.reports, action.report] }
    case 'reset':
      return fresh()
    default:
      return state
  }
}

const StoreContext = createContext(null)

export function StoreProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, initial)
  const ref = useRef(state)
  const inflight = useRef(new Map())

  useEffect(() => {
    ref.current = state
    try {
      localStorage.setItem(KEY, JSON.stringify(state))
    } catch {
      /* storage full: keep working in memory */
    }
  }, [state])

  useEffect(() => {
    const tick = () => dispatch({ type: 'publishDue' })
    tick()
    const id = setInterval(tick, 15_000)
    return () => clearInterval(id)
  }, [])

  const account = state.users.find((u) => u.id === state.sessionId)
  const user = account ? { id: account.id, name: account.name, email: account.email, role: account.role, bio: account.bio ?? CREATORS[account.id]?.bio ?? '' } : null

  const api = useMemo(() => {
    const byId = (id) => state.listings.find((l) => l.id === id)
    const orderFor = (listingId, userId = user?.id) =>
      userId ? state.orders.find((o) => o.listingId === listingId && o.userId === userId) : undefined

    return {
      ...state,
      user,
      role: user?.role ?? null,
      byId,
      orderFor,
      seller: (l) => {
        const known = CREATORS[l.sellerId]
        const u = state.users.find((x) => x.id === l.sellerId)
        if (known) return { ...known, name: u?.name ?? known.name, bio: u?.bio ?? known.bio }
        return { id: l.sellerId, name: u?.name ?? 'Unknown creator', bio: u?.bio || `Creator on ${BRAND.name}.` }
      },
      isOwner: (l) => !!user && l.sellerId === user.id,
      canAccess: (l) => !!l && !!user && (l.sellerId === user.id || !!orderFor(l.id)),
      sellerStats: (sellerId) => {
        const items = state.listings.filter((l) => l.sellerId === sellerId && l.status === 'published')
        return { items: items.length, sales: items.reduce((s, l) => s + l.sales, 0) }
      },
      reviewsFor: (listingId) => state.reviews.filter((r) => r.listingId === listingId).sort((a, b) => b.at - a.at),
      ratingFor: (listingId) => {
        const rs = state.reviews.filter((r) => r.listingId === listingId)
        return { count: rs.length, avg: rs.length ? rs.reduce((s, r) => s + r.rating, 0) / rs.length : 0 }
      },
      ratingForSeller: (sellerId) => {
        const ids = new Set(state.listings.filter((l) => l.sellerId === sellerId).map((l) => l.id))
        const rs = state.reviews.filter((r) => ids.has(r.listingId))
        return { count: rs.length, avg: rs.length ? rs.reduce((s, r) => s + r.rating, 0) / rs.length : 0 }
      },
      addReview: ({ listingId, rating, text }) => {
        if (!user) throw new Error('Please log in to review.')
        const listing = byId(listingId)
        if (!listing || listing.sellerId === user.id) throw new Error('You cannot review your own content.')
        if (!orderFor(listingId)) throw new Error('Only people who bought this can review it.')
        if (!(rating >= 1 && rating <= 5)) throw new Error('Choose a rating from 1 to 5.')
        dispatch({
          type: 'review',
          review: { id: `r_${Date.now().toString(36)}`, listingId, author: user.name, authorId: user.id, rating, text: text.trim().slice(0, 600), verified: true, at: Date.now() },
          note: note(listing.sellerId, 'review', `${user.name} rated "${listing.title}" ${rating} out of 5`, `/l/${listingId}`),
        })
      },
      deleteReview: (id) => dispatch({ type: 'reviewDelete', id }),
      recordView: (id) => dispatch({ type: 'view', id, variant: variantOf(byId(id) ?? {}) }),
      priceFor: (l) => (l?.exp?.active ? priceOf(l) : l?.price ?? 0),
      variantFor: (l) => (l?.exp?.active ? variantOf(l) : 'A'),
      isSaved: (listingId) => !!user && state.wishlist.some((w) => w.userId === user.id && w.listingId === listingId),
      toggleSave: (listingId) => user && dispatch({ type: 'wish', userId: user.id, listingId }),
      couponsFor: (listingId) => state.coupons.filter((c) => c.listingId === listingId),
      addCoupon: ({ listingId, code, percent }) => {
        const c = code.trim().toUpperCase()
        if (!/^[A-Z0-9]{3,16}$/.test(c)) throw new Error('Use 3 to 16 letters or numbers.')
        if (state.coupons.some((x) => x.listingId === listingId && x.code === c)) throw new Error('That code already exists for this listing.')
        dispatch({ type: 'couponAdd', coupon: { id: `c_${Date.now().toString(36)}`, listingId, code: c, percent, active: true } })
      },
      toggleCoupon: (id) => dispatch({ type: 'couponToggle', id }),
      /** Price after an optional discount code. Mirrors the rule applied at purchase. */
      quote: (listingId, code) => {
        const listing = byId(listingId)
        if (!listing) return { price: 0, coupon: null, error: '' }
        const c = (code ?? '').trim().toUpperCase()
        const base = priceOf(listing)
        if (!c) return { price: base, coupon: null, error: '' }
        const coupon = state.coupons.find((x) => x.listingId === listingId && x.code === c && x.active)
        if (!coupon) return { price: base, coupon: null, error: 'That code is not valid for this listing.' }
        return { price: round2(base * (1 - coupon.percent / 100)), coupon, error: '' }
      },
      /** Earnings after platform fee: baseline sales at list price plus recorded orders at the price paid. */
      earnings: (listing) => {
        const os = state.orders.filter((o) => o.listingId === listing.id)
        const base = Math.max(0, listing.sales - os.length) * listing.price
        return round2((base + os.reduce((s, o) => s + o.price, 0)) * (1 - PLATFORM_FEE))
      },
      revenueSeries: (sellerId, days = 14) => {
        const mine = new Set(state.listings.filter((l) => l.sellerId === sellerId).map((l) => l.id))
        const start = new Date(); start.setHours(0, 0, 0, 0); start.setDate(start.getDate() - (days - 1))
        const out = Array.from({ length: days }, (_, i) => {
          const d = new Date(start); d.setDate(start.getDate() + i)
          return { date: d, value: 0, sales: 0 }
        })
        for (const o of state.orders) {
          if (!mine.has(o.listingId)) continue
          const idx = Math.floor((o.at - start.getTime()) / 86_400_000)
          if (idx >= 0 && idx < days) { out[idx].value += o.price * (1 - PLATFORM_FEE); out[idx].sales += 1 }
        }
        return out.map((p) => ({ ...p, value: round2(p.value) }))
      },
      saveListing: (listing) => dispatch({ type: 'upsert', listing }),
      setStatus: (id, status) => dispatch({ type: 'status', id, status }),
      report: (listingId, reason) =>
        dispatch({ type: 'report', report: { listingId, reason, userId: user?.id ?? null, at: Date.now() } }),
      reset: () => dispatch({ type: 'reset' }),

      async signup({ name, email, password, role }) {
        const e = email.trim().toLowerCase()
        if (!name.trim()) throw new Error('Enter your name.')
        if (!/^\S+@\S+\.\S+$/.test(e)) throw new Error('Enter a valid email address.')
        if (password.length < 8) throw new Error('Use at least 8 characters for your password.')
        if (!['buyer', 'creator'].includes(role)) throw new Error('Choose an account type.')
        const hash = await sha(e, password)
        if (ref.current.users.some((u) => u.email === e)) throw new Error('An account with this email already exists. Log in instead.')
        const created = { id: `u_${Math.random().toString(36).slice(2, 10)}`, name: name.trim(), email: e, role, hash }
        dispatch({ type: 'signup', user: created })
        return { id: created.id, role }
      },

      async login({ email, password }) {
        const e = email.trim().toLowerCase()
        const hash = await sha(e, password)
        const found = ref.current.users.find((u) => u.email === e && u.hash === hash)
        if (!found) throw new Error('Incorrect email or password.')
        dispatch({ type: 'login', id: found.id })
        return { id: found.id, role: found.role }
      },

      logout: () => dispatch({ type: 'logout' }),

      // ---- notifications
      notificationsFor: () => (user ? state.notifications.filter((n) => n.userId === user.id).sort((a, b) => b.at - a.at) : []),
      markNotificationsRead: () => user && dispatch({ type: 'notifRead', userId: user.id }),

      // ---- trust
      isVerified: (sellerId) => {
        const items = state.listings.filter((l) => l.sellerId === sellerId && l.status === 'published')
        const sales = items.reduce((s, l) => s + l.sales, 0)
        const ids = new Set(state.listings.filter((l) => l.sellerId === sellerId).map((l) => l.id))
        const rs = state.reviews.filter((r) => ids.has(r.listingId))
        const avg = rs.length ? rs.reduce((s, r) => s + r.rating, 0) / rs.length : 0
        return items.length >= 2 && sales >= 50 && rs.length >= 3 && avg >= 4.5
      },

      // ---- flags (per user UI state such as onboarding)
      getFlag: (key) => !!(user && state.flags[`${user.id}:${key}`]),
      setFlag: (key, value = true) => user && dispatch({ type: 'flag', key: `${user.id}:${key}`, value }),

      // ---- price experiments
      startExperiment: (listingId, price) => {
        const l = byId(listingId)
        if (!l || !user || l.sellerId !== user.id) throw new Error('You can only test your own listings.')
        if (!(price >= 1 && price <= 500) || price === l.price) throw new Error('Pick a different price between $1 and $500.')
        dispatch({ type: 'upsert', listing: { id: listingId, exp: { price: Math.round(price), active: true, startedAt: Date.now(), aViews: 0, bViews: 0, aSales: 0, bSales: 0 } } })
      },
      endExperiment: (listingId, winner) => {
        const l = byId(listingId)
        if (!l || !user || l.sellerId !== user.id || !l.exp) return
        const patch = { id: listingId, exp: null }
        if (winner === 'B') patch.price = l.exp.price
        dispatch({ type: 'upsert', listing: patch })
      },

      // ---- version history
      restoreVersion: (listingId, at) => {
        const l = byId(listingId)
        const v = l?.versions?.find((x) => x.at === at)
        if (!l || !v || !user || l.sellerId !== user.id) return
        dispatch({ type: 'upsert', listing: { id: listingId, title: v.title, teaser: v.teaser, body: v.body, price: v.price } })
      },

      // ---- bundles
      bundlesFor: (sellerId) => state.bundles.filter((b) => b.sellerId === sellerId),
      bundlesWith: (listingId) => state.bundles.filter((b) => b.active && b.listingIds.includes(listingId)),
      addBundle: ({ title, listingIds, percent }) => {
        if (!user || user.role !== 'creator') throw new Error('Only creators can make bundles.')
        if (!title.trim()) throw new Error('Give the bundle a name.')
        const own = listingIds.map(byId).filter((l) => l && l.sellerId === user.id && l.status === 'published')
        if (own.length < 2 || own.length !== listingIds.length) throw new Error('Choose at least two of your published listings.')
        if (![10, 15, 20, 25].includes(percent)) throw new Error('Choose a discount.')
        dispatch({ type: 'bundleAdd', bundle: { id: `b_${Date.now().toString(36)}`, sellerId: user.id, title: title.trim().slice(0, 60), listingIds, percent, active: true } })
      },
      toggleBundle: (id) => dispatch({ type: 'bundleToggle', id }),
      deleteBundle: (id) => dispatch({ type: 'bundleDelete', id }),
      bundleQuote: (bundle) => {
        const items = bundle.listingIds.map(byId).filter((l) => l && l.status === 'published')
        const owing = items.filter((l) => !orderFor(l.id))
        const subtotal = round2(owing.reduce((s, l) => s + priceOf(l), 0))
        return { items, owing, subtotal, total: round2(subtotal * (1 - bundle.percent / 100)), saving: round2(subtotal * (bundle.percent / 100)) }
      },
      purchaseBundle(bundleId, { card }) {
        if (!user) return Promise.reject(new Error('Please log in to purchase.'))
        const key = `${user.id}:b:${bundleId}`
        if (inflight.current.has(key)) return inflight.current.get(key)
        const run = new Promise((resolve, reject) => {
          setTimeout(() => {
            const s = ref.current
            const bundle = s.bundles.find((b) => b.id === bundleId && b.active)
            if (!bundle) return reject(new Error('This bundle is no longer available.'))
            if (bundle.sellerId === user.id) return reject(new Error('You cannot buy your own content.'))
            if (card === 'declined') return reject(new Error('Your card was declined. You have not been charged.'))
            const items = bundle.listingIds.map((id) => s.listings.find((l) => l.id === id)).filter((l) => l && l.status === 'published')
            const owing = items.filter((l) => !s.orders.some((o) => o.listingId === l.id && o.userId === user.id))
            if (!owing.length) return resolve({ orders: [], duplicate: true })
            const orders = owing.map((l) => {
              const variant = variantOf(l)
              const base = variant === 'B' ? l.exp.price : l.price
              return { id: `ZZ-${Math.random().toString(36).slice(2, 8).toUpperCase()}`, userId: user.id, listingId: l.id, title: l.title, price: round2(base * (1 - bundle.percent / 100)), listPrice: base, code: `BUNDLE ${bundle.percent}%`, variant, bundleId, at: Date.now() }
            })
            dispatch({
              type: 'orders',
              orders,
              notes: [
                ...orders.map((o) => note(bundle.sellerId, 'sale', `New sale: "${o.title}" for $${o.price} (bundle)`, '/studio')),
                note(user.id, 'unlock', `${orders.length} items from "${bundle.title}" are in your library`, '/library'),
              ],
            })
            resolve({ orders, duplicate: false })
          }, 1100)
        }).finally(() => inflight.current.delete(key))
        inflight.current.set(key, run)
        return run
      },

      // ---- payouts and sales export
      salesFor: (sellerId) => {
        const mine = new Map(state.listings.filter((l) => l.sellerId === sellerId).map((l) => [l.id, l]))
        return state.orders
          .filter((o) => mine.has(o.listingId))
          .map((o) => ({ id: o.id, at: o.at, title: o.title, price: o.price, fee: round2(o.price * PLATFORM_FEE), net: round2(o.price * (1 - PLATFORM_FEE)), code: o.code ?? '' }))
      },
      payoutsFor: (sellerId) => state.payouts.filter((p) => p.sellerId === sellerId),
      payoutSummary: (sellerId) => {
        const mine = state.listings.filter((l) => l.sellerId === sellerId)
        const lifetime = round2(
          mine.reduce((sum, l) => {
            const os = state.orders.filter((o) => o.listingId === l.id)
            return sum + (Math.max(0, l.sales - os.length) * l.price + os.reduce((s, o) => s + o.price, 0)) * (1 - PLATFORM_FEE)
          }, 0),
        )
        const ids = new Set(mine.map((l) => l.id))
        const weekAgo = Date.now() - 7 * 86_400_000
        const pending = round2(state.orders.filter((o) => ids.has(o.listingId) && o.at > weekAgo).reduce((s, o) => s + o.price * (1 - PLATFORM_FEE), 0))
        const paid = round2(state.payouts.filter((p) => p.sellerId === sellerId).reduce((s, p) => s + p.amount, 0))
        return { lifetime, pending, paid, available: Math.max(0, round2(lifetime - pending - paid)) }
      },
      requestPayout: () => {
        if (!user || user.role !== 'creator') throw new Error('Only creators can request payouts.')
        const ids = new Set(state.listings.filter((l) => l.sellerId === user.id).map((l) => l.id))
        const weekAgo = Date.now() - 7 * 86_400_000
        const pending = round2(state.orders.filter((o) => ids.has(o.listingId) && o.at > weekAgo).reduce((s, o) => s + o.price * (1 - PLATFORM_FEE), 0))
        const lifetime = state.listings.filter((l) => l.sellerId === user.id).reduce((sum, l) => {
          const os = state.orders.filter((o) => o.listingId === l.id)
          return sum + (Math.max(0, l.sales - os.length) * l.price + os.reduce((s, o) => s + o.price, 0)) * (1 - PLATFORM_FEE)
        }, 0)
        const paid = state.payouts.filter((p) => p.sellerId === user.id).reduce((s, p) => s + p.amount, 0)
        const available = round2(lifetime - pending - paid)
        if (available < 20) throw new Error('You need at least $20 available to request a payout.')
        dispatch({ type: 'payout', payout: { id: `po_${Date.now().toString(36)}`, sellerId: user.id, amount: available, at: Date.now(), status: 'Sent' }, note: note(user.id, 'payout', `Payout of $${available.toFixed(2)} is on its way`, '/studio/payouts') })
        return available
      },

      // ---- account settings
      orderById: (id) => state.orders.find((o) => o.id === id && (o.userId === user?.id || byId(o.listingId)?.sellerId === user?.id)),
      updateProfile: ({ name, bio }) => {
        if (!user) throw new Error('Please log in.')
        if (!name.trim()) throw new Error('Enter your name.')
        dispatch({ type: 'profile', id: user.id, patch: { name: name.trim().slice(0, 60), bio: bio.trim().slice(0, 280) } })
      },
      async changePassword({ current, next }) {
        if (!account) throw new Error('Please log in.')
        if ((await sha(account.email, current)) !== account.hash) throw new Error('Your current password is incorrect.')
        if (next.length < 8) throw new Error('Use at least 8 characters for the new password.')
        dispatch({ type: 'profile', id: account.id, patch: { hash: await sha(account.email, next) } })
      },
      async deleteAccount({ password }) {
        if (!account) throw new Error('Please log in.')
        if ((await sha(account.email, password)) !== account.hash) throw new Error('Password is incorrect.')
        dispatch({ type: 'deleteUser', id: account.id })
      },

      /**
       * Idempotent: repeated calls for the same user + listing share one
       * in-flight request, and a completed purchase is returned, never recharged.
       */
      purchase(listingId, { card, code }) {
        if (!user) return Promise.reject(new Error('Please log in to purchase.'))
        const key = `${user.id}:${listingId}`
        if (inflight.current.has(key)) return inflight.current.get(key)

        const run = new Promise((resolve, reject) => {
          setTimeout(() => {
            const s = ref.current
            const listing = s.listings.find((l) => l.id === listingId)
            const existing = s.orders.find((o) => o.listingId === listingId && o.userId === user.id)
            if (existing) return resolve({ order: existing, duplicate: true })
            if (!listing || listing.status !== 'published') return reject(new Error('This listing is no longer available.'))
            if (listing.sellerId === user.id) return reject(new Error('You cannot buy your own content.'))
            if (card === 'declined') return reject(new Error('Your card was declined. You have not been charged.'))
            const c = (code ?? '').trim().toUpperCase()
            const coupon = c ? s.coupons.find((x) => x.listingId === listingId && x.code === c && x.active) : null
            if (c && !coupon) return reject(new Error('That discount code is no longer valid.'))
            const variant = variantOf(listing)
            const base = variant === 'B' ? listing.exp.price : listing.price
            const order = {
              id: `ZZ-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
              userId: user.id,
              listingId,
              title: listing.title,
              price: coupon ? round2(base * (1 - coupon.percent / 100)) : base,
              listPrice: base,
              code: coupon?.code,
              variant,
              at: Date.now(),
            }
            dispatch({
              type: 'orders',
              orders: [order],
              notes: [
                note(listing.sellerId, 'sale', `New sale: "${listing.title}" for $${order.price}`, '/studio'),
                note(user.id, 'unlock', `"${listing.title}" is unlocked in your library`, `/read/${listingId}`),
              ],
            })
            resolve({ order, duplicate: false })
          }, 1100)
        }).finally(() => inflight.current.delete(key))

        inflight.current.set(key, run)
        return run
      },
    }
  }, [state, user])

  return <StoreContext.Provider value={api}>{children}</StoreContext.Provider>
}

export const useStore = () => useContext(StoreContext)
