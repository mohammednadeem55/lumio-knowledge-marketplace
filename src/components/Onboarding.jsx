import { Link } from 'react-router-dom'
import { useStore } from '../lib/store'
import { useToast } from '../lib/toast'
import Icon from './Icons'

/** Guided first-run checklist for new creators. Hidden once complete or dismissed. */
export default function Onboarding({ mine }) {
  const { user, getFlag, setFlag } = useStore()
  const toast = useToast()
  const shared = getFlag('shared')

  const steps = [
    { id: 'profile', label: 'Add a short bio', hint: 'Buyers trust creators with a profile.', done: !!user.bio, to: '/settings', cta: 'Open settings' },
    { id: 'create', label: 'Create your first piece', hint: 'Text, link, audio, video or files.', done: mine.length > 0, to: '/studio/new', cta: 'Create' },
    { id: 'price', label: 'Set a price', hint: 'Use the suggested price as a starting point.', done: mine.some((l) => l.price > 0 || l.free), to: mine[0] ? `/studio/${mine[0].id}` : '/studio/new', cta: 'Set price' },
    { id: 'publish', label: 'Publish to the marketplace', hint: 'Preview as a buyer first.', done: mine.some((l) => l.status === 'published' || l.status === 'scheduled'), to: mine[0] ? `/studio/${mine[0].id}` : '/studio/new', cta: 'Publish' },
    { id: 'share', label: 'Share your profile link', hint: 'Send it to your audience.', done: shared, action: true, cta: 'Copy link' },
  ]
  const doneCount = steps.filter((s) => s.done).length
  if (getFlag('onboarded') || doneCount === steps.length) return null
  const next = steps.find((s) => !s.done)
  const R = 26, C = 2 * Math.PI * R

  const copy = async () => {
    const url = `${window.location.origin}/creator/${user.id}`
    try { await navigator.clipboard.writeText(url) } catch { /* clipboard unavailable */ }
    setFlag('shared', true)
    toast('Profile link copied.')
  }

  return (
    <section className="card pad onboarding mt-24" aria-labelledby="ob-title">
      <div className="row gap-16 wrap">
        <div className="ring" role="img" aria-label={`${doneCount} of ${steps.length} steps complete`}>
          <svg width="64" height="64" viewBox="0 0 64 64"><circle cx="32" cy="32" r={R} fill="none" stroke="var(--line)" strokeWidth="6" /><circle cx="32" cy="32" r={R} fill="none" stroke="url(#ringg)" strokeWidth="6" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - doneCount / steps.length)} transform="rotate(-90 32 32)" style={{ transition: 'stroke-dashoffset 0.8s cubic-bezier(0.22,1,0.36,1)' }} /><defs><linearGradient id="ringg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#2563eb" /><stop offset="1" stopColor="#22d3ee" /></linearGradient></defs></svg>
          <span>{doneCount}/{steps.length}</span>
        </div>
        <div className="grow">
          <h3 id="ob-title">Get your Studio ready</h3>
          <p className="small muted">Finish these steps to start earning. Next: {next.label.toLowerCase()}.</p>
        </div>
        <button className="link small" onClick={() => setFlag('onboarded', true)}>Dismiss</button>
      </div>
      <ol className="ob-steps">
        {steps.map((s) => (
          <li key={s.id} data-done={s.done}>
            <span className="ob-check" aria-hidden="true">{s.done && <Icon name="check" size={12} strokeWidth={3} />}</span>
            <span className="grow"><strong>{s.label}</strong><span className="small muted block">{s.hint}</span></span>
            {!s.done && (s.action ? <button className="btn sm" onClick={copy}><Icon name="copy" size={14} />{s.cta}</button> : <Link className="btn sm" to={s.to}>{s.cta}</Link>)}
            {s.done && <span className="sr-only">Done</span>}
          </li>
        ))}
      </ol>
    </section>
  )
}
