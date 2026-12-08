import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useStore } from '../lib/store'
import Icon from './Icons'
import { initials } from './Preview'

/** Account menu: profile, Studio, Library, Settings and log out. `inline` renders it as a flat list for the mobile menu. */
export default function ProfileMenu({ onSignOut, inline = false }) {
  const { user } = useStore()
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const creator = user.role === 'creator'

  const items = [
    ...(creator ? [
      { to: `/creator/${user.id}`, icon: 'user', label: 'Public profile' },
      { to: '/studio', icon: 'chart', label: 'Studio' },
      { to: '/studio/payouts', icon: 'wallet', label: 'Payouts' },
    ] : []),
    { to: '/library', icon: 'book', label: 'Library' },
    { to: '/settings', icon: 'settings', label: 'Settings' },
  ]

  useEffect(() => { setOpen(false) }, [pathname])
  useEffect(() => {
    if (!open || inline) return undefined
    const away = (e) => { if (!ref.current?.contains(e.target)) setOpen(false) }
    const key = (e) => {
      if (e.key === 'Escape') { setOpen(false); ref.current?.querySelector('.pm-trigger')?.focus() }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault()
        const els = [...ref.current.querySelectorAll('[role=menuitem]')]
        const i = els.indexOf(document.activeElement)
        els[(i + (e.key === 'ArrowDown' ? 1 : els.length - 1)) % els.length]?.focus()
      }
    }
    document.addEventListener('mousedown', away)
    document.addEventListener('keydown', key)
    ref.current?.querySelector('[role=menuitem]')?.focus()
    return () => { document.removeEventListener('mousedown', away); document.removeEventListener('keydown', key) }
  }, [open, inline])

  const who = (
    <div className="pm-who">
      <span className="avatar" aria-hidden="true">{initials(user.name)}</span>
      <span><strong>{user.name}</strong><span>{creator ? 'Creator' : 'Buyer'} account</span></span>
    </div>
  )
  const list = (
    <>
      {items.map((it) => (
        <Link key={it.to} to={it.to} role={inline ? undefined : 'menuitem'} className="pm-item" data-active={pathname === it.to || (it.to === '/studio' && pathname.startsWith('/studio') && pathname !== '/studio/payouts')}>
          <Icon name={it.icon} size={17} />{it.label}
        </Link>
      ))}
      <hr className="pm-sep" />
      <button type="button" role={inline ? undefined : 'menuitem'} className="pm-item danger" onClick={onSignOut}><Icon name="logout" size={17} />Log out</button>
    </>
  )

  if (inline) return <div className="pm-inline-list">{who}{list}</div>

  return (
    <div className="pm" ref={ref}>
      <button type="button" className="pm-trigger" aria-haspopup="menu" aria-expanded={open} aria-label={`Account menu for ${user.name}`} onClick={() => setOpen((o) => !o)}>
        <span className="avatar sm" aria-hidden="true">{initials(user.name)}</span>
        <span className="pm-name">{user.name.split(' ')[0]}</span>
        <Icon name="chevron" size={14} />
      </button>
      {open && (
        <div className="pm-panel" role="menu" aria-label="Account">
          {who}
          <hr className="pm-sep" />
          {list}
        </div>
      )}
    </div>
  )
}
