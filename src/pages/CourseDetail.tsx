import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import SEO from '../components/SEO'
import courseApi, { type CourseItem } from '../api/course'
import { loadRazorpay } from '../utils/loadRazorpay'
import { useAuth } from '../context/AuthContext'
import { trackViewContent, trackInitiateCheckout, trackPurchase } from '../utils/analytics'
import { getYouTubeId, youtubeThumbnail, youtubeEmbedUrl } from '../utils/youtube'

const fmtRupees = (n: number) => '₹' + n.toLocaleString('en-IN')

/* ─── Intro video ─────────────────────────────────────────────── */
function CourseVideo({ rawId }: { rawId: string }) {
  const [playing, setPlaying] = useState(false)
  const thumb    = youtubeThumbnail(rawId, 'max')
  const embedUrl = youtubeEmbedUrl(rawId)
  if (!thumb || !embedUrl) return null
  return (
    <div className="cdd-video" onClick={() => setPlaying(true)}>
      {playing ? (
        <iframe
          className="cdd-video-frame"
          src={embedUrl}
          title="Course Introduction"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      ) : (
        <>
          <img src={thumb} alt="Course Introduction" className="cdd-video-thumb" />
          <div className="cdd-video-overlay">
            <div className="cdd-play-btn"><i className="fa-solid fa-play" /></div>
            <p className="cdd-play-label">Watch Course Introduction</p>
          </div>
        </>
      )}
    </div>
  )
}

/* ─── Payment form ─────────────────────────────────────────────── */
type AppliedCoupon = { code: string; discount: number; finalAmount: number }

/* shared Razorpay launcher — called by both logged-in and guest flows */
async function launchRazorpay({
  course, enrollmentId, payPlan, couponApplied, emiFirst, emiInstallments,
  setStep, setError, setPaidData,
}: {
  course: CourseItem
  enrollmentId: number
  payPlan: 'full' | 'emi'
  couponApplied: AppliedCoupon | null
  emiFirst: number
  emiInstallments: number
  setStep: (s: 'form' | 'otp' | 'ready' | 'paying' | 'success' | 'failed') => void
  setError: (e: string) => void
  setPaidData: (d: { name: string; amount: number }) => void
}) {
  const orderRes = await courseApi.createOrder({
    enrollment_id: enrollmentId,
    coupon_code: payPlan === 'full' ? couponApplied?.code : undefined,
  })
  await loadRazorpay()
  trackInitiateCheckout({ value: payPlan === 'emi' ? emiFirst : (couponApplied?.finalAmount ?? course.fee), currency: 'INR', funnel_type: 'short_course' })
  setStep('paying')
  const rzp = new window.Razorpay({
    key: orderRes.data.key_id,
    order_id: orderRes.data.order_id,
    amount: orderRes.data.amount * 100,
    currency: 'INR',
    name: 'MeriDiet',
    description: course.title,
    prefill: { name: orderRes.data.name, email: orderRes.data.email, contact: orderRes.data.phone },
    theme: { color: '#16a34a' },
    handler: async (rzpRes: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
      try {
        const verifyRes = await courseApi.verifyPayment(rzpRes)
        trackPurchase({ value: verifyRes.data.amount_paid, currency: 'INR', funnel_type: 'short_course', transaction_id: rzpRes.razorpay_order_id, plan_name: verifyRes.data.payment_plan === 'emi' ? 'EMI' : 'Full' })
        setPaidData({ name: verifyRes.data.name, amount: verifyRes.data.amount_paid })
        setStep('success')
      } catch {
        setError('Payment verification failed. Please contact support.')
        setStep('ready')
      }
    },
    modal: {
      ondismiss: async () => {
        try { await courseApi.failedPayment({ razorpay_order_id: orderRes.data.order_id }) } catch { /* silent */ }
        setStep('failed')
      },
    },
  })
  rzp.open()
}

