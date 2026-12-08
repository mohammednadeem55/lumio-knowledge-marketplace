import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Icon from '../components/Icons'
import { useStore } from '../lib/store'
import { useTheme } from '../lib/theme'
import { useToast } from '../lib/toast'

export default function Settings() {
  const { user, updateProfile, changePassword, deleteAccount } = useStore()
  const toast = useToast()
  const navigate = useNavigate()
  const [theme, toggleTheme] = useTheme()
  const [name, setName] = useState(user.name)
  const [bio, setBio] = useState(user.bio)
  const [profileErr, setProfileErr] = useState('')
  const [pw, setPw] = useState({ current: '', next: '' })
  const [pwErr, setPwErr] = useState('')
  const [confirmDel, setConfirmDel] = useState(false)
  const [delPw, setDelPw] = useState('')
  const [delErr, setDelErr] = useState('')

  const saveProfile = (e) => {
    e.preventDefault()
    try { updateProfile({ name, bio }); setProfileErr(''); toast('Profile saved.') } catch (err) { setProfileErr(err.message) }
  }
  const savePassword = async (e) => {
    e.preventDefault()
    try { await changePassword(pw); setPw({ current: '', next: '' }); setPwErr(''); toast('Password updated.') } catch (err) { setPwErr(err.message) }
  }
  const remove = async (e) => {
    e.preventDefault()
    try { await deleteAccount({ password: delPw }); navigate('/'); toast('Your account was deleted.') } catch (err) { setDelErr(err.message) }
  }

  return (
    <div className="narrow page">
      <h1>Settings</h1>
      <p className="muted mt-8">{user.email} · {user.role === 'creator' ? 'Creator' : 'Buyer'} account</p>

      <form className="card pad stack gap-16 mt-32" onSubmit={saveProfile}>
        <h3>Profile</h3>
        <label className="field"><span>Name</span><input className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} /></label>
        {user.role === 'creator' && (
          <label className="field"><span>Bio</span><textarea className="textarea" rows={3} value={bio} onChange={(e) => setBio(e.target.value)} maxLength={280} placeholder="Shown on your public creator profile" /><span className="small muted">{bio.length}/280</span></label>
        )}
        {profileErr && <span className="error" role="alert">{profileErr}</span>}
        <div><button className="btn primary" type="submit">Save profile</button></div>
      </form>

      <div className="card pad row between gap-16 mt-24">
        <div><h3>Appearance</h3><p className="small muted">Currently using the {theme} theme.</p></div>
        <button className="btn" onClick={toggleTheme}><Icon name={theme === 'dark' ? 'sun' : 'moon'} size={16} />Switch to {theme === 'dark' ? 'light' : 'dark'}</button>
      </div>

      <form className="card pad stack gap-16 mt-24" onSubmit={savePassword}>
        <h3>Change password</h3>
        <label className="field"><span>Current password</span><input className="input" type="password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} /></label>
        <label className="field"><span>New password</span><input className="input" type="password" autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} /><span className="small muted">At least 8 characters.</span></label>
        {pwErr && <span className="error" role="alert">{pwErr}</span>}
        <div><button className="btn primary" type="submit" disabled={!pw.current || !pw.next}>Update password</button></div>
      </form>

      <div className="card pad stack gap-16 mt-24 danger-zone">
        <h3>Delete account</h3>
        <p className="small muted">This removes your account{user.role === 'creator' ? ', your listings, bundles and discount codes' : ' and saved items'}. This cannot be undone.</p>
        {!confirmDel ? (
          <div><button className="btn danger" onClick={() => setConfirmDel(true)}><Icon name="trash" size={15} />Delete my account</button></div>
        ) : (
          <form className="stack gap-12" onSubmit={remove}>
            <label className="field"><span>Enter your password to confirm</span><input className="input" type="password" value={delPw} onChange={(e) => setDelPw(e.target.value)} autoComplete="current-password" /></label>
            {delErr && <span className="error" role="alert">{delErr}</span>}
            <div className="row gap-8"><button className="btn danger" type="submit" disabled={!delPw}>Permanently delete</button><button className="btn" type="button" onClick={() => { setConfirmDel(false); setDelErr('') }}>Cancel</button></div>
          </form>
        )}
      </div>
    </div>
  )
}
