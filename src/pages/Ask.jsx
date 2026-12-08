import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import AgentRun from '../components/Assistant'
import Icon from '../components/Icons'
import { SUGGESTIONS } from '../lib/assistant'
import { useStore } from '../lib/store'
import { BRAND } from '../brand'

export default function Ask() {
  const { user } = useStore()
  const [params, setParams] = useSearchParams()
  const [thread, setThread] = useState([])
  const [text, setText] = useState('')
  const inputRef = useRef(null)
  const endRef = useRef(null)
  const handled = useRef('')

  const send = useCallback((raw) => {
    const q = raw.trim()
    if (!q) return
    setThread((t) => [...t, { id: `${Date.now()}-${t.length}`, q }])
    setText('')
  }, [])

  useEffect(() => {
    const q = params.get('q')
    const key = `${q}|${params.get('t')}`
    if (q && handled.current !== key) {
      handled.current = key
      send(q)
      setParams({}, { replace: true })
    }
  }, [params, send, setParams])

  useEffect(() => { inputRef.current?.focus() }, [])
  useEffect(() => { endRef.current?.scrollIntoView({ block: 'end', behavior: 'smooth' }) }, [thread])
  const lastUser = useRef(user?.id)
  useEffect(() => {
    if (lastUser.current !== user?.id) { lastUser.current = user?.id; setThread([]) }
  }, [user?.id])
  useEffect(() => {
    const el = inputRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`
  }, [text])

  const empty = thread.length === 0
  const tips = SUGGESTIONS[user?.role ?? 'guest']
  const composer = (
    <form className="composer" onSubmit={(e) => { e.preventDefault(); send(text) }}>
      <textarea ref={inputRef} rows={1} value={text} maxLength={300} placeholder={`Ask ${BRAND.name} to do something…`} aria-label={`Ask ${BRAND.name} to do something`} onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(text) } }} />
      <button type="submit" aria-label="Send" disabled={!text.trim()}><Icon name="send" size={18} /></button>
    </form>
  )

  return (
    <div className="ask" data-empty={empty}>
      {empty ? (
        <div className="ask-hero">
          <span className="ai-orb lg" aria-hidden="true"><Icon name="sparkle" size={22} /></span>
          <h1>{user ? `What can I do for you, ${user.name.split(' ')[0]}?` : 'What can I do for you?'}</h1>
          <p className="muted">Say it in plain language. I find content, open pages{user?.role === 'creator' ? ', draft and publish listings, change prices and handle payouts' : ''}. I always ask before changing anything.</p>
          {composer}
          <div className="ask-tips">
            {tips.map((s) => <button key={s} onClick={() => send(s)}><Icon name="sparkle" size={13} />{s}</button>)}
          </div>
        </div>
      ) : (
        <>
          <div className="ask-thread">
            {thread.map((m) => (
              <div key={m.id} className="turn">
                <div className="bubble-me">{m.q}</div>
                <div className="reply"><span className="ai-orb sm" aria-hidden="true"><Icon name="sparkle" size={13} /></span><AgentRun chat prompt={m.q} /></div>
              </div>
            ))}
            <div ref={endRef} />
          </div>
          <div className="ask-dock">{composer}<p className="small muted">{BRAND.name} AI is a design preview and can make mistakes. It never pays for you.</p></div>
        </>
      )}
    </div>
  )
}
