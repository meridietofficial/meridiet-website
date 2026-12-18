import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useLocation, Outlet, Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { ApiError } from '../api/client'
import gymOwnerApi, { gymOwnerRegistrationFeeApi, type GymOwnerProfile } from '../api/gymOwner'
import { loadRazorpay } from '../utils/loadRazorpay'

export type GymOwnerOutletContext = {
  profile: GymOwnerProfile | null
  profileLoading: boolean
  refreshProfile: () => void
}

const NAV_ITEMS = [
  { icon: 'fa-solid fa-table-columns', label: 'Dashboard',  route: '/gym-owner-dashboard' },
  { icon: 'fa-solid fa-bowl-food',     label: 'Diet Plans', route: '/gym-owner-diet-plans' },
  { icon: 'fa-solid fa-coins',         label: 'Credits',    route: '/gym-owner-credits' },
  { icon: 'fa-solid fa-dumbbell',      label: 'Profile',    route: '/gym-owner-profile' },
]

function formatDate(iso: string | null): string {
  if (!iso) return '—'
  try { return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) }
  catch { return iso }
}

export default function GymOwnerLayout() {
  const { user, token, clearAuth } = useAuth()
  const navigate = useNavigate()
  const { showToast } = useToast()
  const { pathname } = useLocation()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [profile, setProfile] = useState<GymOwnerProfile | null>(null)
  const [profileLoading, setProfileLoading] = useState(true)
  const fetchedRef = useRef(false)

  /* Subscription gate */
  const [subscriptionStatus, setSubscriptionStatus] = useState<string | null>(null)
  const [paymentPopupOpen, setPaymentPopupOpen] = useState(false)
  const [paymentLoading, setPaymentLoading] = useState(false)

  const fetchProfile = () => {
    setProfileLoading(true)
    gymOwnerApi.getProfile()
      .then(p => {
        setProfile(p)
        setSubscriptionStatus(p.subscription_status)
        if (p.subscription_status !== 'active') setPaymentPopupOpen(true)
      })
      .catch(() => {})
      .finally(() => setProfileLoading(false))
  }

  // Block Escape key + force popup open when subscription is unpaid
  useEffect(() => {
    if (subscriptionStatus === null || subscriptionStatus === 'active') return
    // Always keep popup open for unpaid/expired (re-open if state was tampered with)
    setPaymentPopupOpen(true)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopImmediatePropagation()
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [subscriptionStatus])

  useEffect(() => {
    if (fetchedRef.current) return
    fetchedRef.current = true
    fetchProfile()
  }, [])

  if (!token || !user || user.role !== 'gym_owner') {
    return <Navigate to="/" replace />
  }

  const activeNav = NAV_ITEMS
    .filter(i => pathname === i.route || pathname.startsWith(i.route + '/'))
    .sort((a, b) => b.route.length - a.route.length)[0]?.label ?? 'Dashboard'

  const handleNavClick = (route: string) => {
    if (route !== pathname) navigate(route)
    setSidebarOpen(false)
  }

  const handleLogout = () => { clearAuth(); navigate('/') }

  const firstName = user.full_name?.split(' ')[0] ?? 'Owner'
  const initials  = user.full_name
    ? user.full_name.split(' ').map((w: string) => w[0]).slice(0, 2).join('').toUpperCase()
    : 'G'

  async function handlePaySubscription() {
    setPaymentLoading(true)
    try {
      const orderData = await gymOwnerRegistrationFeeApi.createOrder()

      if ((orderData as unknown as { already_active?: boolean }).already_active) {
        const updated = await gymOwnerApi.getProfile()
        setProfile(updated)
        setSubscriptionStatus(updated.subscription_status)
        setPaymentPopupOpen(false)
        setPaymentLoading(false)
        showToast('Your subscription is already active!', 'success')
        return
      }

      const { order_id, amount, currency, key_id } = orderData
      setPaymentLoading(false)

      await loadRazorpay()
      let paymentSucceeded = false

      const rzp = new window.Razorpay({
        key:      key_id,
        order_id,
        amount:   amount * 100,
        currency,
        name:        'MeriDiet',
        description: 'Gym Dashboard Annual Access — ₹999/year',
        prefill: { name: profile?.full_name ?? user?.full_name ?? '', email: profile?.email ?? '' },
        theme: { color: '#16a34a' },
        handler: async (rzpRes: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
          paymentSucceeded = true
          try {
            await gymOwnerRegistrationFeeApi.verify({
              razorpay_order_id:   rzpRes.razorpay_order_id,
              razorpay_payment_id: rzpRes.razorpay_payment_id,
              razorpay_signature:  rzpRes.razorpay_signature,
            })
            setPaymentPopupOpen(false)
            const updated = await gymOwnerApi.getProfile()
            setProfile(updated)
            setSubscriptionStatus(updated.subscription_status)
            showToast('Payment successful! Your gym dashboard is now active.', 'success')
          } catch {
            showToast('Payment received but verification failed. Please contact support.', 'error')
          }
        },
        modal: {
          ondismiss: async () => {
            if (paymentSucceeded) return
            try { await gymOwnerRegistrationFeeApi.failed(order_id) } catch { /* silent */ }
          },
        },
      })
      rzp.open()
    } catch (err) {
      setPaymentLoading(false)
      const msg = err instanceof ApiError ? err.message : 'Something went wrong. Please try again.'
      showToast(msg, 'error')
    }
  }

  const isExpired = subscriptionStatus === 'expired'
  const isUnpaid  = subscriptionStatus === 'unpaid' || subscriptionStatus === null

  return (
    <div className="dd-root">

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div className="dd-sidebar-overlay" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={`dd-sidebar${sidebarOpen ? ' dd-sidebar--open' : ''}`}>
        <div className="dd-sidebar-logo">
          <button className="dd-sidebar-close" onClick={() => setSidebarOpen(false)} aria-label="Close menu">✕</button>
          <Link to="/gym-owner-dashboard" onClick={() => setSidebarOpen(false)}>
            <img src="/logo-header.png" alt="MeriDiet" className="dd-logo-img" />
          </Link>
          <p className="dd-logo-sub">Gym Dashboard</p>
        </div>

        {/* Credits chip */}
        {profile && (
          <div style={{ margin: '12px 16px 4px', background: 'rgba(22,163,74,0.08)', borderRadius: 10, padding: '10px 14px', display: 'flex', alignItems: 'center', gap: 10 }}>
            <i className="fa-solid fa-coins" style={{ color: '#16a34a', fontSize: 15 }} />
            <div>
              <p style={{ fontSize: 11, color: '#6b7280', margin: 0 }}>Plan Credits</p>
              <p style={{ fontSize: 16, fontWeight: 700, color: '#16a34a', margin: 0 }}>₹{profile.plan_credits.toLocaleString('en-IN')}</p>
            </div>
          </div>
        )}

        <div className="dd-sidebar-scroll">
          <nav className="dd-nav">
            {NAV_ITEMS.map(item => (
              <button
                key={item.label}
                className={`dd-nav-item${activeNav === item.label ? ' dd-nav-item--active' : ''}`}
                onClick={() => handleNavClick(item.route)}
              >
                <span className="dd-nav-icon"><i className={item.icon} /></span>
                <span className="dd-nav-label">{item.label}</span>
              </button>
            ))}
          </nav>

          <div className="dd-support-card">
            <div className="dd-support-card-header">
              <div className="dd-support-card-icon"><i className="fa-solid fa-headset" /></div>
              <div>
                <p className="dd-support-card-title">Need Help?</p>
                <p className="dd-support-card-sub">We're here for you</p>
              </div>
            </div>
            <p className="dd-support-phone">+91 960 960 6009</p>
            <div className="dd-support-card-actions">
              <a href="tel:+919609606009" className="dd-support-btn dd-support-btn--call">
                <i className="fa-solid fa-phone" /> Call
              </a>
              <a href="https://wa.me/919609606009" target="_blank" rel="noopener noreferrer" className="dd-support-btn dd-support-btn--whatsapp">
                <i className="fa-brands fa-whatsapp" /> WhatsApp
              </a>
            </div>
          </div>
        </div>
      </aside>

      {/* Main */}
      <div className="dd-main">
        {/* Topbar */}
        <header className="dd-topbar">
          <div className="dd-topbar-left">
            <button className="dd-hamburger" onClick={() => setSidebarOpen(true)} aria-label="Open menu">
              <span /><span /><span />
            </button>
            <div className="dd-topbar-welcome">
              <p className="dd-welcome">Welcome back,</p>
              <h1 className="dd-welcome-name">{firstName} 👋</h1>
            </div>
          </div>
          <div className="dd-topbar-right">
            <div className="dd-user-chip">
              <div className="dd-user-avatar">{initials}</div>
              <span className="dd-user-name">{user.full_name ?? 'Gym Owner'}</span>
              <span className="dd-user-chevron">▾</span>
              <div className="dd-user-dropdown">
                <Link to="/gym-owner-profile" className="dd-dropdown-item">My Profile</Link>
                <button className="dd-dropdown-item" onClick={handleLogout}>Logout</button>
              </div>
            </div>
          </div>
        </header>

        {/* Subscription expired banner (non-blocking — full content still visible) */}
        {subscriptionStatus === 'expired' && !paymentPopupOpen && (
          <div style={{
            background: '#fef2f2',
            borderBottom: '1px solid #fecaca',
            padding: '12px 24px',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            flexWrap: 'wrap',
          }}>
            <i className="fa-solid fa-triangle-exclamation" style={{ color: '#dc2626', fontSize: 16 }} />
            <span style={{ flex: 1, fontSize: 14, color: '#7f1d1d' }}>
              Your gym dashboard subscription has expired. Renew to continue creating diet plans.
            </span>
            <button
              style={{ background: '#dc2626', color: '#fff', border: 'none', borderRadius: 8, padding: '7px 16px', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}
              onClick={() => setPaymentPopupOpen(true)}
            >
              Renew Now
            </button>
          </div>
        )}

        {/* Outlet — only rendered when subscription is active */}
        {subscriptionStatus === 'active' && (
          <Outlet context={{ profile, profileLoading, refreshProfile: fetchProfile } satisfies GymOwnerOutletContext} />
        )}
      </div>

      {/* ── Subscription payment modal ── */}
      {paymentPopupOpen && (
        <div className="dd-pay-backdrop">
          <div className="dd-pay-modal">
            {/* Allow closing only for expired (not for first-time unpaid — force them to pay) */}
            {isExpired && (
              <button className="dd-pay-close" onClick={() => setPaymentPopupOpen(false)} aria-label="Close">✕</button>
            )}

            <div className="dd-pay-header">
              <div className="dd-pay-icon">
                <i className={isExpired ? 'fa-solid fa-rotate-right' : 'fa-solid fa-dumbbell'} />
              </div>
              <h2 className="dd-pay-title">
                {isExpired ? 'Renew Your Subscription' : 'Activate Your Gym Dashboard'}
              </h2>
              <p className="dd-pay-subtitle">
                {isExpired
                  ? 'Your annual subscription has expired. Renew to restore full access.'
                  : 'Pay once to unlock your gym dashboard for one full year.'}
              </p>
            </div>

            <div className="dd-pay-price-section">
              <div className="dd-pay-price-box">
                <div className="dd-pay-price-now">
                  <span className="dd-pay-currency">₹</span>
                  <span className="dd-pay-amount">999</span>
                </div>
                <p style={{ color: '#6b7280', fontSize: 13, margin: '4px 0 0', textAlign: 'center' }}>per year</p>
              </div>
            </div>

            {isExpired && profile?.subscription_ends_at && (
              <p style={{ textAlign: 'center', fontSize: 13, color: '#dc2626', marginBottom: 12 }}>
                Expired on: {formatDate(profile.subscription_ends_at)}
              </p>
            )}

            <div className="dd-pay-features">
              <div className="dd-pay-feature">
                <i className="fa-solid fa-check-circle" />
                <span><strong>AI Diet Plan Generator</strong> — Create plans for all your gym members</span>
              </div>
              <div className="dd-pay-feature">
                <i className="fa-solid fa-check-circle" />
                <span><strong>White-label PDF Reports</strong> — Brand it as your own</span>
              </div>
              <div className="dd-pay-feature">
                <i className="fa-solid fa-check-circle" />
                <span><strong>Unlimited Clients</strong> — No restrictions on member count</span>
              </div>
              <div className="dd-pay-feature">
                <i className="fa-solid fa-check-circle" />
                <span><strong>Full Dashboard Access</strong> — All features for 365 days</span>
              </div>
            </div>

            <button
              className="dd-pay-btn"
              onClick={handlePaySubscription}
              disabled={paymentLoading}
            >
              {paymentLoading
                ? <><i className="fa-solid fa-spinner fa-spin" /> Creating order…</>
                : isExpired
                  ? 'Renew for ₹999 →'
                  : 'Activate for ₹999 →'
              }
            </button>

            {isUnpaid && (
              <button
                type="button"
                style={{ background: 'none', border: 'none', color: '#6b7280', fontSize: 12, cursor: 'pointer', marginTop: 8, textDecoration: 'underline' }}
                onClick={() => { clearAuth(); navigate('/') }}
              >
                Not now — log out
              </button>
            )}

            <p style={{ fontSize: 11, color: '#9ca3af', textAlign: 'center', marginTop: 10 }}>
              Secure payment via Razorpay · Auto-renewal reminder sent before expiry
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