/* ── Logged-in flow: plan selector + optional coupon → Pay Now ── */
function LoggedInPayment({ course }: { course: CourseItem }) {
  const { user } = useAuth()
  const navigate  = useNavigate()
  const [payPlan,       setPayPlan]       = useState<'full' | 'emi'>('full')
  const [couponInput,   setCouponInput]   = useState('')
  const [couponApplied, setCouponApplied] = useState<AppliedCoupon | null>(null)
  const [couponLoading, setCouponLoading] = useState(false)
  const [couponError,   setCouponError]   = useState('')
  const [step,          setStep]          = useState<'form' | 'otp' | 'ready' | 'paying' | 'success' | 'failed'>('ready')
  const [loading,       setLoading]       = useState(false)
  const [error,         setError]         = useState('')
  const [paidData,      setPaidData]      = useState<{ name: string; amount: number } | null>(null)

  const emiInstallments = 3
  const emiFirst = Math.round(course.fee * 0.33)

  const applyCoupon = async () => {
    if (!couponInput.trim()) return
    setCouponError(''); setCouponApplied(null); setCouponLoading(true)
    try {
      const res = await courseApi.validateCoupon({ code: couponInput.trim(), amount: course.fee })
      setCouponApplied({ code: res.data.code, discount: res.data.discount_applied, finalAmount: res.data.final_amount })
    } catch (e: unknown) { setCouponError((e as Error).message || 'Invalid coupon code') }
    finally { setCouponLoading(false) }
  }
  const removeCoupon = () => { setCouponApplied(null); setCouponInput(''); setCouponError('') }

  const pay = async () => {
    setError(''); setLoading(true)
    try {
      const enrollRes = await courseApi.registerEnrollmentAuth({ course_id: course.id, payment_plan: payPlan })
      await launchRazorpay({ course, enrollmentId: enrollRes.data.id, payPlan, couponApplied, emiFirst, emiInstallments, setStep, setError, setPaidData })
    } catch (e: unknown) {
      setError((e as Error).message || 'Something went wrong. Please try again.')
    } finally { setLoading(false) }
  }

  if (step === 'success') return (
    <div className="cdd-form-state">
      <span className="cdd-form-state-icon">🎉</span>
      <h3>Payment Successful!</h3>
      <p>Welcome to <strong>{course.title}</strong>{paidData ? `, ${paidData.name}` : ''}! Check your email for details.</p>
      <Link to="/profile?tab=courses" className="cdd-btn-pay" style={{ display: 'block', textDecoration: 'none', textAlign: 'center', marginTop: 16 }}>View in My Courses →</Link>
    </div>
  )
  if (step === 'failed') return (
    <div className="cdd-form-state">
      <span className="cdd-form-state-icon">❌</span>
      <h3>Payment Not Completed</h3>
      <p>No amount was deducted. Please try again.</p>
      <button className="cdd-btn-pay" style={{ marginTop: 16 }} onClick={() => { setStep('ready'); setError('') }}>Try Again</button>
    </div>
  )
  if (step === 'paying') return (
    <div className="cdd-form-state">
      <span className="cdd-form-state-icon">⏳</span>
      <h3>Opening Payment…</h3>
      <p>Complete the payment in the Razorpay window.</p>
    </div>
  )

  return (
    <div className="cdd-form">
      {/* logged-in user info strip */}
      <div className="cdd-user-strip">
        <div className="cdd-user-avatar">{(user?.full_name ?? 'U')[0].toUpperCase()}</div>
        <div>
          <p className="cdd-user-name">{user?.full_name}</p>
          <p className="cdd-user-phone">{user?.phone_number}</p>
        </div>
        <button className="cdd-btn-link cdd-switch-acct" onClick={() => navigate('/login')}>Switch</button>
      </div>

      {!!course.emi_enabled && (
        <div className="cdd-plan-row">
          {(['full', 'emi'] as const).map(plan => (
            <button key={plan} type="button"
              className={`cdd-plan-opt${payPlan === plan ? ' active' : ''}`}
              onClick={() => { setPayPlan(plan); if (plan === 'emi') removeCoupon() }}>
              <span className="cdd-plan-opt-label">{plan === 'full' ? '💳 Full Payment' : '📅 Pay in EMI'}</span>
              <span className="cdd-plan-opt-price">{plan === 'full' ? fmtRupees(course.fee) : `${fmtRupees(emiFirst)}/mo`}</span>
            </button>
          ))}
        </div>
      )}

      {payPlan === 'full' && (
        <div className="cdd-coupon-wrap">
          <div className="cdd-otp-row">
            <input className="cdd-input" style={{ fontFamily: 'monospace', letterSpacing: 1, fontWeight: 600, textTransform: 'uppercase' }}
              value={couponInput} onChange={e => { setCouponInput(e.target.value.toUpperCase()); if (couponApplied) setCouponApplied(null); setCouponError('') }}
              placeholder="Coupon code (optional)" />
            <button type="button" className="cdd-btn-otp" onClick={applyCoupon} disabled={couponLoading || !couponInput.trim() || !!couponApplied}>
              {couponLoading ? '…' : couponApplied ? '✓' : 'Apply'}
            </button>
          </div>
          {couponApplied && (
            <div className="cdd-coupon-ok">
              <span>✓ {couponApplied.code} — save {fmtRupees(couponApplied.discount)}</span>
              <button type="button" onClick={removeCoupon} className="cdd-btn-remove">Remove</button>
            </div>
          )}
          {couponError && <p className="cdd-field-error">{couponError}</p>}
        </div>
      )}

      <div className="cdd-price-summary">
        {payPlan === 'emi' ? (
          <div className="cdd-summary-row cdd-summary-total">
            <span>Pay Now (Installment 1 of {emiInstallments})</span>
            <span>{fmtRupees(emiFirst)}</span>
          </div>
        ) : (
          <>
            <div className="cdd-summary-row"><span>Course Fee</span><span>{fmtRupees(course.fee)}</span></div>
            {couponApplied && (
              <>
                <div className="cdd-summary-row cdd-summary-disc"><span>Coupon ({couponApplied.code})</span><span>−{fmtRupees(couponApplied.discount)}</span></div>
                <div className="cdd-summary-row cdd-summary-total"><span>You Pay</span><span>{fmtRupees(couponApplied.finalAmount)}</span></div>
              </>
            )}
          </>
        )}
      </div>

      <button className="cdd-btn-pay" onClick={pay} disabled={loading}>
        {loading ? 'Please wait…' : `🔒 Pay ${fmtRupees(payPlan === 'emi' ? emiFirst : (couponApplied?.finalAmount ?? course.fee))} Securely`}
      </button>
      {error && <p className="cdd-field-error cdd-field-error--main">{error}</p>}
      <p className="cdd-secure-note">Powered by Razorpay · 100% secure</p>
    </div>
  )
}

