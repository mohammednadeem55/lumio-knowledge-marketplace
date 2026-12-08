import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { CATEGORIES } from '../data/seed'
import { parseQuery } from '../lib/ai'
import { SUGGESTIONS } from '../lib/assistant'
import { useStore } from '../lib/store'
import Icon from './Icons'
import { BRAND } from '../brand'

export const openPalette = () => window.dispatchEvent(new Event('zzazz:palette'))

export default function CommandPalette() {
  const { user, listings, seller, priceFor } = useStore()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [i, setI] = useState(0)
  const inputRef = useRef(null)
  const lastFocus = useRef(null)

  useEffect(() => {
    const toggle = () => { lastFocus.current = document.activeElement; setQ(''); setI(0); setOpen(true) }
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); toggle() }
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('zzazz:palette', toggle)
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('zzazz:palette', toggle) }
  }, [])

  useEffect(() => {
    if (open) { inputRef.current?.focus(); document.body.style.overflow = 'hidden' }
    return () => { document.body.style.overflow = '' }
  }, [open])

  const close = () => { setOpen(false); lastFocus.current?.focus?.() }

  const groups = useMemo(() => {
    const term = q.trim().toLowerCase()
    const live = listings.filter((l) => l.status === 'published')
    const pages = [
      { label: 'Home', to: '/', icon: 'book' },
      { label: 'Marketplace', to: '/marketplace', icon: 'search' },
      { label: 'Creators', to: '/creators', icon: 'users' },
      ...(user ? [{ label: 'Library', to: '/library', icon: 'book' }, { label: 'Settings', to: '/settings', icon: 'settings' }] : [{ label: 'Log in', to: '/login', icon: 'user' }, { label: 'Sign up', to: '/signup', icon: 'plus' }]),
      ...(user?.role === 'creator' ? [{ label: 'Studio', to: '/studio', icon: 'chart' }, { label: 'New content', to: '/studio/new', icon: 'plus' }, { label: 'Payouts', to: '/studio/payouts', icon: 'wallet' }] : []),
    ]
    const match = (s) => !term || s.toLowerCase().includes(term)
    const people = [...new Map(live.map((l) => [l.sellerId, seller(l)])).entries()].map(([id, p]) => ({ label: p.name, hint: 'Creator', to: `/creator/${id}`, icon: 'user' }))
    const ask = term.length > 1 && (parseQuery(q) || /^(create|draft|write|publish|unpublish|set|change|request|open|go|take|show|switch|mark|log|find|buy|how|what|make|add|new)\b/.test(term))
    const askGroup = term.length > 1 ? [{ title: `Ask ${BRAND.name}`, items: [{ label: q.trim(), hint: 'Ask', to: '#ask', icon: 'sparkle', ai: true, prompt: q.trim(), chips: parseQuery(q)?.chips }] }] : []
    const tryGroup = term ? [] : [{ title: 'Try asking', items: SUGGESTIONS[user?.role ?? 'guest'].slice(0, 3).map((p) => ({ label: p, hint: '', to: '#ask', icon: 'sparkle', ai: true, prompt: p })) }]
    const out = [
      ...(ask ? askGroup : []),
      ...tryGroup,
      { title: 'Content', items: live.filter((l) => match(`${l.title} ${l.teaser} ${l.category} ${seller(l).name}`)).slice(0, 6).map((l) => ({ label: l.title, hint: `${l.category} · $${priceFor(l)}`, to: `/l/${l.id}`, icon: 'text' })) },
      { title: 'Creators', items: people.filter((p) => match(p.label)).slice(0, 4) },
      { title: 'Categories', items: CATEGORIES.filter(match).map((c) => ({ label: c, hint: 'Category', to: `/marketplace?cat=${encodeURIComponent(c)}`, icon: 'tag' })) },
      { title: 'Go to', items: pages.filter((p) => match(p.label)) },
      ...(ask ? [] : askGroup),
    ].filter((g) => g.items.length)
    return out
  }, [q, listings, user, seller, priceFor])

  const flat = groups.flatMap((g) => g.items)
  const go = (item) => { close(); navigate(item.prompt ? `/ask?q=${encodeURIComponent(item.prompt)}&t=${Date.now()}` : item.to) }
  const onKeyDown = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); close() }
    else if (e.key === 'ArrowDown') { e.preventDefault(); setI((n) => Math.min(flat.length - 1, n + 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setI((n) => Math.max(0, n - 1)) }
    else if (e.key === 'Enter' && flat[i]) { e.preventDefault(); go(flat[i]) }
  }
  useEffect(() => { document.getElementById(`cmd-${i}`)?.scrollIntoView({ block: 'nearest' }) }, [i])

  if (!open) return null
  let n = -1
  return createPortal(
    <div className="cmd-backdrop" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div className="cmd" role="dialog" aria-modal="true" aria-label="Search and navigate" onKeyDown={onKeyDown}>
        <div className="cmd-input">
          <Icon name="search" size={18} />
          <input ref={inputRef} value={q} onChange={(e) => { setQ(e.target.value); setI(0) }} placeholder={`Search or ask ${BRAND.name}`} role="combobox" aria-expanded="true" aria-controls="cmd-list" aria-activedescendant={flat.length ? `cmd-${i}` : undefined} />
          <kbd className="kbd">esc</kbd>
        </div>
        <div className="cmd-list" id="cmd-list" role="listbox">
          {flat.length === 0 && <p className="cmd-empty">No results for “{q}”. Try a different keyword.</p>}
          {groups.map((g) => (
            <div key={g.title} role="group" aria-label={g.title}>
              <div className="cmd-group">{g.title}</div>
              {g.items.map((item) => {
                n += 1
                const idx = n
                return (
                  <button key={item.to + item.label} id={`cmd-${idx}`} role="option" aria-selected={idx === i} className="cmd-item" data-active={idx === i} onMouseMove={() => setI(idx)} onClick={() => go(item)}>
                    <span className={`cmd-ico${item.ai ? ' ai' : ''}`}><Icon name={item.icon} size={16} /></span>
                    <span className="grow cmd-label">{item.label}{item.chips && <span className="cmd-chips">{item.chips.map((c) => <span key={c} className="ai-chip">{c}</span>)}</span>}</span>
                    {item.hint && <span className="cmd-hint">{item.hint}</span>}
                    {idx === i && <Icon name="arrow-right" size={14} />}
                  </button>
                )
              })}
            </div>
          ))}
        </div>
        <div className="cmd-foot"><span><kbd className="kbd">↑</kbd> <kbd className="kbd">↓</kbd> navigate</span><span><kbd className="kbd">↵</kbd> open or run</span></div>
      </div>
    </div>,
    document.body,
  )
}
