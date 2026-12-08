import { useEffect } from 'react'
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import Header from './components/Header'
import Icon from './components/Icons'
import Auth from './pages/Auth'
import Creators from './pages/Creators'
import Payouts from './pages/Payouts'
import BundleCheckout from './pages/BundleCheckout'
import Receipt from './pages/Receipt'
import Settings from './pages/Settings'
import Ask from './pages/Ask'
import CommandPalette from './components/CommandPalette'
import Home from './pages/Home'
import Marketplace from './pages/Marketplace'
import Listing from './pages/Listing'
import Checkout from './pages/Checkout'
import Read from './pages/Read'
import Library from './pages/Library'
import Studio from './pages/Studio'
import Editor from './pages/Editor'
import CreatorProfile from './pages/CreatorProfile'
import { useStore } from './lib/store'
import { BRAND } from './brand'

function NotFound() {
  return (
    <div className="container page">
      <div className="empty">
        <span className="empty-icon"><Icon name="search" size={22} /></span>
        <h3>Page not found</h3>
        <p className="muted mt-8">The page you are looking for does not exist.</p>
        <Link className="btn mt-24" to="/marketplace">Back to marketplace</Link>
      </div>
    </div>
  )
}

/** Sends guests to log in (and back again), and keeps creator tools to creator accounts. */
function RequireAuth({ role, children }) {
  const { user, logout } = useStore()
  const { pathname } = useLocation()
  const navigate = useNavigate()

  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(pathname)}`} replace />
  if (role && user.role !== role) {
    return (
      <div className="narrow page">
        <div className="empty">
          <span className="empty-icon"><Icon name="lock" size={22} /></span>
          <h3>This area is for creator accounts</h3>
          <p className="muted mt-8">You are signed in as a buyer. Create a creator account to publish and sell content.</p>
          <div className="row gap-12 wrap mt-24" style={{ justifyContent: 'center' }}>
            <Link className="btn" to="/marketplace">Back to marketplace</Link>
            <button
              className="btn primary"
              onClick={() => {
                logout()
                navigate('/signup?role=creator')
              }}
            >
              Sign up as a creator
            </button>
          </div>
        </div>
      </div>
    )
  }
  return children
}

export default function App() {
  const { pathname } = useLocation()
  const { reset } = useStore()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <Header />
      <CommandPalette />
      <main id="main" tabIndex={-1} key={pathname} className="page-enter">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/marketplace" element={<Marketplace />} />
          <Route path="/ask" element={<Ask />} />
          <Route path="/login" element={<Auth key="login" mode="login" />} />
          <Route path="/signup" element={<Auth key="signup" mode="signup" />} />
          <Route path="/creators" element={<Creators />} />
          <Route path="/creator/:id" element={<CreatorProfile />} />
          <Route path="/l/:id" element={<Listing />} />
          <Route path="/l/:id/checkout" element={<Checkout />} />
          <Route path="/read/:id" element={<RequireAuth><Read /></RequireAuth>} />
          <Route path="/bundle/:id" element={<BundleCheckout />} />
          <Route path="/receipt/:id" element={<RequireAuth><Receipt /></RequireAuth>} />
          <Route path="/settings" element={<RequireAuth><Settings /></RequireAuth>} />
          <Route path="/library" element={<RequireAuth><Library /></RequireAuth>} />
          <Route path="/studio" element={<RequireAuth role="creator"><Studio /></RequireAuth>} />
          <Route path="/studio/payouts" element={<RequireAuth role="creator"><Payouts /></RequireAuth>} />
          <Route path="/studio/new" element={<RequireAuth role="creator"><Editor /></RequireAuth>} />
          <Route path="/studio/:id" element={<RequireAuth role="creator"><Editor /></RequireAuth>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <footer className="footer">
        <div className="container footer-grid">
          <div className="footer-brand">
            <Link to="/" className="logo"><span className="logo-mark">{BRAND.mark}</span>{BRAND.name}</Link>
            <p>A marketplace for text, links, audio, video and files. Creators set the price, buyers unlock instantly.</p>
          </div>
          <div>
            <h4>Marketplace</h4>
            <ul>
              <li><Link to="/marketplace">Browse content</Link></li>
              <li><Link to="/creators">Creators</Link></li>
              <li><Link to="/library">Your library</Link></li>
              <li><Link to="/signup">Create an account</Link></li>
            </ul>
          </div>
          <div>
            <h4>Creators</h4>
            <ul>
              <li><Link to="/studio/new">Start selling</Link></li>
              <li><Link to="/studio">Studio</Link></li>
              <li><Link to="/signup">Become a creator</Link></li>
            </ul>
          </div>
          <div>
            <h4>Platform</h4>
            <ul>
              <li><span>10% platform fee</span></li>
              <li><span>Secure access control</span></li>
              <li><button className="link" onClick={reset}>Reset demo data</button></li>
            </ul>
          </div>
        </div>
        <div className="footer-bottom">
          <div className="container">
            <span>© {new Date().getFullYear()} {BRAND.name}. Prototype: accounts and payments are simulated.</span>
            <span>Built with React</span>
          </div>
        </div>
      </footer>
    </>
  )
}
