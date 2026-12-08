import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { wait } from '../lib/ai'
import { plan } from '../lib/assistant'
import { useStore } from '../lib/store'
import { useToast } from '../lib/toast'
import Icon from './Icons'

const StepIcon = ({ s }) =>
  s === 'done' ? <Icon name="check" size={13} /> : s === 'failed' ? <Icon name="x" size={13} /> : s === 'running' ? <span className="ai-dots" aria-hidden="true"><i /><i /><i /></span> : <span className="step-dot" aria-hidden="true" />

/**
 * Runs one natural-language request inside the command bar: thinks, shows the
 * plan as steps, asks before changing data, then does it.
 */
function Typed({ text }) {
  const [n, setN] = useState(0)
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { setN(text.length); return undefined }
    setN(0)
    const step = Math.max(1, Math.ceil(text.length / 60))
    const t = setInterval(() => setN((c) => { if (c >= text.length) { clearInterval(t); return c } return c + step }), 16)
    return () => clearInterval(t)
  }, [text])
  return <>{text.slice(0, n)}</>
}

export default function AgentRun({ prompt, onFinish, onBack, chat = false }) {
  const store = useStore()
  const navigate = useNavigate()
  const toast = useToast()
  const [view, setView] = useState({ thinking: true, steps: [] })
  const goRef = useRef(null)
  const planRef = useRef(null)
  const latest = useRef(store)
  latest.current = store
  const patch = (p) => setView((v) => ({ ...v, ...(typeof p === 'function' ? p(v) : p) }))

  const run = useCallback(async () => {
    const p = planRef.current
    if (!p) return
    patch({ confirm: null, running: true })
    let failed = false
    const holdLast = chat && p.actions.at(-1)?.nav
    const hold = holdLast ? p.actions.length - 1 : p.actions.length
    if (hold < p.actions.length) goRef.current = p.actions[hold]
    for (let i = 0; i < hold; i += 1) {
      patch((v) => ({ steps: v.steps.map((s, k) => (k === i ? { ...s, state: 'running' } : s)) }))
      await wait(420)
      try {
        await p.actions[i].run({ navigate, toast })
        patch((v) => ({ steps: v.steps.map((s, k) => (k === i ? { ...s, state: 'done' } : s)) }))
      } catch (err) {
        patch((v) => ({ steps: v.steps.map((s, k) => (k === i ? { ...s, state: 'failed' } : s)), text: `Something went wrong: ${err.message}` }))
        failed = true
        break
      }
    }
    patch({ running: false, done: !failed, cta: !failed && goRef.current ? goRef.current.label : null })
    planRef.current = null
    if (!failed && p.close && !chat) setTimeout(onFinish, 700)
  }, [navigate, toast, onFinish, chat])

  useEffect(() => {
    let alive = true
    ;(async () => {
      await wait(650)
      if (!alive) return
      const p = plan(prompt, { user: latest.current.user, listings: latest.current.listings, store: latest.current })
      planRef.current = p
      setView({ thinking: false, text: p.reply, card: p.card, chips: p.chips, sources: p.sources, steps: p.actions.slice(0, chat && p.actions.at(-1)?.nav ? -1 : undefined).map((a) => ({ label: a.label, state: 'idle' })), confirm: p.confirm ?? null })
      if (p.actions.length && !p.confirm) run()
    })()
    return () => { alive = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prompt])

  const m = view
  return (
    <div className={chat ? 'agent chat' : 'agent'} role="status" aria-live="polite">
      {!chat && <div className="agent-ask"><Icon name="sparkle" size={14} /><span>{prompt}</span></div>}
      <div className={chat ? 'msg ai plain' : 'msg ai'}>
        {m.thinking ? <span className="ai-dots" aria-label="Thinking"><i /><i /><i /></span> : (
          <>
            <p>{chat ? <Typed text={m.text} /> : m.text}</p>
            {m.chips?.length > 0 && <div className="cmd-chips">{m.chips.map((c) => <span key={c} className="ai-chip">{c}</span>)}</div>}
            {m.sources?.length > 0 && (
              <ol className="rag-sources" aria-label="Sources">
                {m.sources.map((src, i) => (
                  <li key={src.listingId + src.kind}><button onClick={() => navigate(`/l/${src.listingId}`)}><span className="rag-n">{i + 1}</span><span className="rag-t">{src.title}</span><span className="rag-k">{src.kind}</span></button></li>
                ))}
              </ol>
            )}
            {m.card && (
              <dl className="asst-card">
                <dt className="asst-card-title">{m.card.title}</dt>
                {m.card.rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
              </dl>
            )}
            {m.steps.length > 0 && (
              <ul className="asst-steps">
                {m.steps.map((s) => <li key={s.label} data-state={s.state}><StepIcon s={s.state} /><span>{s.label}</span></li>)}
              </ul>
            )}
            {m.confirm && (
              <div className="asst-confirm">
                <p><Icon name="alert" size={15} />{m.confirm}</p>
                <div className="row gap-8">
                  <button className="btn sm primary" onClick={run} autoFocus>Confirm</button>
                  <button className="btn sm" onClick={() => { planRef.current = null; patch({ confirm: null, steps: [], text: 'Cancelled. Nothing was changed.' }) }}>Cancel</button>
                </div>
              </div>
            )}
            {m.done && m.steps.length > 0 && !m.cta && <p className="small ok-text"><Icon name="check" size={13} /> Done</p>}
            {m.cta && <button className="btn primary sm go-btn" onClick={() => goRef.current.run({ navigate, toast })}>{m.cta}<span className="arrow" aria-hidden="true">→</span></button>}
          </>
        )}
      </div>
      {!chat && !m.thinking && !m.running && !m.confirm && <button className="link small agent-back" onClick={onBack}>Ask something else</button>}
    </div>
  )
}
