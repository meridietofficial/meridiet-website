import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { decodeId } from '../utils/dietitianUrl'
import dietitianApi from '../api/dietitian'
import type { DietitianCard } from '../api/dietitian'
import appointmentApi from '../api/appointment'
import { useAuth } from '../context/AuthContext'
import AuthModal from '../components/AuthModal'
import SEO from '../components/SEO'
import { loadRazorpay } from '../utils/loadRazorpay'

function getInitials(name: string) {
  return name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
}

function genderIcon(gender: string) {
  const g = gender.toLowerCase().trim()
  if (g === 'female' || g === 'f') return 'fa-venus'
  if (g === 'male' || g === 'm') return 'fa-mars'
  return 'fa-venus-mars'
}

function fmtTime(t: string) {
  const [h, m] = t.split(':').map(Number)
  const ampm = h >= 12 ? 'PM' : 'AM'
  const hr = h % 12 || 12
  return `${hr}:${String(m).padStart(2, '0')} ${ampm}`
}

function toMins(t: string) {
  const [h, m] = t.split(':').map(Number)
  return h * 60 + m
}

function expandSlots(ranges: string[]): { start: string; end: string }[] {
  const SLOT_STEP = 30
  const pad = (n: number) => String(n).padStart(2, '0')
  const fmt = (mins: number) => `${pad(Math.floor(mins / 60))}:${pad(mins % 60)}`
  const out: { start: string; end: string }[] = []
  for (const r of ranges) {
    const [s, e] = r.split('-')
    if (!s || !e) continue
    let cur = toMins(s)
    const end = toMins(e)
    while (cur + SLOT_STEP <= end) {
      out.push({ start: fmt(cur), end: fmt(cur + SLOT_STEP) })
      cur += SLOT_STEP
    }
  }
  return out
}