/* ── Guest flow: name / email / phone → OTP → Pay ── */
function GuestPayment({ course }: { course: CourseItem }) {
  const navigate = useNavigate()
  const [name,  setName]  = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [otp,        setOtp]        = useState('')
  const [payPlan,    setPayPlan]    = useState<'full' | 'emi'>('full')
  const [step,       setStep]       = useState<'form' | 'otp' | 'ready' | 'paying' | 'success' | 'failed'>('form')
  const [loading,    setLoading]    = useState(false)
  const [otpSent,    setOtpSent]    = useState(false)
  const [otpLoading, setOtpLoading] = useState(false)
  const [error,      setError]      = useState('')
  const [paidData,   setPaidData]   = useState<{ name: string; amount: number } | null>(null)
  const [couponInput,    setCouponInput]    = useState('')
  const [couponApplied,  setCouponApplied]  = useState<AppliedCoupon | null>(null)
  const [couponLoading,  setCouponLoading]  = useState(false)
  const [couponError,    setCouponError]    = useState('')

  const emiInstallments = 3
  const emiFirst = Math.round(course.fee * 0.33)

  const sendOtp = async () => {
    if (phone.trim().length !== 10) { setError('Enter a valid 10-digit mobile number.'); return }
    setError(''); setOtpLoading(true)
    try { await courseApi.sendOtp({ phone: phone.trim() }); setOtpSent(true); setStep('otp') }
    catch (e: unknown) { setError((e as Error).message || 'Failed to send OTP.') }
    finally { setOtpLoading(false) }
  }

  const applyCoupon = async () => {
    if (!couponInput.trim()) return
    setCouponError(''); setCouponApplied(null); setCouponLoading(true)
    try {
      const res = await courseApi.validateCoupon({ code: couponInput.trim(), amount: course.fee })
      setCouponApplied({ code: res.data.code, discount: res.data.discount_applied, finalAmount: res.data.final_amount })
    } catch (e: unknown) { setCouponError((e as Error).message || 'Invalid coupon code') }
    finally { setCouponLoading(false) }
  }
  const removeCoupon = () => { setCouponApplied(null); setCouponInput(''); setCouponError('') }

  const submitPayment = async (e: React.FormEvent) => {
    e.preventDefault(); setError('')
    if (!otp.trim()) { setError('Please enter the OTP.'); return }
    setLoading(true)
    try {
      const enrollRes = await courseApi.registerEnrollment({
        name: name.trim(), email: email.trim(), phone: phone.trim(),
        otp: otp.trim(), course_id: course.id, payment_plan: payPlan,
      })
      await launchRazorpay({ course, enrollmentId: enrollRes.data.id, payPlan, couponApplied, emiFirst, emiInstallments, setStep, setError, setPaidData })
    } catch (e: unknown) {
      setError((e as Error).message || 'Something went wrong. Please try again.')
      setStep('otp')
    } finally { setLoading(false) }
  }

  if (step === 'success') return (
    <div className="cdd-form-state">
      <span className="cdd-form-state-icon">🎉</span>
      <h3>Payment Successful!</h3>
      <p>Welcome to <strong>{course.title}</strong>{paidData ? `, ${paidData.name}` : ''}! Check your email for details.</p>
      <Link to="/profile?tab=courses" className="cdd-btn-pay" style={{ display: 'block', textDecoration: 'none', textAlign: 'center', marginTop: 16 }}>View in My Courses →</Link>
    </div>
  )
  if (step === 'failed') return (
    <div className="cdd-form-state">
      <span className="cdd-form-state-icon">❌</span>
      <h3>Payment Not Completed</h3>
      <p>No amount was deducted. Please try again.</p>
      <button className="cdd-btn-pay" style={{ marginTop: 16 }} onClick={() => { setStep('otp'); setError('') }}>Try Again</button>
    </div>
  )
  if (step === 'paying') return (
    <div className="cdd-form-state">
      <span className="cdd-form-state-icon">⏳</span>
      <h3>Opening Payment…</h3>
      <p>Complete the payment in the Razorpay window.</p>
    </div>
  )

  return (
    <form className="cdd-form" onSubmit={submitPayment} noValidate>
      {/* login prompt */}
      <div className="cdd-login-prompt">
        Already have an account?{' '}
        <button type="button" className="cdd-btn-link" onClick={() => navigate('/login')}>Log in to pay faster</button>
      </div>

      <p className="cdd-form-sub">{step === 'form' ? 'Fill your details to get started.' : `OTP sent to +91 ${phone}.`}</p>

      {step === 'form' && (
        <>
          {!!course.emi_enabled && (
            <div className="cdd-plan-row">
              {(['full', 'emi'] as const).map(plan => (
                <button key={plan} type="button"
                  className={`cdd-plan-opt${payPlan === plan ? ' active' : ''}`}
                  onClick={() => { setPayPlan(plan); if (plan === 'emi') removeCoupon() }}>
                  <span className="cdd-plan-opt-label">{plan === 'full' ? '💳 Full Payment' : '📅 Pay in EMI'}</span>
                  <span className="cdd-plan-opt-price">{plan === 'full' ? fmtRupees(course.fee) : `${fmtRupees(emiFirst)}/mo`}</span>
                </button>
              ))}
            </div>
          )}

          <input className="cdd-input" value={name}  onChange={e => setName(e.target.value)}  placeholder="Full Name *" required />
          <input className="cdd-input" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="Email Address *" required />
          <div className="cdd-otp-row">
            <input className="cdd-input" type="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="Mobile Number *" maxLength={10} required />
            <button type="button" className="cdd-btn-otp" onClick={sendOtp} disabled={otpLoading || otpSent}>
              {otpLoading ? '…' : otpSent ? '✓ Sent' : 'Send OTP'}
            </button>
          </div>
          {otpSent && <p className="cdd-hint">OTP sent to +91 {phone}. <button type="button" className="cdd-btn-link" onClick={sendOtp} disabled={otpLoading}>Resend</button></p>}

          {payPlan === 'full' && (
            <div className="cdd-coupon-wrap">
              <div className="cdd-otp-row">
                <input className="cdd-input" style={{ fontFamily: 'monospace', letterSpacing: 1, fontWeight: 600, textTransform: 'uppercase' }}
                  value={couponInput} onChange={e => { setCouponInput(e.target.value.toUpperCase()); if (couponApplied) setCouponApplied(null); setCouponError('') }}
                  placeholder="Coupon code (optional)" />
                <button type="button" className="cdd-btn-otp" onClick={applyCoupon} disabled={couponLoading || !couponInput.trim() || !!couponApplied}>
                  {couponLoading ? '…' : couponApplied ? '✓' : 'Apply'}
                </button>
              </div>
              {couponApplied && (
                <div className="cdd-coupon-ok">
                  <span>✓ {couponApplied.code} — save {fmtRupees(couponApplied.discount)}</span>
                  <button type="button" onClick={removeCoupon} className="cdd-btn-remove">Remove</button>
                </div>
              )}
              {couponError && <p className="cdd-field-error">{couponError}</p>}
            </div>
          )}

          {otpSent && <button type="button" className="cdd-btn-pay" onClick={() => setStep('otp')}>Continue →</button>}
        </>
      )}

      {step === 'otp' && (
        <>
          <div className="cdd-otp-back">
            <span>+91 {phone}</span>
            <button type="button" className="cdd-btn-link" onClick={() => { setStep('form'); setError('') }}>Change</button>
          </div>
          <input className="cdd-input" type="text" inputMode="numeric" maxLength={4} placeholder="4-digit OTP" value={otp} onChange={e => setOtp(e.target.value)} autoFocus required />
          <p className="cdd-hint">Didn't receive it? <button type="button" className="cdd-btn-link" onClick={sendOtp} disabled={otpLoading}>{otpLoading ? 'Sending…' : 'Resend OTP'}</button></p>

          <div className="cdd-price-summary">
            {payPlan === 'emi' ? (
              <div className="cdd-summary-row cdd-summary-total">
                <span>Pay Now (Installment 1 of {emiInstallments})</span>
                <span>{fmtRupees(emiFirst)}</span>
              </div>
            ) : (
              <>
                <div className="cdd-summary-row"><span>Course Fee</span><span>{fmtRupees(course.fee)}</span></div>
                {couponApplied && (
                  <>
                    <div className="cdd-summary-row cdd-summary-disc"><span>Coupon ({couponApplied.code})</span><span>−{fmtRupees(couponApplied.discount)}</span></div>
                    <div className="cdd-summary-row cdd-summary-total"><span>You Pay</span><span>{fmtRupees(couponApplied.finalAmount)}</span></div>
                  </>
                )}
              </>
            )}
          </div>

          <button type="submit" className="cdd-btn-pay" disabled={loading}>
            {loading ? 'Please wait…' : `🔒 Pay ${fmtRupees(payPlan === 'emi' ? emiFirst : (couponApplied?.finalAmount ?? course.fee))} Securely`}
          </button>
        </>
      )}

      {error && <p className="cdd-field-error cdd-field-error--main">{error}</p>}
      <p className="cdd-secure-note">Powered by Razorpay · 100% secure</p>
    </form>
  )
}

