import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { Byline, LockedBlock, Prose } from '../components/Preview'
import BackLink from '../components/BackLink'
import { typeOf } from '../components/Content'
import CouponManager from '../components/CouponManager'
import Cover from '../components/Cover'
import Icon from '../components/Icons'
import { CATEGORIES, FILE_LIMITS, PLATFORM_FEE, PRICE_LIMITS, TYPES } from '../data/seed'
import { fileSize, hasContent, isHttpUrl, money, net, usd, validatePrice } from '../lib/format'
import { DraftAssistant, PriceExplainer } from '../components/AiAssist'
import PriceTest from '../components/PriceTest'
import { suggestPrice } from '../lib/pricing'
import { useStore } from '../lib/store'
import { useToast } from '../lib/toast'

const STEPS = ['Content', 'Pricing', 'Review and publish']

export default function Editor() {
  const { id } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const { user, listings, byId, seller, saveListing, ratingForSeller, restoreVersion } = useStore()

  const existing = id ? byId(id) : null
  const draftId = useRef(existing?.id ?? `l_${Date.now().toString(36)}`)
  const [step, setStep] = useState(0)
  const [form, setForm] = useState(() => ({
    title: existing?.title ?? '',
    category: existing?.category ?? CATEGORIES[0],
    teaser: existing?.teaser ?? '',
    type: existing ? typeOf(existing) : 'text',
    body: existing?.body ?? '',
    url: existing?.url ?? '',
    files: existing?.files ?? [],
    price: existing?.price ? String(existing.price) : '',
    free: existing?.free ?? false,
  }))
  const [saved, setSaved] = useState(false)
  const [when, setWhen] = useState('')
  const [whenErr, setWhenErr] = useState('')
  const [fileError, setFileError] = useState('')
  const dirty = useRef(false)

  const status = existing?.status ?? 'draft'
  const live = status === 'published'
  const set = (key) => (e) => {
    dirty.current = true
    setSaved(false)
    setForm((f) => ({ ...f, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))
  }

  const apply = (patch) => {
    dirty.current = true
    setSaved(false)
    setForm((f) => ({ ...f, ...patch }))
  }

  const toListing = (nextStatus) => ({
    id: draftId.current,
    sellerId: user.id,
    title: form.title.trim(),
    category: form.category,
    teaser: form.teaser.trim(),
    type: form.type,
    body: form.body.trim(),
    url: form.url.trim(),
    files: form.files,
    price: form.free ? 0 : Number(form.price) || 0,
    free: form.free,
    status: nextStatus,
    sales: existing?.sales ?? 0,
    publishAt: existing?.publishAt ?? null,
    createdAt: existing?.createdAt ?? Date.now(),
  })

  // Autosave drafts. Live listings only change on an explicit save.
  useEffect(() => {
    if (!dirty.current || live || !form.title.trim()) return
    const t = setTimeout(() => {
      saveListing(toListing(status))
      setSaved(true)
    }, 800)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form])

  const priceError = validatePrice(form.price, form.free)
  const checks = [
    { label: 'Title added', ok: form.title.trim().length > 0 },
    { label: 'Free preview written', ok: form.teaser.trim().length > 0 },
    { label: { text: 'Full content written', link: 'Valid link added', audio: 'Audio link or file added', video: 'Valid video link added', files: 'At least one file uploaded' }[form.type], ok: hasContent(form) },
    { label: form.free ? 'Marked as free' : 'Valid price set', ok: !priceError },
  ]
  const ready = checks.every((c) => c.ok)

  const readFile = (file) =>
    new Promise((resolve, reject) => {
      const r = new FileReader()
      r.onload = () => resolve({ name: file.name, size: file.size, type: file.type || 'application/octet-stream', data: r.result })
      r.onerror = () => reject(new Error(`Could not read ${file.name}.`))
      r.readAsDataURL(file)
    })

  const maxFiles = form.type === 'audio' ? 1 : FILE_LIMITS.count
  const addFiles = async (e) => {
    const picked = [...e.target.files]
    e.target.value = ''
    setFileError('')
    const next = [...form.files]
    for (const f of picked) {
      if (next.some((x) => x.name === f.name)) continue
      if (next.length >= maxFiles) return setFileError(form.type === 'audio' ? 'Attach one audio file, or remove the current one first.' : `You can attach up to ${FILE_LIMITS.count} files.`)
      if (f.size > FILE_LIMITS.each) return setFileError(`${f.name} is larger than ${fileSize(FILE_LIMITS.each)}.`)
      if (next.reduce((s, x) => s + x.size, 0) + f.size > FILE_LIMITS.total) return setFileError(`Total size is limited to ${fileSize(FILE_LIMITS.total)} in this prototype.`)
      try {
        next.push(await readFile(f))
      } catch (err) {
        return setFileError(err.message)
      }
    }
    dirty.current = true
    setSaved(false)
    setForm((cur) => ({ ...cur, files: next }))
  }
  const removeFile = (name) => {
    dirty.current = true
    setSaved(false)
    setForm((cur) => ({ ...cur, files: cur.files.filter((f) => f.name !== name) }))
  }

  const suggestion = useMemo(
    () => suggestPrice({ draft: { id: draftId.current, category: form.category, type: form.type, body: form.body, files: form.files }, listings, sellerRating: ratingForSeller(user.id) }),
    [listings, form.category, form.type, form.body, form.files, ratingForSeller, user.id],
  )

  if (id && (!existing || existing.sellerId !== user.id)) return <Navigate to="/studio" replace />

  const saveDraft = () => {
    saveListing(toListing(status))
    setSaved(true)
    toast(live ? 'Changes saved.' : 'Draft saved.')
  }
  const publish = () => {
    if (when) {
      const at = new Date(when).getTime()
      if (!Number.isFinite(at) || at < Date.now() + 60_000) return setWhenErr('Pick a time at least a minute from now.')
      saveListing({ ...toListing('scheduled'), publishAt: at })
      toast(`Scheduled for ${new Date(at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}.`)
      return navigate('/studio')
    }
    saveListing({ ...toListing('published'), publishAt: null })
    toast(live ? 'Changes published.' : 'Published. Your listing is live in the marketplace.')
    navigate('/studio')
  }

  const pv = Number(form.price)
  const priceNum = form.free ? 0 : Number.isFinite(pv) ? pv : 0

  const SHORT = { text: 'Write it here', link: 'Protected link', audio: 'Talk or recording', video: 'Hosted video', files: 'Downloads' }
  const doneCount = checks.filter((c) => c.ok).length
  const stepDone = [form.title.trim() && form.teaser.trim() && hasContent(form), !priceError, false]
  const dropzone = (
    <label className="ed-drop">
      <input className="sr-only" type="file" multiple={form.type === 'files'} accept={form.type === 'audio' ? 'audio/*' : undefined} onChange={addFiles} aria-label="Upload files" />
      <Icon name="download" size={20} />
      <strong>{form.type === 'audio' ? 'Choose an audio file' : 'Choose files to upload'}</strong>
      <span className="small muted">Up to {maxFiles} file{maxFiles === 1 ? '' : 's'}, {fileSize(FILE_LIMITS.each)} each. Stored in this browser for the prototype.</span>
    </label>
  )
  const fileList = form.files.length > 0 && (
    <ul className="ed-files">
      {form.files.map((f) => (
        <li key={f.name}><Icon name="files" size={16} /><span className="grow"><strong>{f.name}</strong> <span className="small muted">{fileSize(f.size)}</span></span><button type="button" className="link small" onClick={() => removeFile(f.name)}>Remove</button></li>
      ))}
    </ul>
  )

  const side = (
    <aside className="ed-side">
      <div className="ed-preview" aria-label="Live preview of your listing">
        <span className="eyebrow">Live preview</span>
        <div className="ed-pcard">
          <div className="banner flat"><Cover listing={{ id: draftId.current, category: form.category, type: form.type }} /></div>
          <div className="ed-pbody">
            <div className="row gap-8"><span className="eyebrow">{form.category}</span><span className="badge">{TYPES[form.type].label}</span></div>
            <h3 className={form.title.trim() ? '' : 'ghost'}>{form.title.trim() || 'Your title appears here'}</h3>
            <p className={form.teaser.trim() ? 'clamp' : 'ghost'}>{form.teaser.trim() || 'Your free preview appears here. It is what buyers read before they decide.'}</p>
            <div className="row between"><strong>{form.free ? 'Free' : priceNum ? usd(priceNum) : 'Set a price'}</strong><span className="small muted">as buyers see it</span></div>
          </div>
        </div>
      </div>
      <div className="ed-ready">
        <div className="row between"><strong>Ready to publish</strong><span className="small muted">{doneCount} of {checks.length}</span></div>
        <div className="ed-meter" role="progressbar" aria-valuemin={0} aria-valuemax={checks.length} aria-valuenow={doneCount}><i style={{ width: `${(doneCount / checks.length) * 100}%` }} /></div>
        <ul>
          {checks.map((c) => (
            <li key={c.label} className={c.ok ? 'ok' : ''}><span className="ed-tick" aria-hidden="true">{c.ok && <Icon name="check" size={11} />}</span>{c.label}<span className="sr-only">{c.ok ? ' (done)' : ' (missing)'}</span></li>
          ))}
        </ul>
      </div>
    </aside>
  )

  return (
    <div className="container page ed">
      <BackLink to="/studio">Studio</BackLink>
      <header className="ed-head">
        <div>
          <h1>{existing ? 'Edit content' : 'New content'}</h1>
          <p className="muted">Create, price and publish in three short steps.</p>
        </div>
        <div className="ed-head-actions">
          <span className="ed-status" data-state={live ? 'live' : saved ? 'saved' : 'draft'} role="status"><i aria-hidden="true" />{live ? 'Live' : saved ? 'Draft saved' : 'Not saved yet'}</span>
          {step < 2 && <button className="btn sm" onClick={saveDraft} disabled={!form.title.trim()}>{live ? 'Save changes' : 'Save draft'}</button>}
        </div>
      </header>

      <ol className="ed-steps" aria-label="Steps">
        {STEPS.map((label, i) => (
          <li key={label}>
            <button type="button" aria-current={step === i ? 'step' : undefined} data-done={step !== i && !!stepDone[i]} onClick={() => setStep(i)}>
              <span className="ed-num">{step !== i && stepDone[i] ? <Icon name="check" size={13} /> : i + 1}</span>
              <span className="ed-label">{label}</span>
            </button>
          </li>
        ))}
      </ol>

      {step < 2 && (
        <div className="ed-grid">
          <div className="ed-main">
            {step === 0 && (
              <>
                <section className="ed-card">
                  <header><span className="ed-n">1</span><div><h2>What are you selling?</h2><p>Pick the format. You can change it later.</p></div></header>
                  <div className="ed-types" role="group" aria-label="Content type">
                    {Object.entries(TYPES).map(([key, t]) => (
                      <button key={key} type="button" aria-pressed={form.type === key} onClick={() => set('type')({ target: { value: key } })}>
                        <Icon name={key} size={20} />
                        <strong>{t.label}</strong>
                        <span>{SHORT[key]}</span>
                      </button>
                    ))}
                  </div>
                </section>

                <DraftAssistant form={form} onApply={apply} />

                <section className="ed-card">
                  <header><span className="ed-n">2</span><div><h2>Describe it</h2><p>This is what buyers see before they pay.</p></div></header>
                  <label className="field">
                    <span className="row between"><span>Title</span><span className="small muted">{form.title.length}/90</span></span>
                    <input className="input lg" value={form.title} onChange={set('title')} maxLength={90} placeholder="A clear, specific title" />
                  </label>
                  <div className="field">
                    <span id="cat-label">Category</span>
                    <div className="ed-chips" role="group" aria-labelledby="cat-label">
                      {CATEGORIES.map((c) => <button key={c} type="button" aria-pressed={form.category === c} onClick={() => set('category')({ target: { value: c } })}>{c}</button>)}
                    </div>
                  </div>
                  <label className="field">
                    <span className="row between"><span>Free preview</span><span className="small muted">{form.teaser.length} characters</span></span>
                    <span className="hint">Visible to everyone. Show enough to earn the purchase, without giving it all away.</span>
                    <textarea className="textarea" style={{ minHeight: 120 }} value={form.teaser} onChange={set('teaser')} placeholder="Start with the problem this solves and what the reader will walk away with." />
                  </label>
                </section>

                <section className="ed-card">
                  <header><span className="ed-n">3</span><div><h2>{form.type === 'text' ? 'Write the full content' : 'Add what buyers get'}</h2><p>Only you and people who buy it can see this.</p></div></header>
                  {(form.type === 'link' || form.type === 'video' || form.type === 'audio') && (
                    <label className="field">
                      <span>{form.type === 'video' ? 'Video URL' : form.type === 'audio' ? 'Audio URL (or upload a file below)' : 'Link URL'}</span>
                      <input className="input" type="url" inputMode="url" value={form.url} onChange={set('url')} placeholder="https://" aria-invalid={form.url !== '' && !isHttpUrl(form.url)} />
                      {form.url !== '' && !isHttpUrl(form.url) && <span className="error" role="alert">Enter a full link starting with https://</span>}
                    </label>
                  )}
                  {(form.type === 'files' || form.type === 'audio') && (
                    <div className="field">
                      {dropzone}
                      {fileError && <span className="error" role="alert">{fileError}</span>}
                      {fileList}
                    </div>
                  )}
                  <label className="field">
                    <span>{form.type === 'text' ? 'Full content' : 'Notes for buyers (optional)'}</span>
                    <span className="hint">{form.type === 'text' ? 'Separate paragraphs with a blank line.' : 'Shown alongside the content after purchase.'}</span>
                    <textarea className="textarea" style={{ minHeight: form.type === 'text' ? 260 : 110 }} value={form.body} onChange={set('body')} />
                  </label>
                </section>
              </>
            )}

            {step === 1 && (
              <>
                <section className="ed-card">
                  <header><span className="ed-n"><Icon name="tag" size={14} /></span><div><h2>Set your price</h2><p>Buyers pay once and keep it forever.</p></div></header>
                  <div className="ed-seg" role="group" aria-label="Pricing">
                    <button type="button" aria-pressed={!form.free} onClick={() => set('free')({ target: { type: 'checkbox', checked: false } })}>Paid</button>
                    <button type="button" aria-pressed={form.free} onClick={() => set('free')({ target: { type: 'checkbox', checked: true } })}>Free</button>
                  </div>
                  {!form.free && (
                    <>
                      <label className="field">
                        <span>Price ({PRICE_LIMITS.currency})</span>
                        <span className="ed-price"><span aria-hidden="true">$</span><input inputMode="decimal" value={form.price} onChange={set('price')} aria-invalid={!!priceError && form.price !== ''} placeholder="0.00" aria-label="Price in dollars" /></span>
                        {form.price !== '' && priceError ? <span className="error" role="alert">{priceError}</span> : <span className="hint">Between {money(PRICE_LIMITS.min)} and {money(PRICE_LIMITS.max)}.</span>}
                      </label>
                      <div className="ed-chips" role="group" aria-label="Quick prices">
                        <button type="button" className="sug" onClick={() => set('price')({ target: { value: String(suggestion.price) } })} aria-pressed={Number(form.price) === suggestion.price}><Icon name="bolt" size={13} />Suggested {money(suggestion.price)}</button>
                        {[5, 9, 15, 29].filter((n) => n !== suggestion.price).map((n) => <button key={n} type="button" aria-pressed={Number(form.price) === n} onClick={() => set('price')({ target: { value: String(n) } })}>{money(n)}</button>)}
                      </div>
                      <div className="notice tip stack gap-12">
                        <span className="row gap-8 wrap">
                          <Icon name="bolt" size={16} />
                          <span>Similar listings sell between <strong>{money(suggestion.low)}</strong> and <strong>{money(suggestion.high)}</strong></span>
                          <span className="muted">· {suggestion.confidence.toLowerCase()} confidence</span>
                        </span>
                        <PriceExplainer suggestion={suggestion} />
                        <details className="why">
                          <summary>How this is calculated</summary>
                          <ul>
                            <li><span>{suggestion.basis.label}</span><strong>{money(suggestion.base)}</strong></li>
                            {suggestion.steps.map((st) => (
                              <li key={st.label}><span>{st.label} <span className="muted">({st.note})</span></span><strong>{st.pct > 0 ? '+' : '−'}{Math.abs(Math.round(st.pct * 100))}%</strong></li>
                            ))}
                            {suggestion.steps.length === 0 && <li><span className="muted">No adjustments apply yet.</span></li>}
                            <li className="total"><span>Suggested price</span><strong>{money(suggestion.price)}</strong></li>
                          </ul>
                          <p className="small muted">Based on live marketplace data. You always set the final price.</p>
                        </details>
                      </div>
                      <div className="ed-earn">
                        <div><span>Buyer pays</span><span>{usd(priceNum)}</span></div>
                        <div><span>Platform fee ({PLATFORM_FEE * 100}%)</span><span>−{usd(Math.round(priceNum * PLATFORM_FEE * 100) / 100)}</span></div>
                        <div className="total"><strong>You earn</strong><strong>{usd(net(priceNum))}</strong></div>
                      </div>
                    </>
                  )}
                </section>
                {!form.free && (
                  <>
                    {live && existing && <PriceTest listing={existing} />}
                    <CouponManager listingId={draftId.current} />
                  </>
                )}
              </>
            )}
          </div>
          {side}
        </div>
      )}

      {step === 2 && (
        <div className="layout">
          <div className="stack gap-16">
            <span className="eyebrow">Buyer’s view</span>
            <div className="card stack gap-24" style={{ overflow: 'hidden' }}>
              <div className="banner flat"><Cover listing={{ id: draftId.current, category: form.category, type: form.type }} /></div>
              <div className="stack gap-24" style={{ padding: '0 24px 24px' }}>
                <div className="stack gap-12">
                  <div className="row gap-8"><span className="eyebrow">{form.category}</span><span className="badge">{TYPES[form.type].label}</span></div>
                  <h2>{form.title || 'Untitled'}</h2>
                  <Byline seller={seller({ sellerId: user.id })} />
                </div>
                <Prose text={form.teaser || 'Your free preview will appear here.'} />
                <LockedBlock />
                <button className="btn primary" disabled><Icon name="unlock" size={16} />Unlock for {money(priceNum)}</button>
              </div>
            </div>
          </div>
          <aside className="aside card pad stack gap-16">
            <h3>Before you publish</h3>
            <div className="stack gap-12">
              {checks.map((c) => (
                <div key={c.label} className={`check ${c.ok ? 'done' : ''}`}>
                  <i aria-hidden="true">{c.ok && <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12 5 5 9-10" /></svg>}</i>
                  <span>{c.label}<span className="sr-only">{c.ok ? ' (done)' : ' (missing)'}</span></span>
                </div>
              ))}
            </div>
            {live && <p className="small muted">People who already own this keep full access. New content you add reaches them too. Price changes apply to new buyers only.</p>}
            {!live && (
              <label className="field">
                <span className="row gap-8"><Icon name="calendar" size={14} />Schedule (optional)</span>
                <input className="input" type="datetime-local" value={when} onChange={(e) => { setWhen(e.target.value); setWhenErr('') }} aria-invalid={!!whenErr} />
                {whenErr ? <span className="error" role="alert">{whenErr}</span> : <span className="small muted">Leave empty to publish now.</span>}
              </label>
            )}
            <button className="btn primary block" disabled={!ready} onClick={publish}>{live ? 'Publish changes' : when ? 'Schedule publish' : 'Publish to marketplace'}</button>
            <button className="btn block" onClick={saveDraft} disabled={!form.title.trim()}>{live ? 'Save without publishing' : 'Save draft'}</button>
            {existing?.versions?.length > 0 && (
              <details className="refund small">
                <summary><Icon name="history" size={14} />Version history ({existing.versions.length})</summary>
                <ul className="versions">
                  {existing.versions.map((v) => (
                    <li key={v.at}>
                      <span><strong>{v.title || 'Untitled'}</strong><span className="muted block">{new Date(v.at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })} · ${v.price}</span></span>
                      <button className="btn sm" onClick={() => { restoreVersion(existing.id, v.at); setForm((f) => ({ ...f, title: v.title, teaser: v.teaser, body: v.body ?? '', price: v.price ? String(v.price) : '' })); toast('Version restored.') }}>Restore</button>
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </aside>
        </div>
      )}

      <div className="ed-bar">
        <button className="btn" onClick={() => setStep((n) => n - 1)} style={{ visibility: step === 0 ? 'hidden' : 'visible' }}>Back</button>
        <span className="small muted ed-bar-mid">Step {step + 1} of {STEPS.length}</span>
        {step < 2 ? <button className="btn primary" onClick={() => { setStep((n) => n + 1); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>Continue<span className="arrow" aria-hidden="true">→</span></button> : <span />}
      </div>
    </div>
  )
}