function getTodayISO() {
  const n = new Date()
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`
}

// A slot is past if its start time has already passed today (or the date is in the past)
function isSlotPast(slotStart: string, dateISO: string): boolean {
  const today = getTodayISO()
  if (dateISO < today) return true
  if (dateISO > today) return false
  const nowM = new Date().getHours() * 60 + new Date().getMinutes()
  return toMins(slotStart) < nowM
}

const Skeleton = () => (
  <main className="dp-page">
    <div className="container">
      <div className="dp-sk-back" />
      <div className="dp-layout">
        <div className="dp-left">
          <div className="dp-profile-card dp-sk-card">
            <div className="dp-sk dp-sk-avatar" />
            <div className="dp-sk-info">
              <div className="dp-sk dp-sk-line dp-sk-line--xl" />
              <div className="dp-sk dp-sk-line dp-sk-line--lg" />
              <div className="dp-sk dp-sk-line dp-sk-line--md" />
            </div>
          </div>
          {['About', 'Specializations', 'Languages'].map(s => (
            <div key={s} className="dp-section">
              <div className="dp-sk dp-sk-line dp-sk-line--sm" style={{ marginBottom: 12 }} />
              <div className="dp-sk dp-sk-line dp-sk-line--xl" />
              <div className="dp-sk dp-sk-line dp-sk-line--lg" style={{ marginTop: 8 }} />
            </div>
          ))}
        </div>
        <aside className="dp-right">
          <div className="dp-booking-card">
            <div className="dp-sk dp-sk-line dp-sk-line--md" style={{ marginBottom: 12 }} />
            <div className="dp-sk dp-sk-line dp-sk-line--xl" />
            <div className="dp-sk dp-sk-btn" style={{ marginTop: 24 }} />
          </div>
        </aside>
      </div>
    </div>
  </main>
)

const FALLBACK_FEE = 2499

export default function DietitianProfile() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()

  const [d, setD] = useState<DietitianCard | null>(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [selectedDate, setSelectedDate] = useState(0)
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null)
  const [fee, setFee] = useState(FALLBACK_FEE)

  const [consultMode, setConsultMode] = useState<'online' | 'offline'>('online')
  const [showAuthGate, setShowAuthGate] = useState(false)
  const [pendingBook, setPendingBook] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [bookingError, setBookingError] = useState('')
  const [bookingDone, setBookingDone] = useState(false)
  const [confirmedLabel, setConfirmedLabel] = useState('')

  type Review = { rating: number; review: string | null; reviewed_at: string; reviewer_name: string }
  const [reviews, setReviews] = useState<Review[]>([])

  useEffect(() => {
    const numericId = id ? decodeId(id) : null
    if (!numericId) { setNotFound(true); setLoading(false); return }
    dietitianApi.getDietitianById(numericId)
      .then(data => { setD(data); setLoading(false) })
      .catch(() => { setNotFound(true); setLoading(false) })
    dietitianApi.getDietitianReviews(numericId)
      .then(data => setReviews(data))
      .catch(() => {})
  }, [id])

  // Only fetch the platform fallback fee when this dietitian has no fee of their own
  useEffect(() => {
    if (!d || (d.appointment_fee != null && d.appointment_fee > 0)) return
    dietitianApi.getConsultationFee()
      .then(amount => { if (amount > 0) setFee(amount) })
      .catch(() => {})
  }, [d])

  const handleBook = async (currentD: DietitianCard, date: typeof currentD.available_dates[0], slot: string) => {
    if (!user) { setShowAuthGate(true); return }
    setSubmitting(true)
    setBookingError('')
    const consultFee = (currentD.appointment_fee != null && currentD.appointment_fee > 0) ? currentD.appointment_fee : fee
    try {
      const expanded = expandSlots(date.slots)
      const slotObj = expanded.find(s => s.start === slot)
      const order = await appointmentApi.createOrder({
        dietitian_id: currentD.id,
        appointment_date: date.date,
        slot,
        name: user.full_name ?? '',
        email: user.email || undefined,
        phone: user.phone_number || undefined,
        session_type: consultMode === 'offline' ? 'in_person' : 'video_call',
        fee: consultFee,
      })
      await loadRazorpay()
      const rzp = new window.Razorpay({
        key: order.key_id,
        amount: (order.final_amount ?? order.amount) * 100,
        currency: order.currency ?? 'INR',
        order_id: order.order_id,
        name: 'MeriDiet',
        description: `Consultation with ${currentD.full_name}`,
        image: '/logo.png',
        prefill: { name: user.full_name ?? '', email: user.email ?? '', contact: user.phone_number ?? '' },
        theme: { color: '#006B28' },
        handler: async (rzpRes) => {
          try {
            const result = await appointmentApi.verify({
              razorpay_order_id: rzpRes.razorpay_order_id,
              razorpay_payment_id: rzpRes.razorpay_payment_id,
              razorpay_signature: rzpRes.razorpay_signature,
            })
            const slotDisplay = slotObj
              ? `${fmtTime(result.slot)} – ${fmtTime(slotObj.end)}`
              : fmtTime(result.slot)
            setConfirmedLabel(`${shortDateStr(result.appointment_date)} · ${slotDisplay}`)
            setBookingDone(true)
          } catch {
            setBookingError('Payment received but confirmation failed. Please contact support.')
          } finally {
            setSubmitting(false)
          }
        },
        modal: {
          ondismiss: async () => {
            try { await appointmentApi.failed(order.order_id) } catch {}
            setBookingError('Payment cancelled — your slot is still available, try again anytime.')
            setSubmitting(false)
          },
        },
      })
      rzp.open()
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message ?? ''
      setBookingError(
        msg.toLowerCase().includes('already booked')
          ? 'This slot was just taken. Please pick another time.'
          : 'Failed to initiate payment. Please try again.'
      )
      setSubmitting(false)
    }
  }

  // After login completes, auto-trigger booking
  useEffect(() => {
    if (pendingBook && user && d) {
      const date = d.available_dates[selectedDate]
      if (date && selectedSlot) {
        setPendingBook(false)
        handleBook(d, date, selectedSlot)
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, pendingBook])

  if (loading) return <Skeleton />

  if (notFound || !d) {
    return (
      <main className="dp-page">
        <SEO noIndex={true} title="Dietitian Profile" description="Dietitian profile — private area." />
        <div className="container dp-not-found">
          <p>Dietitian not found.</p>
          <button className="dp-back-btn" onClick={() => navigate('/consult-dietitian')}>← Back to Dietitians</button>
        </div>
      </main>
    )
  }

  const isVerified = d.is_verified === true || d.is_verified === 1
  const availDates = d.available_dates ?? []
  const currentDate = availDates[selectedDate]
  const slots = expandSlots(currentDate?.slots ?? [])
  const selectedSlotObj = slots.find(s => s.start === selectedSlot)

  function parseDateParts(iso: string) {
    // Always parse from the date portion (YYYY-MM-DD) to avoid timezone shifts
    const datePart = iso.slice(0, 10)
    const [y, m, d] = datePart.split('-').map(Number)
    const dt = new Date(y, m - 1, d)
    return { day: dt.getDate(), month: dt.toLocaleDateString('en-IN', { month: 'short' }) }
  }
  function shortDateStr(iso: string) {
    const { day, month } = parseDateParts(iso)
    return `${day} ${month}`
  }

  const specs     = d.specialization?.slice(0, 3).join(', ')
  const location  = [d.city, d.state].filter(Boolean).join(', ')
  const consultFee = (d.appointment_fee != null && d.appointment_fee > 0) ? d.appointment_fee : fee

  const pageTitle = [
    d.full_name,
    d.title,
    d.city ? `in ${d.city}` : '',
  ].filter(Boolean).join(' – ')

  const pageDesc = [
    `Book a consultation with ${d.full_name}, a verified ${d.title} on MeriDiet.`,
    specs ? `Specializes in ${specs}.` : '',
    d.experience ? `${d.experience} years of experience.` : '',
    location ? `Based in ${location}.` : '',
    consultFee ? `Consultation fee ₹${consultFee.toLocaleString('en-IN')}.` : '',
  ].filter(Boolean).join(' ').slice(0, 160)

  const nameSlug     = d.full_name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  const canonicalPath = `/dietitian/${id}/${nameSlug}`
  const profileUrl   = `https://meridiet.com${canonicalPath}`

  const profileJsonLd = {
    '@context': 'https://schema.org',
    '@type': ['Person', 'Physician'],
    name: d.full_name,
    jobTitle: d.title,
    description: d.about ?? undefined,
    image: d.avatar_url ?? undefined,
    url: profileUrl,
    worksFor: { '@type': 'Organization', name: 'MeriDiet', url: 'https://meridiet.com' },
    address: d.city ? {
      '@type': 'PostalAddress',
      addressLocality: d.city,
      addressRegion: d.state ?? undefined,
      addressCountry: 'IN',
    } : undefined,
    knowsAbout: d.specialization?.length ? d.specialization : undefined,
    ...(d.rating > 0 && d.reviews > 0 ? {
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: d.rating.toFixed(1),
        reviewCount: d.reviews,
        bestRating: '5',
        worstRating: '1',
      },
    } : {}),
    ...(consultFee ? {
      offers: {
        '@type': 'Offer',
        name: 'Online Dietitian Consultation',
        priceCurrency: 'INR',
        price: String(consultFee),
        availability: 'https://schema.org/InStock',
        url: profileUrl,
      },
    } : {}),
  }

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://meridiet.com/' },
      { '@type': 'ListItem', position: 2, name: 'Consult a Dietitian', item: 'https://meridiet.com/consult-dietitian' },
      { '@type': 'ListItem', position: 3, name: d.full_name, item: profileUrl },
    ],
  }

  return (
    <>
    <SEO
      title={pageTitle}
      description={pageDesc}
      canonical={canonicalPath}
      ogImage={d.avatar_url ?? undefined}
      ogImageAlt={`${d.full_name} – ${d.title} on MeriDiet`}
      jsonLd={[profileJsonLd, breadcrumbJsonLd]}
    />
    {bookingDone && (
      <div className="cm-backdrop">
        <div className="cm-dialog cm-dialog--success" role="dialog" aria-modal="true">
          <div className="cm-success">
            <div className="cm-success-check">✓</div>
            <h3 className="cm-success-title">Appointment Confirmed!</h3>
            <p className="cm-success-text">
              Your consultation with <strong>{d.full_name}</strong>
              {confirmedLabel ? <> for <strong>{confirmedLabel}</strong></> : ''} is confirmed.
              You'll receive a confirmation shortly.
            </p>
            <button className="cm-primary-btn" onClick={() => { setBookingDone(false); setSelectedSlot(null) }}>Done</button>
          </div>
        </div>
      </div>
    )}
    <main className="dp-page">
      <div className="container">

        <button className="dp-back-btn" onClick={() => navigate('/consult-dietitian')}>
          ← Back to Dietitians
        </button>

        <div className="dp-layout">

          {/* ── Left column ── */}
          <div className="dp-left">

            {/* Profile header card */}
            <div className="dp-profile-card">
              <div className="dp-profile-top">
                <div className="dp-avatar">
                  {d.avatar_url
                    ? <img src={d.avatar_url} alt={d.full_name} />
                    : <span className="dp-initials">{getInitials(d.full_name)}</span>
                  }
                </div>
                <div className="dp-header-info">
                  <div className="dp-name-row">
                    <h1 className="dp-name">
                      {d.full_name}
                      {isVerified && <span className="dp-verified">✓</span>}
                    </h1>
                    <span className={`cd-avail-badge ${d.availability === 'online' ? 'ds-avail--online' : 'ds-avail--offline'}`}>
                      {d.availability === 'online' ? 'Available Online' : 'Available Offline'}
                    </span>
                  </div>
                  <p className="dp-profile-title">{d.title}</p>
                  {d.rating > 0 && (
                    <div className="dp-rating-row">
                      <span className="dp-stars">
                        {'★'.repeat(Math.round(d.rating))}{'☆'.repeat(5 - Math.round(d.rating))}
                      </span>
                      <span className="dp-rating-num">{d.rating.toFixed(1)}</span>
                      {d.reviews > 0 && <span className="dp-rating-count">({d.reviews} reviews)</span>}
                    </div>
                  )}
                </div>
              </div>
              <div className="dp-stats-top-line" />
              <div className="dp-quick-stats">
                <div className="dp-stat">
                  <i className="fa-regular fa-clock dp-stat-icon" />
                  <div>
                    <p className="dp-stat-val">{d.experience ?? '—'}</p>
                    <p className="dp-stat-label">Experience</p>
                  </div>
                </div>
                <div className="dp-stat-divider" />
                <div className="dp-stat">
                  <i className="fa-solid fa-location-dot dp-stat-icon" />
                  <div>
                    <p className="dp-stat-val">
                      {d.city ?? d.location?.split(',')[0] ?? '—'}
                      {(d.state ?? '') && `, ${d.state}`}
                    </p>
                  </div>
                </div>
                {d.gender && (
                  <>
                    <div className="dp-stat-divider" />
                    <div className="dp-stat">
                      <i className={`fa-solid ${genderIcon(d.gender)} dp-stat-icon`} />
                      <div>
                        <p className="dp-stat-val">{d.gender}</p>
                      </div>
                    </div>
                  </>
                )}
                {(d.consultations ?? 0) > 0 && (
                  <>
                    <div className="dp-stat-divider" />
                    <div className="dp-stat">
                      <i className="fa-solid fa-stethoscope dp-stat-icon" />
                      <div>
                        <p className="dp-stat-val">{d.consultations}+</p>
                        <p className="dp-stat-label">Consultations</p>
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Clinic Address — inside the profile card */}
              {d.clinic_address && (
                <>
                  <div className="dp-stats-top-line" style={{ marginTop: 10 }} />
                  <div className="dp-clinic-addr">
                    <i className="fa-solid fa-hospital-user dp-clinic-icon" />
                    <p className="dp-clinic-text">
                      <span className="dp-clinic-label">Clinic Address : </span>{' '}
                      {[d.clinic_address, d.city, d.state].filter(Boolean).join(', ')}
                      {d.clinic_pincode && <span className="dp-clinic-pin"> — {d.clinic_pincode}</span>}
                    </p>
                  </div>
                </>
              )}
            </div>

            {/* About */}
            {d.about && (
              <div className="dp-section dp-about-section">
                <div className="dp-about-content">
                  <h2 className="dp-section-title dp-about-title">About the <span className="dp-about-title-accent">Dietitian</span></h2>
                  <p className="dp-about-text">{d.about}</p>
                </div>
                <img src="/salad-bowl-outline.png" alt="" className="dp-about-img" aria-hidden="true" />
              </div>
            )}

            {/* Why Choose MeriDiet */}
            <div className="dp-section dp-why-section">
              <h2 className="dp-section-title dp-why-title">Why Choose <span className="dp-about-title-accent">MeriDiet?</span></h2>
              <div className="dp-why-grid">
                {[
                  { icon: 'fa-shield-halved', title: 'Verified Dietitians', desc: 'Connect with qualified nutrition professionals you can trust.' },
                  { icon: 'fa-user',          title: 'Personalised Approach', desc: 'Guidance based on your goals, lifestyle and food preferences.' },
                  { icon: 'fa-calendar-check',title: 'Easy Online Consultation', desc: 'Book a consultation at a time that\'s convenient for you.' },
                  { icon: 'fa-seedling',      title: 'Practical & Sustainable', desc: 'Get realistic nutrition guidance that fits into your everyday life.' },
                ].map(item => (
                  <div key={item.title} className="dp-why-card">
                    <i className={`fa-solid ${item.icon} dp-why-icon`} />
                    <div>
                      <p className="dp-why-card-title">{item.title}</p>
                      <p className="dp-why-card-desc">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* What You Get */}
            <div className="dp-section dp-get-section">
              <h2 className="dp-section-title dp-why-title">What You Get With The <span className="dp-about-title-accent">Consultation</span></h2>
              <div className="dp-get-row">
                {[
                  { icon: 'fa-bullseye',       label: 'Understand', bold: 'Your Goals' },
                  { icon: 'fa-user',           label: 'Personalised', bold: 'Guidance' },
                  { icon: 'fa-bowl-food',      label: 'Practical Nutrition', bold: 'Advice' },
                  { icon: 'fa-message',        label: 'Your Questions', bold: 'Answered' },
                  { icon: 'fa-clipboard-list', label: 'Clear Next', bold: 'Steps' },
                ].map(item => (
                  <div key={item.bold} className="dp-get-item">
                    <i className={`fa-solid ${item.icon} dp-get-icon`} />
                    <div>
                      <p className="dp-get-label">{item.label}</p>
                      <p className="dp-get-bold">{item.bold}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* CTA Banner */}
            <div className="dp-cta-banner">
              <img src="/hero-leaf.png" alt="" className="dp-cta-leaf" aria-hidden="true" />
              <div className="dp-cta-text">
                <p className="dp-cta-heading">Ready to take the first step towards better nutrition?</p>
                <p className="dp-cta-sub">Book a consultation with our expert dietitians and get guidance tailored just for you.</p>
              </div>
              <button className="dp-cta-btn" onClick={() => document.querySelector('.dp-booking-card')?.scrollIntoView({ behavior: 'smooth' })}>
                Book My Consultation →
              </button>
            </div>

            {/* Specializations */}
            {d.specialization?.length > 0 && (
              <div className="dp-section">
                <h2 className="dp-section-title">Specializations</h2>
                <div className="dp-tags">
                  {d.specialization.map(s => (
                    <span key={s} className="cd-tag dp-tag">{s}</span>
                  ))}
                </div>
              </div>
            )}

            {/* Services */}
            {(d.services?.length ?? 0) > 0 && (
              <div className="dp-section">
                <h2 className="dp-section-title">Services Offered</h2>
                <div className="dp-services">
                  {d.services!.map(s => (
                    <div key={s} className="dp-service-item">
                      <span className="dp-service-dot" />
                      {s}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Languages */}
            {d.languages?.length > 0 && (
              <div className="dp-section">
                <h2 className="dp-section-title">Languages</h2>
                <div className="dp-tags">
                  {d.languages.map(l => (
                    <span key={l} className="dp-lang-chip">{l}</span>
                  ))}
                </div>
              </div>
            )}

            {/* Education */}
            {(d.education?.length ?? 0) > 0 && (
              <div className="dp-section">
                <h2 className="dp-section-title">Education</h2>
                <div className="dp-edu-list">
                  {d.education!.map((e, i) => (
                    <div key={i} className="dp-edu-item">
                      <div className="dp-edu-icon">🎓</div>
                      <div className="dp-edu-info">
                        <p className="dp-edu-degree">{e.degree}</p>
                        <p className="dp-edu-institute">{e.institute}</p>
                        {e.year && <p className="dp-edu-year">Class of {e.year}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Awards */}
            {(d.awards?.length ?? 0) > 0 && (
              <div className="dp-section">
                <h2 className="dp-section-title">Awards & Recognition</h2>
                <div className="dp-edu-list">
                  {d.awards!.map((a, i) => (
                    <div key={i} className="dp-edu-item">
                      <div className="dp-edu-icon">🏆</div>
                      <div className="dp-edu-info">
                        <p className="dp-edu-degree">{a.title}</p>
                        {a.organization && <p className="dp-edu-institute">{a.organization}</p>}
                        {a.year && <p className="dp-edu-year">{a.year}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Ratings & Reviews */}
            {reviews.length > 0 && (
              <div className="dp-section">
                <h2 className="dp-section-title">Ratings &amp; Reviews</h2>
                <div className="dp-reviews-avg-row">
                  <span className="dp-reviews-big-num">{(reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)}</span>
                  <div>
                    <div className="dp-stars">
                      {'★'.repeat(Math.round(reviews.reduce((s, r) => s + r.rating, 0) / reviews.length))}
                      {'☆'.repeat(5 - Math.round(reviews.reduce((s, r) => s + r.rating, 0) / reviews.length))}
                    </div>
                    <span className="dp-rating-count">{reviews.length} {reviews.length === 1 ? 'review' : 'reviews'}</span>
                  </div>
                </div>
                <div className="dp-reviews">
                  {reviews.map((r, i) => (
                    <div key={i} className="dp-review-card">
                      <div className="dp-review-top">
                        <div className="dp-reviewer-avatar">{r.reviewer_name.slice(0, 1).toUpperCase()}</div>
                        <div>
                          <p className="dp-reviewer-name">{r.reviewer_name}</p>
                          <div className="dp-review-stars">{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</div>
                        </div>
                        <span className="dp-review-date">
                          {new Date(r.reviewed_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </span>
                      </div>
                      {r.review && <p className="dp-review-comment">{r.review}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}

          </div>

          {/* ── Right sticky column ── */}
          <aside className="dp-right">
            <div className="dp-booking-card">

              {/* Mode toggle — only when clinic exists */}
              {d.clinic_address && (
                <div className="dp-mode-tabs">
                  <button
                    className={`dp-mode-tab${consultMode === 'online' ? ' dp-mode-tab--active' : ''}`}
                    onClick={() => setConsultMode('online')}
                  >
                    <i className="fa-solid fa-video" /> Online
                  </button>
                  <button
                    className={`dp-mode-tab${consultMode === 'offline' ? ' dp-mode-tab--active dp-mode-tab--clinic' : ''}`}
                    onClick={() => setConsultMode('offline')}
                  >
                    <i className="fa-solid fa-hospital-user" /> In-Clinic
                  </button>
                </div>
              )}

              {/* Clinic address note in offline mode */}
              {consultMode === 'offline' && d.clinic_address && (
                <div className="dp-clinic-note">
                  <i className="fa-solid fa-location-dot" />
                  <span>
                    {[d.clinic_address, d.city, d.state].filter(Boolean).join(', ')}
                    {d.clinic_pincode && ` — ${d.clinic_pincode}`}
                  </span>
                </div>
              )}

              {/* Fee */}
              {(d.appointment_fee ?? 0) > 0 && (
                <div className="dp-fee-row">
                  <div>
                    <p className="dp-fee-label">Consultation Fee</p>
                    <p className="dp-fee-amount">₹{d.appointment_fee!.toLocaleString('en-IN')}</p>
                  </div>
                  <span className="dp-fee-validity">Valid 30 days</span>
                </div>
              )}

              {/* Next available pill */}
              {d.next_available && (
                <div className="dp-next-avail">
                  <span className="dp-next-dot" />
                  <span>Next slot: <strong>{d.next_available.day}, {shortDateStr(d.next_available.date)}</strong></span>
                </div>
              )}

              {availDates.length > 0 ? (
                <>
                  {/* Step 1 — Date */}
                  <div className="dp-avail-step">
                    <div className="dp-avail-step-hd">
                      <span className="dp-avail-num">1</span>
                      <span className="dp-avail-title">Select a date</span>
                    </div>
                    <div className="dp-date-tabs">
                      {availDates.map((ad, i) => {
                        const { day: dayNum, month } = parseDateParts(ad.date)
                        return (
                          <button
                            key={ad.date}
                            className={`dp-date-tab${selectedDate === i ? ' dp-date-tab--active' : ''}`}
                            onClick={() => { setSelectedDate(i); setSelectedSlot(null) }}
                          >
                            <span className="dp-date-tab-day">{ad.day.slice(0, 3)}</span>
                            <span className="dp-date-tab-num">{dayNum}</span>
                            <span className="dp-date-tab-mon">{month}</span>
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  {/* Step 2 — Time slots */}
                  {slots.length > 0 && (
                    <div className="dp-avail-step">
                      <div className="dp-avail-step-hd">
                        <span className="dp-avail-num">2</span>
                        <span className="dp-avail-title">Pick a time <span className="dp-avail-sub">· 30 min each</span></span>
                      </div>
                      <div className="dp-slots">
                        {slots.map(s => {
                          const past = isSlotPast(s.start, currentDate?.date ?? '')
                          const booked = currentDate?.booked_slots?.includes(s.start) ?? false
                          const unavailable = past || booked
                          return (
                            <button
                              key={s.start}
                              className={`dp-slot${selectedSlot === s.start ? ' dp-slot--active' : ''}${past ? ' dp-slot--past' : ''}${booked ? ' dp-slot--booked' : ''}`}
                              onClick={() => !unavailable && setSelectedSlot(s.start)}
                              disabled={unavailable}
                            >
                              {fmtTime(s.start)}
                              {booked
                                ? <small className="dp-slot-booked-label">Booked</small>
                                : !past && <small className="dp-slot-avail-label">Available</small>
                              }
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  )}

                  {/* Selected summary */}
                  {selectedSlot && currentDate && (
                    <div className="dp-booking-summary">
                      <span className="dp-summary-check">✓</span>
                      <div>
                        <p className="dp-summary-date">{currentDate.day}, {shortDateStr(currentDate.date)}</p>
                        <p className="dp-summary-time">
                          {fmtTime(selectedSlot)}{selectedSlotObj ? ` – ${fmtTime(selectedSlotObj.end)}` : ''}
                        </p>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <p className="dp-no-avail">No availability published yet — our team will reach out to confirm a slot.</p>
              )}

              {bookingError && <p className="dp-booking-error">{bookingError}</p>}

              <button
                className={`dp-consult-btn${consultMode === 'offline' ? ' dp-consult-btn--clinic' : ''}`}
                disabled={submitting || (availDates.length > 0 && !selectedSlot)}
                onClick={() => {
                  if (!d || !currentDate || !selectedSlot) return
                  if (!user) { setShowAuthGate(true); return }
                  handleBook(d, currentDate, selectedSlot)
                }}
              >
                {submitting
                  ? 'Processing…'
                  : consultMode === 'offline'
                    ? <><i className="fa-solid fa-hospital-user" /> Book In-Clinic →</>
                    : 'Book Consultation →'
                }
              </button>

              <div className="dp-trust-mini">
                <span>🔒 Secure Payment</span>
                <span>↩ Easy Reschedule</span>
                <span>✓ Verified Expert</span>
              </div>
            </div>

            {/* Confidential box */}
            <div className="dp-confidential-box">
              <div className="dp-confidential-content">
                <div className="dp-confidential-header">
                  <i className="fa-solid fa-circle-check dp-confidential-check" />
                  <p className="dp-confidential-title">100% Confidential</p>
                </div>
                <p className="dp-confidential-desc">Your information is safe<br />and secure with us.</p>
              </div>
              <img src="/padlock-shield.svg" alt="" className="dp-confidential-svg" aria-hidden="true" />
            </div>
          </aside>

        </div>
      </div>

      {showAuthGate && (
        <AuthModal
          onClose={() => setShowAuthGate(false)}
          initialTab="login"
          initialUserType="user"
          onAuthSuccess={() => { setShowAuthGate(false); setPendingBook(true) }}
        />
      )}
    </main>
    </>
  )
}