/* ── Router: pick the right form based on auth state ── */
function PaymentForm({ course }: { course: CourseItem }) {
  const { user } = useAuth()
  return user ? <LoggedInPayment course={course} /> : <GuestPayment course={course} />
}

/* ─── Enquiry form ─────────────────────────────────────────────── */
function EnquiryForm({ course }: { course: CourseItem }) {
  const { user } = useAuth()
  const [step,  setStep]  = useState<'form' | 'otp' | 'done'>('form')
  const [name,  setName]  = useState(user?.full_name   ?? '')
  const [email, setEmail] = useState(user?.email       ?? '')
  const [phone, setPhone] = useState(user?.phone_number ?? '')
  const [otp,     setOtp]     = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [error,   setError]   = useState('')
  const [countdown, setCountdown] = useState(0)

  useEffect(() => {
    if (countdown <= 0) return
    const t = setTimeout(() => setCountdown(c => c - 1), 1000)
    return () => clearTimeout(t)
  }, [countdown])

  const sendOtp = async () => {
    if (!name.trim() || !email.trim() || !phone.trim()) { setError('Please fill all required fields.'); return }
    setLoading(true); setError('')
    try { await courseApi.sendOtp({ phone: phone.trim() }); setStep('otp'); setCountdown(60) }
    catch (e: unknown) { setError((e as Error).message || 'Failed to send OTP.') }
    finally { setLoading(false) }
  }

  const submit = async () => {
    if (!otp.trim()) { setError('Please enter the OTP.'); return }
    setLoading(true); setError('')
    try {
      await courseApi.submitEnquiry({ name: name.trim(), email: email.trim(), phone: phone.trim(), otp: otp.trim(), course_id: course.id, message: message.trim() || undefined })
      setStep('done')
    } catch (e: unknown) { setError((e as Error).message || 'Submission failed.') }
    finally { setLoading(false) }
  }

  if (step === 'done') return (
    <div className="cdd-form-state">
      <span className="cdd-form-state-icon" style={{ color: '#16a34a' }}>✅</span>
      <h3>We'll be in touch!</h3>
      <p>Our team will contact you within 24 hours.</p>
    </div>
  )

  return (
    <div className="cdd-form">
      <p className="cdd-form-sub">{step === 'form' ? 'Fill in your details and we\'ll call you.' : `OTP sent to +91 ${phone}.`}</p>
      {error && <p className="cdd-field-error cdd-field-error--main">{error}</p>}
      {step === 'form' && (
        <>
          <input className="cdd-input" value={name}  onChange={e => setName(e.target.value)}  placeholder="Full Name *" />
          <input className="cdd-input" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="Email Address *" />
          <input className="cdd-input" type="tel"   value={phone} onChange={e => setPhone(e.target.value)} placeholder="Mobile Number *" maxLength={10} />
          <textarea className="cdd-input cdd-textarea" value={message} onChange={e => setMessage(e.target.value)} placeholder="Any specific questions? (optional)" rows={3} />
          <button className="cdd-btn-enquiry" onClick={sendOtp} disabled={loading}>{loading ? 'Sending OTP…' : 'Send OTP & Continue'}</button>
        </>
      )}
      {step === 'otp' && (
        <>
          <p className="cdd-hint">OTP sent to <strong>{phone}</strong></p>
          <input className="cdd-input" value={otp} onChange={e => setOtp(e.target.value)} placeholder="Enter OTP" maxLength={6} />
          <button className="cdd-btn-enquiry" onClick={submit} disabled={loading}>{loading ? 'Submitting…' : 'Submit Enquiry'}</button>
          <div className="cdd-resend">
            {countdown > 0 ? <span>Resend in {countdown}s</span>
              : <button className="cdd-btn-link" onClick={() => { setCountdown(60); sendOtp() }}>Resend OTP</button>}
          </div>
        </>
      )}
    </div>
  )
}

