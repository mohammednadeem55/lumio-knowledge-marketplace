import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../lib/store'
import Icon from './Icons'

const ICON = { sale: 'dollar', review: 'star', unlock: 'unlock', publish: 'bolt', payout: 'wallet' }
const ago = (t) => {
  const m = Math.round((Date.now() - t) / 60000)
  if (m < 1) return 'just now'
  if (m < 60) return `${m}m ago`
  const h = Math.round(m / 60)
  if (h < 24) return `${h}h ago`
  return `${Math.round(h / 24)}d ago`
}

export default function Notifications() {
  const { notificationsFor, markNotificationsRead } = useStore()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const items = notificationsFor()
  const unread = items.filter((n) => !n.read).length

  useEffect(() => {
    if (!open) return undefined
    const away = (e) => { if (!ref.current?.contains(e.target)) setOpen(false) }
    const esc = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', away)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', away); document.removeEventListener('keydown', esc) }
  }, [open])

  return (
    <div className="notif" ref={ref}>
      <button className="icon-btn" aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'} aria-expanded={open} aria-haspopup="true" onClick={() => setOpen((o) => !o)}>
        <Icon name="bell" size={18} />
        {unread > 0 && <span className="dot" aria-hidden="true">{unread > 9 ? '9+' : unread}</span>}
      </button>
      {open && (
        <div className="notif-panel" role="region" aria-label="Notifications">
          <div className="row between notif-head">
            <strong>Notifications</strong>
            <button className="link small" onClick={markNotificationsRead} disabled={!unread}>Mark all read</button>
          </div>
          {items.length === 0 ? (
            <p className="notif-empty muted small">You are all caught up.</p>
          ) : (
            <ul>
              {items.slice(0, 8).map((n) => (
                <li key={n.id}>
                  <button className="notif-item" data-unread={!n.read} onClick={() => { setOpen(false); navigate(n.to) }}>
                    <span className="notif-ico"><Icon name={ICON[n.type] ?? 'bell'} size={15} /></span>
                    <span className="grow"><span className="notif-text">{n.text}</span><span className="small muted">{ago(n.at)}</span></span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
