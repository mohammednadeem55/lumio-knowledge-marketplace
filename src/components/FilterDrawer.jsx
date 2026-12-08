import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { TYPES } from '../data/seed'
import Icon from './Icons'

/** Side sheet with the marketplace filters. All state lives in the URL, owned by the page. */
export default function FilterDrawer({ open, onClose, values, onChange, onClear, count }) {
  const closeRef = useRef(null)
  const last = useRef(null)
  useEffect(() => {
    if (!open) return undefined
    last.current = document.activeElement
    closeRef.current?.focus()
    document.body.style.overflow = 'hidden'
    const esc = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', esc)
    return () => { document.body.style.overflow = ''; document.removeEventListener('keydown', esc); last.current?.focus?.() }
  }, [open, onClose])
  if (!open) return null

  return createPortal(
    <div className="drawer-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <aside className="drawer" role="dialog" aria-modal="true" aria-label="Filters">
        <div className="row between drawer-head">
          <h2>Filters</h2>
          <button ref={closeRef} className="icon-btn" onClick={onClose} aria-label="Close filters"><Icon name="x" size={18} /></button>
        </div>
        <div className="drawer-body stack gap-24">
          <fieldset className="fs">
            <legend>Content type</legend>
            <div className="chips">
              <button className="chip" aria-pressed={!values.type} onClick={() => onChange('type', '')}>All</button>
              {Object.entries(TYPES).map(([k, t]) => <button key={k} className="chip" aria-pressed={values.type === k} onClick={() => onChange('type', k)}>{t.label}</button>)}
            </div>
          </fieldset>
          <fieldset className="fs">
            <legend>Price (USD)</legend>
            <div className="row gap-12">
              <label className="grow"><span className="small muted">Min</span><input className="input" inputMode="numeric" placeholder="0" value={values.min} onChange={(e) => onChange('min', e.target.value.replace(/\D/g, '').slice(0, 3))} /></label>
              <label className="grow"><span className="small muted">Max</span><input className="input" inputMode="numeric" placeholder="500" value={values.max} onChange={(e) => onChange('max', e.target.value.replace(/\D/g, '').slice(0, 3))} /></label>
            </div>
          </fieldset>
          <fieldset className="fs">
            <legend>Minimum rating</legend>
            <div className="chips">
              {[['', 'Any'], ['4', '4.0+'], ['4.5', '4.5+']].map(([v, label]) => <button key={label} className="chip" aria-pressed={values.rating === v} onClick={() => onChange('rating', v)}>{v && <Icon name="star" size={12} filled />}&nbsp;{label}</button>)}
            </div>
          </fieldset>
          <label className="switch-row">
            <span><strong>Free only</strong><span className="small muted block">Hide paid content</span></span>
            <input type="checkbox" role="switch" className="switch" checked={values.free} onChange={(e) => onChange('free', e.target.checked ? '1' : '')} />
          </label>
        </div>
        <div className="drawer-foot row gap-12">
          <button className="btn grow" onClick={onClear}>Clear all</button>
          <button className="btn primary grow" onClick={onClose}>Show {count} result{count === 1 ? '' : 's'}</button>
        </div>
      </aside>
    </div>,
    document.body,
  )
}