/* ─── Page ─────────────────────────────────────────────────────── */
export default function CourseDetail() {
  const { slug }   = useParams<{ slug: string }>()
  const navigate   = useNavigate()
  const [course,   setCourse]  = useState<CourseItem | null>(null)
  const [loading,  setLoading] = useState(true)
  const [error,    setError]   = useState('')
  const [sideTab,  setSideTab] = useState<'pay' | 'enquiry'>('pay')

  useEffect(() => {
    if (!slug) return
    courseApi.getCourse(slug)
      .then(res => {
        setCourse(res.data)
        trackViewContent({ content_name: res.data.title, content_category: 'short_course', value: res.data.fee, currency: 'INR' })
      })
      .catch(() => setError('Course not found.'))
      .finally(() => setLoading(false))
  }, [slug, navigate])

  if (loading) return (
    <div className="cdd-state"><div className="cdd-spinner" /><p>Loading course…</p></div>
  )
  if (error || !course) return (
    <div className="cdd-state">
      <i className="fa-solid fa-triangle-exclamation" style={{ fontSize: 48, color: '#ef4444', display: 'block', marginBottom: 16 }} />
      <p>{error || 'Course not found.'}</p>
      <Link to="/courses" className="cdd-back-link">← Back to Courses</Link>
    </div>
  )

  const videoId = getYouTubeId(course.intro_video_id)

  // Parse syllabus — supports two formats:
  // 1) "Module N: Title\n- bullet\n- bullet" (single-newline, Module keyword)
  // 2) "SECTION N: TITLE\n1. item\n- bullet" (SECTION keyword, uppercase)
  // 3) "1. Title\nDescription" (double-newline separated, numbered)
  const syllabusModules: { num: string; title: string; desc: string }[] = []
  if (course.syllabus) {
    // Format 1: Module N: Title
    const modSections = course.syllabus.split(/\n(?=Module\s+\d+:)/i)
    for (const section of modSections) {
      const header = section.match(/^Module\s+(\d+):\s*([^\n]+)/i)
      if (!header) continue
      const bodyLines = section.slice(header[0].length).split('\n')
        .map(l => l.replace(/^[-•]\s*/, '').trim()).filter(Boolean)
      syllabusModules.push({ num: header[1], title: header[2].trim(), desc: bodyLines.join('\n') })
    }
    // Format 2: SECTION N: TITLE — extract top-level numbered items as desc
    if (syllabusModules.length === 0) {
      const secSections = course.syllabus.split(/\n(?=SECTION\s+\d+:)/i)
      for (const sec of secSections) {
        const hdr = sec.match(/^SECTION\s+(\d+):\s*([^\n]+)/i)
        if (!hdr) continue
        const items = sec.slice(hdr[0].length).split('\n')
          .map(l => l.trim()).filter(l => /^\d+\./.test(l))
          .map(l => l.replace(/^\d+\.\s*/, '').trim()).filter(Boolean)
        syllabusModules.push({ num: hdr[1], title: hdr[2].trim(), desc: items.join('\n') })
      }
    }
    // Format 3: "1. Title\nDescription" (double-newline blocks)
    if (syllabusModules.length === 0) {
      const paragraphs = course.syllabus.split(/\n{2,}/).map(p => p.trim()).filter(Boolean)
      for (const para of paragraphs) {
        const match = para.match(/^(\d+)\.\s+(.+?)(?:\n([\s\S]+))?$/)
        if (match) syllabusModules.push({ num: match[1], title: match[2].trim(), desc: (match[3] ?? '').trim() })
      }
    }
  }


  return (
    <>
      <SEO
        title={`${course.title} — MeriDiet`}
        description={course.description || `Enroll in ${course.title} by MeriDiet. Learn nutrition professionally.`}
        canonical={`/courses/${course.slug}`}
      />

      <main className="cdd-page">

        {/* ── breadcrumb bar ── */}
        <div className="cdd-crumb-bar">
          <div className="cdd-crumb-inner">
            <Link to="/courses" className="cdd-crumb-link">Courses</Link>
            <i className="fa-solid fa-chevron-right cdd-crumb-sep" />
            <span className="cdd-crumb-cur">{course.title}</span>
          </div>
        </div>

        {/* ── main 2-col layout ── */}
        <div className="cdd-layout">
          <div className="cdd-layout-inner">

            {/* ── LEFT: video → title → description → modules ── */}
            <div className="cdd-left">

              {/* Video */}
              {videoId
                ? <div className="cdd-video-wrap"><CourseVideo rawId={course.intro_video_id!} /></div>
                : <div className="cdd-video-placeholder"><i className="fa-solid fa-photo-film" /><p>No preview available</p></div>
              }

              {/* Title + badges */}
              <div className="cdd-left-header">
                <div className="cdd-hero-badges">
                  <span className={`cdd-badge cdd-badge--${course.type}`}>
                    {course.type === 'long' ? 'Long Course' : 'Short Course'}
                  </span>
                  {course.duration && <span className="cdd-badge cdd-badge--info">{course.duration}</span>}
                  {course.language  && <span className="cdd-badge cdd-badge--lang">{course.language}</span>}
                </div>
                <h1 className="cdd-title">{course.title}</h1>
              </div>

              {/* Description */}
              {course.description && (
                <div className="cdd-block">
                  <h2 className="cdd-section-h"><i className="fa-solid fa-circle-info cdd-sh-icon" />About This Course</h2>
                  <p className="cdd-about-desc">{course.description}</p>
                </div>
              )}

              {/* Syllabus / Course Modules */}
              {syllabusModules.length > 0 && (
                <div className="cdd-block">
                  <h2 className="cdd-section-h"><i className="fa-solid fa-list-check cdd-sh-icon" />Course Modules</h2>
                  <div className="cdd-modules">
                    {syllabusModules.map(mod => (
                      <div key={mod.num} className="cdd-module">
                        <div className="cdd-module-num">{mod.num}</div>
                        <div className="cdd-module-body">
                          <p className="cdd-module-title">{mod.title}</p>
                          {mod.desc && <p className="cdd-module-desc">{mod.desc}</p>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* ── RIGHT: enroll box → course details ── */}
            <div className="cdd-right" id="enroll">

              {/* Enroll box — price + tabs + form + trust */}
              <div className="cdd-enroll-box">
                <div className="cdd-enroll-price">
                  <div className="cdd-price-row">
                    <span className="cdd-price-now">{fmtRupees(course.fee)}</span>
                    {course.original_fee && <span className="cdd-price-old">{fmtRupees(course.original_fee)}</span>}
                    {course.original_fee && (
                      <span className="cdd-disc-badge">{Math.round((1 - course.fee / course.original_fee) * 100)}% OFF</span>
                    )}
                  </div>
                  {!!course.emi_enabled && <p className="cdd-emi-note"><i className="fa-solid fa-credit-card" /> EMI available · Pay in installments</p>}
                </div>

                <div className="cdd-tabs">
                  <button className={`cdd-tab${sideTab === 'pay' ? ' active' : ''}`} onClick={() => setSideTab('pay')}>
                    <i className="fa-solid fa-lock" /> Enroll &amp; Pay
                  </button>
                  <button className={`cdd-tab${sideTab === 'enquiry' ? ' active' : ''}`} onClick={() => setSideTab('enquiry')}>
                    <i className="fa-regular fa-comment-dots" /> Enquiry
                  </button>
                </div>

                <div className="cdd-form-wrap">
                  {sideTab === 'pay' ? <PaymentForm course={course} /> : <EnquiryForm course={course} />}
                </div>

                <div className="cdd-trust-row">
                  <span><i className="fa-solid fa-shield-halved" /> Secure payment</span>
                  <span><i className="fa-solid fa-award" /> Certificate</span>
                  <span><i className="fa-solid fa-headset" /> 24h support</span>
                </div>
              </div>

              {/* Course details */}
              <div className="cdd-block">
                <h2 className="cdd-section-h"><i className="fa-solid fa-circle-info cdd-sh-icon" />Course Details</h2>
                <div className="cdd-info-grid">
                  {course.type        && <div className="cdd-info-item"><span className="cdd-info-label">Type</span><span className="cdd-info-val">{course.type === 'long' ? 'Long Course' : 'Short Course'}</span></div>}
                  {course.duration    && <div className="cdd-info-item"><span className="cdd-info-label">Duration</span><span className="cdd-info-val">{course.duration}</span></div>}
                  {course.language    && <div className="cdd-info-item"><span className="cdd-info-label">Language</span><span className="cdd-info-val">{course.language}</span></div>}
                  {course.eligibility && <div className="cdd-info-item"><span className="cdd-info-label">Eligibility</span><span className="cdd-info-val">{course.eligibility}</span></div>}
                  <div className="cdd-info-item"><span className="cdd-info-label">Fee</span><span className="cdd-info-val" style={{ color: '#16a34a' }}>{fmtRupees(course.fee)}</span></div>
                  <div className="cdd-info-item"><span className="cdd-info-label">EMI</span><span className="cdd-info-val">{!!course.emi_enabled ? 'Available' : 'Not available'}</span></div>
                  <div className="cdd-info-item"><span className="cdd-info-label">Certificate</span><span className="cdd-info-val">Yes, on completion</span></div>
                </div>
              </div>

            </div>

          </div>
        </div>
      </main>

      <style>{`
        /* ── Page ── */
        .cdd-page { background: #f4f7f4; min-height: 70vh; }

        /* ── Breadcrumb bar ── */
        .cdd-crumb-bar { background: #fff; border-bottom: 1px solid #e8ede9; padding: 12px 24px; }
        .cdd-crumb-inner { max-width: 1280px; margin: 0 auto; display: flex; align-items: center; gap: 7px; font-size: 13px; }
        .cdd-crumb-link { color: #16a34a; text-decoration: none; font-weight: 600; }
        .cdd-crumb-link:hover { color: #0d5c26; }
        .cdd-crumb-sep { font-size: 9px; color: #d1d5db; }
        .cdd-crumb-cur { color: #9ca3af; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

        /* ── 2-col layout ── */
        .cdd-layout { padding: 32px 24px 80px; }
        .cdd-layout-inner {
          max-width: 1280px; margin: 0 auto;
          display: grid; grid-template-columns: 1fr 400px; gap: 36px; align-items: start;
        }

        /* ── LEFT column ── */
        .cdd-video-wrap { border-radius: 14px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,.12); margin-bottom: 24px; }
        .cdd-video-placeholder {
          background: #1a1a1a; border-radius: 14px; aspect-ratio: 16/9;
          display: flex; flex-direction: column; align-items: center; justify-content: center;
          color: #555; font-size: 36px; gap: 10px; margin-bottom: 24px;
        }
        .cdd-video-placeholder p { font-size: 14px; color: #666; margin: 0; }

        .cdd-block { background: #fff; border-radius: 14px; padding: 24px 28px; border: 1px solid #e8ede9; margin-bottom: 20px; }
        .cdd-section-h { font-size: 16px; font-weight: 800; color: #111827; margin: 0 0 16px; display: flex; align-items: center; gap: 8px; }
        .cdd-sh-icon { color: #16a34a; font-size: 15px; }

        /* ── Course modules ── */
        .cdd-modules { display: flex; flex-direction: column; gap: 0; }
        .cdd-module {
          display: flex; gap: 16px; align-items: flex-start;
          padding: 16px 0; border-bottom: 1px solid #f0f0f0;
        }
        .cdd-module:last-child { border-bottom: none; padding-bottom: 0; }
        .cdd-module:first-child { padding-top: 0; }
        .cdd-module-num {
          flex-shrink: 0; width: 32px; height: 32px; border-radius: 50%;
          background: #f0fdf4; border: 1.5px solid #bbf7d0;
          color: #16a34a; font-size: 13px; font-weight: 800;
          display: flex; align-items: center; justify-content: center; margin-top: 1px;
        }
        .cdd-module-body { flex: 1; min-width: 0; }
        .cdd-module-title { font-size: 14.5px; font-weight: 700; color: #111827; margin: 0 0 5px; }
        .cdd-module-desc  { font-size: 13.5px; color: #6b7280; margin: 0; line-height: 1.65; white-space: pre-line; }

        .cdd-info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
        .cdd-info-item { background: #f8faf8; border-radius: 10px; padding: 14px 16px; }
        .cdd-info-label { display: block; font-size: 11px; font-weight: 700; color: #9ca3af; text-transform: uppercase; letter-spacing: .5px; margin-bottom: 5px; }
        .cdd-info-val   { display: block; font-size: 14px; font-weight: 700; color: #111827; }

        /* ── Video player ── */
        .cdd-video {
          position: relative; width: 100%; padding-bottom: 56.25%;
          cursor: pointer; background: #000; overflow: hidden;
        }
        .cdd-video-thumb {
          position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover;
          display: block; transition: transform .3s;
        }
        .cdd-video:hover .cdd-video-thumb { transform: scale(1.03); }
        .cdd-video-frame { position: absolute; inset: 0; width: 100%; height: 100%; border: none; }
        .cdd-video-overlay {
          position: absolute; inset: 0;
          display: flex; flex-direction: column; align-items: center; justify-content: center;
          background: rgba(0,0,0,.38); transition: background .2s;
        }
        .cdd-video:hover .cdd-video-overlay { background: rgba(0,0,0,.48); }
        .cdd-play-btn {
          width: 96px; height: 96px; border-radius: 50%;
          background: rgba(255,255,255,.97);
          display: flex; align-items: center; justify-content: center;
          font-size: 36px; color: #1E8E3E;
          box-shadow: 0 8px 32px rgba(0,0,0,.45);
          transition: transform .2s, box-shadow .2s;
          padding-left: 7px;
        }
        .cdd-video:hover .cdd-play-btn { transform: scale(1.12); box-shadow: 0 14px 40px rgba(0,0,0,.55); }
        .cdd-play-label {
          margin: 14px 0 0; color: #fff; font-size: 14px; font-weight: 700;
          text-shadow: 0 1px 6px rgba(0,0,0,.6);
        }

        /* ── LEFT header (title + badges above description) ── */
        .cdd-left-header { margin-bottom: 20px; }

        /* ── RIGHT column ── */
        .cdd-right { position: sticky; top: 80px; display: flex; flex-direction: column; gap: 20px; }
        .cdd-hero-badges { display: flex; flex-wrap: wrap; gap: 7px; margin-bottom: 12px; }
        .cdd-badge { font-size: 11px; font-weight: 700; border-radius: 20px; padding: 4px 11px; border: 1px solid; }
        .cdd-badge--long  { background: #f0fdf4; color: #16a34a; border-color: #bbf7d0; }
        .cdd-badge--short { background: #fffbeb; color: #d97706; border-color: #fde68a; }
        .cdd-badge--info  { background: #eff6ff; color: #2563eb; border-color: #bfdbfe; }
        .cdd-badge--lang  { background: #f5f3ff; color: #7c3aed; border-color: #ddd6fe; }
        .cdd-title { font-size: clamp(18px, 2.5vw, 24px); font-weight: 900; color: #111827; margin: 0 0 4px; line-height: 1.3; }
        .cdd-about-desc { font-size: 14px; color: #374151; line-height: 1.75; margin: 0; white-space: pre-line; }

        /* ── Enroll box (price + tabs + form + trust combined) ── */
        .cdd-enroll-box { background: #fff; border-radius: 14px; border: 1px solid #e8ede9; overflow: hidden; }
        .cdd-enroll-price { padding: 20px 22px; border-bottom: 1px solid #f0f0f0; }
        .cdd-price-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
        .cdd-price-now { font-size: 30px; font-weight: 900; color: #111827; }
        .cdd-price-old { font-size: 15px; color: #9ca3af; text-decoration: line-through; }
        .cdd-disc-badge { background: #dcfce7; color: #16a34a; font-weight: 800; font-size: 12px; border-radius: 20px; padding: 3px 10px; }
        .cdd-emi-note { font-size: 12.5px; color: #6b7280; margin: 8px 0 0; display: flex; align-items: center; gap: 6px; }
        .cdd-emi-note i { color: #16a34a; }

        .cdd-tabs { display: flex; border-bottom: 1px solid #e8ede9; }
        .cdd-tab {
          flex: 1; border: none; background: none; padding: 13px 10px;
          font-size: 13px; font-weight: 700; color: #9ca3af; cursor: pointer;
          display: flex; align-items: center; justify-content: center; gap: 6px;
          transition: all .15s; border-bottom: 2px solid transparent;
        }
        .cdd-tab.active { color: #1E8E3E; border-bottom-color: #1E8E3E; background: #f9fafb; }
        .cdd-form-wrap { padding: 0; }

        /* ── Trust row (inside enroll box) ── */
        .cdd-trust-row {
          display: flex; gap: 6px; justify-content: space-around;
          padding: 12px 16px; border-top: 1px solid #f0f0f0; background: #fafafa;
        }
        .cdd-trust-row span { font-size: 11.5px; color: #6b7280; font-weight: 600; display: flex; align-items: center; gap: 5px; }
        .cdd-trust-row i { color: #16a34a; font-size: 12px; }

        /* ── Form internals ── */
        .cdd-form { padding: 18px 20px; }
        .cdd-form-sub { font-size: 12.5px; color: #6b7280; margin: 0 0 14px; line-height: 1.5; }
        .cdd-form-state { padding: 36px 20px; text-align: center; }
        .cdd-form-state-icon { font-size: 44px; display: block; margin-bottom: 12px; }
        .cdd-form-state h3 { font-size: 17px; font-weight: 800; color: #111827; margin: 0 0 8px; }
        .cdd-form-state p  { font-size: 13.5px; color: #6b7280; margin: 0; line-height: 1.6; }

        .cdd-plan-row { display: flex; gap: 8px; margin-bottom: 14px; }
        .cdd-plan-opt {
          flex: 1; padding: 10px 12px; border-radius: 10px; cursor: pointer; text-align: left;
          border: 2px solid #e5e7eb; background: #fff; transition: all .15s;
        }
        .cdd-plan-opt.active { border-color: #16a34a; background: #f0fdf4; }
        .cdd-plan-opt-label { display: block; font-size: 11.5px; font-weight: 700; color: #374151; margin-bottom: 2px; }
        .cdd-plan-opt.active .cdd-plan-opt-label { color: #15803d; }
        .cdd-plan-opt-price { display: block; font-size: 14px; font-weight: 800; color: #111827; }
        .cdd-plan-opt.active .cdd-plan-opt-price { color: #15803d; }

        .cdd-input {
          width: 100%; border: 1.5px solid #e5e7eb; border-radius: 9px;
          padding: 10px 13px; font-size: 13.5px; outline: none; display: block;
          margin-bottom: 9px; color: #111827; background: #fafafa;
          transition: border-color .2s; box-sizing: border-box; font-family: inherit;
        }
        .cdd-input:focus { border-color: #16a34a; background: #fff; }
        .cdd-textarea { resize: vertical; min-height: 76px; }

        .cdd-otp-row { display: flex; gap: 8px; margin-bottom: 9px; }
        .cdd-otp-row .cdd-input { margin-bottom: 0; flex: 1; }
        .cdd-otp-back { display: flex; justify-content: space-between; align-items: center; font-size: 13px; color: #6b7280; margin-bottom: 10px; }

        .cdd-btn-otp {
          white-space: nowrap; padding: 10px 13px; border-radius: 9px; border: 1.5px solid #bbf7d0;
          background: #f0fdf4; color: #16a34a; font-size: 12.5px; font-weight: 700;
          cursor: pointer; flex-shrink: 0; transition: background .15s;
        }
        .cdd-btn-otp:hover:not(:disabled) { background: #dcfce7; }
        .cdd-btn-otp:disabled { opacity: .5; cursor: not-allowed; }

        .cdd-btn-pay {
          width: 100%; padding: 13px; border: none; border-radius: 10px;
          background: linear-gradient(135deg, #1E8E3E 0%, #0d5c26 100%);
          color: #fff; font-size: 14px; font-weight: 800; cursor: pointer;
          transition: opacity .2s, transform .15s; margin-top: 4px; letter-spacing: .2px;
        }
        .cdd-btn-pay:hover:not(:disabled) { opacity: .92; transform: translateY(-1px); }
        .cdd-btn-pay:disabled { opacity: .6; cursor: not-allowed; }

        .cdd-btn-enquiry {
          width: 100%; padding: 13px; border: none; border-radius: 10px;
          background: linear-gradient(135deg, #1E8E3E 0%, #0d5c26 100%);
          color: #fff; font-size: 14px; font-weight: 800; cursor: pointer;
          transition: opacity .2s, transform .15s;
        }
        .cdd-btn-enquiry:hover:not(:disabled) { opacity: .92; transform: translateY(-1px); }
        .cdd-btn-enquiry:disabled { opacity: .6; cursor: not-allowed; }

        .cdd-btn-link { background: none; border: none; color: #16a34a; font-weight: 700; font-size: 12.5px; cursor: pointer; padding: 0; }
        .cdd-btn-remove { background: none; border: none; color: #ef4444; cursor: pointer; font-size: 12px; padding: 0; font-weight: 600; }

        .cdd-hint { font-size: 12px; color: #6b7280; margin: 0 0 9px; }
        .cdd-resend { text-align: center; margin-top: 8px; font-size: 12px; color: #9ca3af; }

        .cdd-coupon-wrap { margin-bottom: 4px; }
        .cdd-coupon-ok { display: flex; align-items: center; gap: 8px; margin-top: 4px; font-size: 12.5px; color: #16a34a; font-weight: 600; }

        .cdd-price-summary { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 9px; padding: 12px 14px; margin-bottom: 10px; }
        .cdd-summary-row { display: flex; justify-content: space-between; font-size: 13px; color: #64748b; margin-bottom: 4px; }
        .cdd-summary-row:last-child { margin-bottom: 0; }
        .cdd-summary-disc { color: #16a34a; font-weight: 600; }
        .cdd-summary-total { font-size: 14px; font-weight: 800; color: #0f172a; border-top: 1px solid #e2e8f0; padding-top: 8px; margin-top: 6px; }
        .cdd-summary-total span:last-child { color: #16a34a; }

        .cdd-field-error { font-size: 12px; color: #ef4444; margin: 4px 0 0; background: #fef2f2; padding: 8px 12px; border-radius: 8px; }
        .cdd-field-error--main { margin-top: 10px; }
        .cdd-secure-note { font-size: 11px; color: #9ca3af; text-align: center; margin: 8px 0 0; }

        /* ── Logged-in user strip ── */
        .cdd-user-strip {
          display: flex; align-items: center; gap: 10px;
          background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 10px;
          padding: 10px 12px; margin-bottom: 14px;
        }
        .cdd-user-avatar {
          width: 36px; height: 36px; border-radius: 50%; flex-shrink: 0;
          background: #16a34a; color: #fff; font-size: 15px; font-weight: 800;
          display: flex; align-items: center; justify-content: center;
        }
        .cdd-user-name  { font-size: 13px; font-weight: 700; color: #111827; margin: 0; }
        .cdd-user-phone { font-size: 12px; color: #6b7280; margin: 2px 0 0; }
        .cdd-switch-acct { margin-left: auto; font-size: 12px; }

        /* ── Guest login prompt ── */
        .cdd-login-prompt {
          font-size: 12.5px; color: #6b7280; margin-bottom: 12px;
          background: #f9fafb; border-radius: 8px; padding: 9px 12px; border: 1px solid #e5e7eb;
        }

        /* ── Trust row ── */
        .cdd-trust-row {
          display: flex; gap: 6px; justify-content: space-between;
          background: #f8faf8; border-radius: 12px; padding: 12px 16px; border: 1px solid #e8ede9;
        }
        .cdd-trust-row span { font-size: 11.5px; color: #6b7280; font-weight: 600; display: flex; align-items: center; gap: 5px; }
        .cdd-trust-row i { color: #16a34a; font-size: 12px; }

        /* ── Loading / error ── */
        .cdd-state { text-align: center; padding: 100px 20px; }
        .cdd-spinner { width: 44px; height: 44px; border: 3px solid #e5e7eb; border-top-color: #1E8E3E; border-radius: 50%; animation: cdd-spin .7s linear infinite; margin: 0 auto 16px; }
        .cdd-state p { font-size: 15px; color: #6b7280; margin: 0 0 16px; }
        .cdd-back-link { color: #1E8E3E; font-weight: 600; text-decoration: none; font-size: 14px; }
        @keyframes cdd-spin { to { transform: rotate(360deg); } }

        /* ── Responsive ── */
        @media (max-width: 960px) {
          .cdd-layout-inner { grid-template-columns: 1fr; }
          .cdd-right { position: static; }
          .cdd-layout-inner > .cdd-left { order: 2; }
          .cdd-layout-inner > .cdd-right { order: 1; }
        }
        @media (max-width: 540px) {
          .cdd-layout { padding: 16px 14px 60px; }
          .cdd-info-grid { grid-template-columns: 1fr; }
          .cdd-plan-row { flex-direction: column; }
          .cdd-otp-row { flex-wrap: wrap; }
          .cdd-otp-row .cdd-input { flex: unset; width: 100%; }
          .cdd-btn-otp { width: 100%; }
          .cdd-trust-row { flex-direction: column; gap: 8px; }
        }
      `}</style>
    </>
  )
}
