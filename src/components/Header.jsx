import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useStore } from '../lib/store'
import { useTheme } from '../lib/theme'
import { useToast } from '../lib/toast'
import { openPalette } from './CommandPalette'
import Icon from './Icons'
import Notifications from './Notifications'
import ProfileMenu from './ProfileMenu'
import { BRAND } from '../brand'

function Tools() {
  const { user } = useStore()
  const [theme, toggle] = useTheme()
  return (
    <div className="tools">
      <button className="icon-btn" aria-label="Search" onClick={openPalette}><Icon name="search" size={18} /></button>
      <button className="icon-btn" aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} aria-pressed={theme === 'dark'} onClick={toggle}>
        <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={18} />
      </button>
      {user && <Notifications />}
    </div>
  )
}

export default function Header() {
  const { user, logout } = useStore()
  const navigate = useNavigate()
  const toast = useToast()
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => { setOpen(false) }, [pathname])
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])

  const signOut = () => {
    setOpen(false)
    navigate('/')
    logout()
    toast('You have been logged out.')
  }

  return (
    <header className="header" data-scrolled={scrolled}>
      <div className="container header-inner">
        <Link to="/" className="logo"><span className="logo-mark">{BRAND.mark}</span>{BRAND.name}</Link>
        <div className="tools-mobile"><Tools /></div>
        <button className="menu-toggle" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="site-menu" onClick={() => setOpen((o) => !o)}>
          <span /><span /><span />
        </button>
        <div id="site-menu" className="menu" data-open={open}>
          <nav className="nav" aria-label="Primary">
            <NavLink to="/" end>Home</NavLink>
            <NavLink to="/marketplace">Marketplace</NavLink>
            <NavLink to="/creators">Creators</NavLink>
            <NavLink to="/ask" className="nav-ai"><Icon name="sparkle" size={14} />Ask</NavLink>
          </nav>
          {user && <div className="pm-inline"><ProfileMenu inline onSignOut={signOut} /></div>}
          <div className="account" data-user={!!user}>
            <button className="cmdk" onClick={openPalette} aria-label="Search or ask (Command K)"><Icon name="sparkle" size={15} />Search or ask<span className="kbd">⌘K</span></button>
            <div className="tools-desktop"><Tools /></div>
            <span className="account-sep" aria-hidden="true" />
            {user ? (
              <div className="pm-desktop"><ProfileMenu onSignOut={signOut} /></div>
            ) : (
              <>
                <Link className="btn sm quiet" to="/login">Log in</Link>
                <Link className="btn sm primary" to="/signup">Sign up</Link>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}
