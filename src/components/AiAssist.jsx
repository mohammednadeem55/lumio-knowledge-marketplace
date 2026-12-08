import { useEffect, useRef, useState } from 'react'
import { draftListing, explainPrice, wait } from '../lib/ai'
import { editForm, EXAMPLES } from '../lib/copilot'
import Icon from './Icons'

export function AiBadge({ children = 'AI' }) {
  return <span className="ai-badge"><Icon name="sparkle" size={12} />{children}</span>
}

const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

async function type(text, onChunk, alive) {
  if (reduced()) return onChunk(text)
  const step = Math.max(2, Math.ceil(text.length / 70))
  for (let i = step; i < text.length + step; i += step) {
    if (!alive()) return
    onChunk(text.slice(0, i))
    await wait(16)
  }
}

/** Editor co-pilot: drafts from an idea, then edits the form from plain-language commands. */
export function DraftAssistant({ form, onApply }) {
  const [text, setText] = useState('')
  const [state, setState] = useState('idle') // idle | thinking | writing
  const [log, setLog] = useState(null) // { notes, undo, error }
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])
  const filled = !!(form.title.trim() || form.teaser.trim())
  const busy = state !== 'idle'

  const writeText = async (patch) => {
    const { title, teaser, ...rest } = patch
    if (Object.keys(rest).length) onApply(rest)
    if (title !== undefined) await type(title, (t) => onApply({ title: t }), () => mounted.current)
    if (teaser !== undefined) await type(teaser, (t) => onApply({ teaser: t }), () => mounted.current)
  }

  const run = async (raw) => {
    const input = (raw ?? text).trim()
    if (!input || busy) return
    setState('thinking')
    setLog(null)
    const wantsNew = !filled || /^(draft|generate|start over|new idea)\b/i.test(input)
    if (wantsNew) {
      if (filled && !window.confirm('This replaces your current title and free preview. Continue?')) return setState('idle')
      const idea = input.replace(/^(draft|generate|start over|new idea)\s*:?\s*/i, '') || input
      const out = await draftListing({ idea, type: form.type })
      if (!mounted.current) return
      setState('writing')
      const prev = { title: form.title, teaser: form.teaser, category: form.category }
      await writeText({ category: out.category ?? form.category, title: out.title, teaser: out.teaser })
      if (!mounted.current) return
      setLog({ notes: ['Drafted a title, category and free preview'], undo: prev })
    } else {
      const res = await editForm(input, form)
      if (!mounted.current) return
      if (!res || res.error) {
        setLog({ notes: [], error: res?.error ?? 'I did not catch that. Try one of the examples, or say "draft: your idea" to start over.' })
        return setState('idle')
      }
      setState('writing')
      const prev = Object.fromEntries(Object.keys(res.patch).map((k) => [k, form[k]]))
      await writeText(res.patch)
      if (!mounted.current) return
      setLog({ notes: res.notes, undo: prev })
    }
    setText('')
    setState('idle')
  }

  const undo = () => { onApply(log.undo); setLog({ notes: ['Undone'], undo: null }) }

  return (
    <form className="ai-card" onSubmit={(e) => { e.preventDefault(); run() }} aria-busy={busy}>
      <div className="ai-head">
        <span className="ai-orb" aria-hidden="true"><Icon name="sparkle" size={16} /></span>
        <div className="grow">
          <strong>Co-pilot</strong>
          <span className="small muted">{filled ? 'Tell me what to change and I will edit this listing for you.' : 'Describe your idea in a sentence. I will draft the title, category and free preview.'}</span>
        </div>
        <AiBadge>Preview</AiBadge>
      </div>
      <div className="ai-row">
        <input className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder={filled ? 'e.g. make the preview shorter' : 'e.g. a guide to cold email outreach for B2B founders'} aria-label="Tell the co-pilot what to do" maxLength={160} disabled={busy} />
        <button className="btn primary" type="submit" disabled={!text.trim() || busy}>
          {busy ? <><span className="ai-dots" aria-hidden="true"><i /><i /><i /></span>{state === 'thinking' ? 'Thinking' : 'Editing'}</> : <><Icon name="sparkle" size={15} />{filled ? 'Apply' : 'Generate'}</>}
        </button>
      </div>
      {filled && !busy && (
        <div className="ai-examples">
          {EXAMPLES.map((e) => <button key={e} type="button" onClick={() => run(e)}>{e}</button>)}
        </div>
      )}
      <div className="small ai-note" role="status">
        {log?.error && <span className="ai-err">{log.error}</span>}
        {log && !log.error && (
          <span className="ai-done"><Icon name="check" size={13} />{log.notes.join('. ')}.{log.undo && <button type="button" className="link small" onClick={undo}>Undo</button>}</span>
        )}
        {!log && <span className="muted">AI edits are suggestions. Review before you publish.</span>}
      </div>
    </form>
  )
}

/** Price step: plain-language explanation of the LPM suggestion. */
export function PriceExplainer({ suggestion }) {
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const key = `${suggestion.price}-${suggestion.confidence}-${suggestion.steps.length}`
  useEffect(() => { setText('') }, [key])
  const ask = async () => {
    setBusy(true)
    const out = await explainPrice({ suggestion })
    setBusy(false)
    await type(out, setText, () => true)
  }
  return (
    <div className="ai-explain">
      {!text && <button type="button" className="btn sm ai-btn" onClick={ask} disabled={busy}>{busy ? <><span className="ai-dots" aria-hidden="true"><i /><i /><i /></span>Thinking</> : <><Icon name="sparkle" size={14} />Explain this price</>}</button>}
      {text && <p className="small ai-text" role="status"><AiBadge />{text}</p>}
    </div>
  )
}
