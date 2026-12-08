import { useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import Icon from '../components/Icons'
import { useStore } from '../lib/store'
import { BRAND } from '../brand'

const safeNext = (value) => (value && value.startsWith('/') && !value.startsWith('//') ? value : '')

const ROLES = [
  { id: 'buyer', title: 'I want to buy', hint: 'Unlock guides, talks, videos and files.', icon: 'unlock' },
  { id: 'creator', title: 'I want to sell', hint: 'Publish content and earn from every sale.', icon: 'edit' },
]

export default function Auth({ mode }) {
  const signup = mode === 'signup'
  const { user, byId, signup: doSignup, login } = useStore()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const next = safeNext(params.get('next'))
  const [role, setRole] = useState(params.get('role') === 'creator' ? 'creator' : 'buyer')
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const afterAuth = (r) => next || (r === 'creator' ? '/studio' : '/')
  if (user) return <Navigate to={afterAuth(user.role)} replace />

  const target = /^\/l\/([^/]+)\/checkout$/.exec(next)?.[1]
  const wanted = target ? byId(target) : null

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))
  const other = (path) => `${path}${params.toString() ? `?${params}` : ''}`

  const submit = async (e) => {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const result = signup ? await doSignup({ ...form, role }) : await login(form)
      navigate(afterAuth(result.role), { replace: true })
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  const demo = (email) => setForm((f) => ({ ...f, email, password: 'demo1234' }))

  return (
    <div className="auth page">
      <div className="auth-card card pad stack gap-24">
        <div className="stack gap-8">
          <h1 style={{ fontSize: 28 }}>{signup ? 'Create your account' : 'Welcome back'}</h1>
          <p className="muted">
            {wanted
              ? <>{signup ? 'Sign up' : 'Log in'} to unlock <strong style={{ color: 'var(--ink)' }}>{wanted.title}</strong>.</>
              : signup ? `Join ${BRAND.name} to buy or sell knowledge.` : 'Log in to continue.'}
          </p>
        </div>

        <form className="stack gap-16" onSubmit={submit} noValidate>
          {signup && (
            <div className="field">
              <span id="role-label">Account type</span>
              <div className="typepick two" role="radiogroup" aria-labelledby="role-label">
                {ROLES.map((r) => (
                  <button key={r.id} type="button" role="radio" aria-checked={role === r.id} aria-pressed={undefined} data-on={role === r.id} onClick={() => setRole(r.id)}>
                    <Icon name={r.icon} size={18} />
                    <strong>{r.title}</strong>
                    <span className="small muted">{r.hint}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
          {signup && (
            <label className="field">
              <span>Name</span>
              <input className="input" autoComplete="name" value={form.name} onChange={set('name')} />
            </label>
          )}
          <label className="field">
            <span>Email</span>
            <input className="input" type="email" autoComplete="email" value={form.email} onChange={set('email')} />
          </label>
          <label className="field">
            <span>Password</span>
            {signup && <span className="hint">At least 8 characters.</span>}
            <input className="input" type="password" autoComplete={signup ? 'new-password' : 'current-password'} value={form.password} onChange={set('password')} />
          </label>

          {error && (
            <div className="notice danger row gap-8" role="alert">
              <Icon name="alert" size={16} />
              <span>{error}</span>
            </div>
          )}

          <button className="btn primary block" type="submit" disabled={busy}>
            {busy ? (<><span className="spinner" aria-hidden="true" /> Please wait…</>) : signup ? 'Create account' : 'Log in'}
          </button>
        </form>

        {!signup && (
          <div className="stack gap-8">
            <span className="eyebrow">Try a demo account</span>
            <div className="row gap-8 wrap">
              <button className="btn sm" type="button" onClick={() => demo('jordan@example.com')}><Icon name="user" size={14} />Demo buyer</button>
              <button className="btn sm" type="button" onClick={() => demo('avery@example.com')}><Icon name="edit" size={14} />Demo creator</button>
            </div>
          </div>
        )}

        <p className="small muted" style={{ textAlign: 'center' }}>
          {signup ? 'Already have an account? ' : `New to ${BRAND.name}? `}
          <Link className="link" to={other(signup ? '/login' : '/signup')}>{signup ? 'Log in' : 'Sign up'}</Link>
        </p>
      </div>
    </div>
  )
}
