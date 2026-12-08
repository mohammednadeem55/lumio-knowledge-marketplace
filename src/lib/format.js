import { PLATFORM_FEE, PRICE_LIMITS } from '../data/seed'

export const money = (n) =>
  n === 0
    ? 'Free'
    : new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: PRICE_LIMITS.currency,
        minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
      }).format(n)

// Always a currency amount ("$0", never "Free"); use for earnings and fees.
export const usd = (n) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: PRICE_LIMITS.currency,
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
  }).format(n)

export const date =(t) =>
  new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

export const net = (price) => Math.round(price * (1 - PLATFORM_FEE) * 100) / 100

export const paragraphs = (text) => text.split(/\n{2,}|\n/).map((p) => p.trim()).filter(Boolean)

export const validatePrice = (raw, free) => {
  if (free) return ''
  if (raw === '' || raw == null) return 'Enter a price.'
  const n = Number(raw)
  if (Number.isNaN(n)) return 'Enter a valid number.'
  if (n < PRICE_LIMITS.min) return `Minimum price is ${money(PRICE_LIMITS.min)}.`
  if (n > PRICE_LIMITS.max) return `Maximum price is ${money(PRICE_LIMITS.max)}.`
  if (Math.round(n * 100) !== n * 100) return 'Use at most two decimal places.'
  return ''
}

export const isHttpUrl = (value) => {
  try {
    const u = new URL(value)
    return u.protocol === 'http:' || u.protocol === 'https:'
  } catch {
    return false
  }
}

export const fileSize = (n) => (n < 1024 ? `${n} B` : n < 1_048_576 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1_048_576).toFixed(1)} MB`)

/** Only known providers are embedded; anything else opens as a link. */
export const videoSource = (url) => {
  if (!isHttpUrl(url)) return null
  const u = new URL(url)
  const host = u.hostname.replace(/^www\./, '')
  if (host === 'youtube.com' || host === 'm.youtube.com') {
    const id = u.searchParams.get('v')
    if (id && /^[\w-]{6,15}$/.test(id)) return { kind: 'embed', src: `https://www.youtube-nocookie.com/embed/${id}` }
  }
  if (host === 'youtu.be' && /^\/[\w-]{6,15}$/.test(u.pathname)) return { kind: 'embed', src: `https://www.youtube-nocookie.com/embed${u.pathname}` }
  if (host === 'vimeo.com' && /^\/\d+$/.test(u.pathname)) return { kind: 'embed', src: `https://player.vimeo.com/video${u.pathname}` }
  if (/\.(mp4|webm|ogg)$/i.test(u.pathname)) return { kind: 'file', src: url }
  return { kind: 'link', src: url }
}

export const audioSource = (url) => {
  if (!isHttpUrl(url)) return null
  return /\.(mp3|m4a|wav|ogg|aac)$/i.test(new URL(url).pathname) ? { kind: 'file', src: url } : { kind: 'link', src: url }
}

/** Whether the paid payload is present for a listing, by type. */
export const hasContent = (l) => {
  const url = isHttpUrl(l.url ?? '')
  const files = (l.files?.length ?? 0) > 0
  if (l.type === 'audio') return url || files
  if (l.type === 'link' || l.type === 'video') return url
  if (l.type === 'files') return files
  return (l.body ?? '').trim().length > 0
}
