import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import SEO from '../components/SEO'
import courseApi, { type CourseItem } from '../api/course'
import { loadRazorpay } from '../utils/loadRazorpay'
import { trackViewContent, trackInitiateCheckout, trackPurchase, trackCompleteRegistration, trackEvent } from '../utils/analytics'
import { getYouTubeId, youtubeThumbnail, youtubeEmbedUrl } from '../utils/youtube'

function CourseVideo({ rawId }: { rawId: string }) {
  const [playing, setPlaying] = useState(false)
  const thumb    = youtubeThumbnail(rawId, 'max')
  const embedUrl = youtubeEmbedUrl(rawId)
  if (!thumb || !embedUrl) return null
  return (
    <div className="cp-video-wrap" onClick={() => setPlaying(true)}>
      {playing ? (
        <iframe
          className="cp-video-iframe"
          src={embedUrl}
          title="Course Introduction"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      ) : (
        <>
          <img src={thumb} alt="Course Introduction" className="cp-video-thumb" />
          <div className="cp-video-overlay">
            <div className="cp-video-play">
              <i className="fa-solid fa-play" />
            </div>
            <p className="cp-video-play-label">Watch Course Introduction</p>
          </div>
        </>
      )}
    </div>
  )
}

const COURSE_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'Course',
  name: 'MeriDiet Certified Nutritionist Course',
  description: 'Become a certified nutritionist in 3 months. Online live + recorded classes in English, open to 12th pass candidates. Earn a professional certificate and get listed on the MeriDiet platform.',
  url: 'https://meridiet.com/nutritionist-course',
  provider: { '@type': 'Organization', name: 'MeriDiet', url: 'https://meridiet.com' },
  hasCourseInstance: {
    '@type': 'CourseInstance',
    courseMode: 'online',
    duration: 'P3M',
    inLanguage: 'en',
    courseSchedule: { '@type': 'Schedule', repeatFrequency: 'P1D' },
  },
  offers: {
    '@type': 'Offer',
    price: '14999',
    priceCurrency: 'INR',
    availability: 'https://schema.org/InStock',
    url: 'https://meridiet.com/nutritionist-course',
  },
  educationalCredentialAwarded: 'MeriDiet Certified Nutritionist Certificate',
  teaches: ['Nutrition Fundamentals', 'Indian Meal Planning', 'Weight Management', 'PCOS Nutrition', 'Diabetes Nutrition', 'AI-Based Diet Plan Creation'],
}

const BREADCRUMB_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://meridiet.com/' },
    { '@type': 'ListItem', position: 2, name: 'Nutritionist Course', item: 'https://meridiet.com/nutritionist-course' },
  ],
}

const WHO_CAN_JOIN = [
  { emoji: '🎓', label: '12th Pass Students' },
  { emoji: '📚', label: 'College Students' },
  { emoji: '🌱', label: 'Fresh Graduates' },
  { emoji: '🏠', label: 'Housewives' },
  { emoji: '🏋️', label: 'Gym Trainers' },
  { emoji: '⚡', label: 'Fitness Enthusiasts' },
  { emoji: '💼', label: 'Working Professionals' },
  { emoji: '🔄', label: 'Career Changers' },
]

const AFTER_COMPLETION = [
  { icon: 'fa-solid fa-certificate',   title: 'Get Certified',        text: 'Receive your MeriDiet Certified Nutritionist Certificate' },
  { icon: 'fa-solid fa-list-check',    title: 'Get Listed',           text: 'Get listed on the MeriDiet Platform for clients to find you' },
  { icon: 'fa-solid fa-id-card',       title: 'Build Your Profile',   text: 'Create your professional nutrition profile on the platform' },
  { icon: 'fa-solid fa-wallet',        title: '₹5,000 Wallet Credit', text: 'Receive ₹5,000 AI Diet Plan Credit to generate diet plans' },
  { icon: 'fa-solid fa-comments',      title: 'Start Consulting',     text: 'Offer nutrition consultations directly through the platform' },
  { icon: 'fa-solid fa-house-laptop',  title: 'Work From Home',       text: 'Build your nutrition consulting career from the comfort of home' },
]

const WHY_STANDS_OUT = [
  { icon: '🧪', title: 'Practical Learning',   desc: 'Real-world case studies and consultation-focused training.' },
  { icon: '🎧', title: 'Flexible Learning',    desc: 'Attend live sessions or learn anytime with recorded lectures.' },
  { icon: '🚀', title: 'Career Support',       desc: 'Guidance to help you begin your nutrition consulting journey.' },
  { icon: '👤', title: 'Professional Profile', desc: 'Create your profile on the MeriDiet Platform after successful completion.' },
  { icon: '🤖', title: 'AI Tools',             desc: 'Use modern AI-powered tools to create personalized diet plans efficiently.' },
]

const FAQS = [
  { q: 'Who can apply?',                                   a: 'Anyone who has completed 12th grade can apply.' },
  { q: 'Do I need a medical background?',                  a: 'No. The program is designed for beginners as well as fitness professionals who want to learn nutrition.' },
  { q: 'Is the course online?',                            a: 'Yes. It includes live classes and recorded sessions you can watch anytime.' },
  { q: 'Will I receive a certificate?',                    a: 'Yes. After successfully completing the program, you\'ll receive the MeriDiet Certified Nutritionist Certificate.' },
  { q: 'Can I offer consultations after completing?',      a: 'After successful completion and onboarding to the MeriDiet platform, eligible learners can create a professional profile and offer nutrition consultations, subject to platform policies.' },
  { q: 'What is the ₹5,000 AI Diet Plan Credit Wallet?',  a: 'You\'ll receive AI Diet Plan credits worth ₹5,000 that can be used to generate personalized diet plans through the MeriDiet platform after successful course completion.' },
]

const HIGHLIGHTS = [
  ['Duration',      '3 Months'],
  ['Mode',          'Live + Recorded'],
  ['Language',      'English'],
  ['Eligibility',   '12th Pass'],
  ['Certification', 'MeriDiet Certified Nutritionist'],
]

const INCLUDES = [
  'Live + Recorded lectures — learn at your pace',
  'MeriDiet Certified Nutritionist Certificate',
  'Professional profile on MeriDiet Platform',
  '₹5,000 AI Diet Plan Credit Wallet',
  'Opportunity to offer consultations',
  'Career support & guidance',
]

const COURSE_FEE                 = 14999
const EMI_FIRST_INSTALLMENT      = 4999
const EMI_SUBSEQUENT_INSTALLMENT = 5000
const EMI_INSTALLMENTS           = 3
const EMI_TOTAL                  = EMI_FIRST_INSTALLMENT + EMI_SUBSEQUENT_INSTALLMENT * (EMI_INSTALLMENTS - 1)

type EnqForm = { name: string; email: string; phone: string; qualification: string; message: string }
type PayForm = { name: string; email: string; phone: string }
const ENQ_INIT: EnqForm = { name: '', email: '', phone: '', qualification: '', message: '' }
const PAY_INIT: PayForm = { name: '', email: '', phone: '' }
type Step = 'form' | 'otp' | 'paying' | 'success' | 'pay_failed'
type AppliedCoupon = { code: string; discount: number; finalAmount: number }

export default function NutritionistCourse() {
  useEffect(() => {
    trackViewContent({ content_name: 'Certified Nutritionist Course', content_category: 'certification_course', value: COURSE_FEE, currency: 'INR' })
  }, [])

  const [allCourses, setAllCourses] = useState<CourseItem[]>([])
  useEffect(() => {
    courseApi.listCourses()
      .then(res => setAllCourses((res.data ?? []).filter(c => c.is_active)))
      .catch(() => {})
  }, [])

  const [openFaq, setOpenFaq] = useState<number | null>(null)
  const [tab, setTab]         = useState<'pay' | 'enquiry'>('pay')

  // ── Enquiry state ──
  const [enqForm, setEnqForm]   = useState<EnqForm>(ENQ_INIT)
  const [enqOtp, setEnqOtp]     = useState('')
  const [enqStep, setEnqStep]   = useState<Step>('form')
  const [enqLoading, setEnqLoading] = useState(false)
  const [enqError, setEnqError] = useState('')
  const [enqOtpLoading, setEnqOtpLoading] = useState(false)
  const [enqOtpSent, setEnqOtpSent] = useState(false)

  // ── Pay state ──
  const [payForm, setPayForm]   = useState<PayForm>(PAY_INIT)
  const [payOtp, setPayOtp]     = useState('')
  const [payStep, setPayStep]   = useState<Step>('form')
  const [payLoading, setPayLoading] = useState(false)
  const [payError, setPayError] = useState('')
  const [payOtpLoading, setPayOtpLoading] = useState(false)
  const [payOtpSent, setPayOtpSent] = useState(false)
  const [paidData, setPaidData] = useState<{
    name: string; amount: number;
    paymentPlan?: 'full' | 'emi';
    emiInstallmentsPaid?: number;
  } | null>(null)
  const [payPlan, setPayPlan] = useState<'full' | 'emi'>('full')

  // ── Coupon state ──
  const [payCouponInput, setPayCouponInput]     = useState('')
  const [payCouponApplied, setPayCouponApplied] = useState<AppliedCoupon | null>(null)
  const [payCouponLoading, setPayCouponLoading] = useState(false)
  const [payCouponError, setPayCouponError]     = useState('')

  const setE = (k: keyof EnqForm) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setEnqForm(p => ({ ...p, [k]: e.target.value }))
  const setP = (k: keyof PayForm) => (e: React.ChangeEvent<HTMLInputElement>) => setPayForm(p => ({ ...p, [k]: e.target.value }))

  // ── Enquiry handlers ──
  const sendEnqOtp = async () => {
    const phone = enqForm.phone.trim()
    if (phone.length !== 10) { setEnqError('Enter a valid 10-digit mobile number.'); return }
    setEnqError(''); setEnqOtpLoading(true)
    try { await courseApi.sendOtp({ phone }); setEnqOtpSent(true) }
    catch (err: unknown) { setEnqError(err instanceof Error ? err.message : 'Failed to send OTP. Please try again.') }
    finally { setEnqOtpLoading(false) }
  }

  const submitEnquiry = async (e: React.FormEvent) => {
    e.preventDefault(); setEnqError('')
    if (!enqOtp.trim()) { setEnqError('Please enter the OTP.'); return }
    setEnqLoading(true)
    try {
      await courseApi.submitEnquiry({ name: enqForm.name, email: enqForm.email, phone: enqForm.phone, otp: enqOtp, qualification: enqForm.qualification, message: enqForm.message })
      if (window.fbq) window.fbq('track', 'Lead', { content_name: 'Course Enquiry', funnel_type: 'certification_course' })
      setEnqStep('success'); setEnqForm(ENQ_INIT); setEnqOtp(''); setEnqOtpSent(false)
    }
    catch (err: unknown) { setEnqError(err instanceof Error ? err.message : 'Something went wrong. Please call +91 960 960 6009.') }
    finally { setEnqLoading(false) }
  }

  // ── Coupon handler ──
  const applyPayCoupon = async () => {
    if (!payCouponInput.trim()) return
    setPayCouponError('')
    setPayCouponApplied(null)
    setPayCouponLoading(true)
    try {
      const res = await courseApi.validateCoupon({ code: payCouponInput.trim(), amount: COURSE_FEE })
      setPayCouponApplied({ code: res.data.code, discount: res.data.discount_applied, finalAmount: res.data.final_amount })
    } catch (err: unknown) {
      setPayCouponError(err instanceof Error ? err.message : 'Invalid coupon code')
    } finally {
      setPayCouponLoading(false)
    }
  }

  const removePayCoupon = () => { setPayCouponApplied(null); setPayCouponInput(''); setPayCouponError('') }

  // ── Pay handlers ──
  const sendPayOtp = async () => {
    const phone = payForm.phone.trim()
    if (phone.length !== 10) { setPayError('Enter a valid 10-digit mobile number.'); return }
    setPayError(''); setPayOtpLoading(true)
    try { await courseApi.sendOtp({ phone }); setPayOtpSent(true); setPayStep('otp') }
    catch (err: unknown) { setPayError(err instanceof Error ? err.message : 'Failed to send OTP. Please try again.') }
    finally { setPayOtpLoading(false) }
  }

  const submitPayment = async (e: React.FormEvent) => {
    e.preventDefault(); setPayError('')
    if (!payOtp.trim()) { setPayError('Please enter the OTP.'); return }
    setPayLoading(true)
    try {
      // Step 1: Register enrollment
      const enrollRes = await courseApi.registerEnrollment({ name: payForm.name, email: payForm.email, phone: payForm.phone, otp: payOtp, payment_plan: payPlan })
      const enrollmentId = enrollRes.data.id

      // Step 2: Create Razorpay order
      const orderRes = await courseApi.createOrder({ enrollment_id: enrollmentId, coupon_code: payCouponApplied?.code })
      const { key_id, order_id, amount, name, email, phone } = orderRes.data

      // Step 3: Open Razorpay
      await loadRazorpay()
      const checkoutValue = payPlan === 'emi' ? EMI_FIRST_INSTALLMENT : (payCouponApplied?.finalAmount ?? COURSE_FEE)
      trackInitiateCheckout({ value: checkoutValue, currency: 'INR', funnel_type: 'certification_course' })
      setPayStep('paying')
      const rzp = new window.Razorpay({
        key: key_id,
        order_id,
        amount: amount * 100,   // convert to paise
        currency: 'INR',
        name: 'MeriDiet',
        description: 'Certified Nutritionist Program',
        prefill: { name, email, contact: phone },
        theme: { color: '#16a34a' },
        handler: async (rzpRes: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
          try {
            const verifyRes = await courseApi.verifyPayment({ razorpay_order_id: rzpRes.razorpay_order_id, razorpay_payment_id: rzpRes.razorpay_payment_id, razorpay_signature: rzpRes.razorpay_signature })
            trackPurchase({
              value:          verifyRes.data.amount_paid,
              currency:       'INR',
              funnel_type:    'certification_course',
              transaction_id: rzpRes.razorpay_order_id,
              plan_name:      verifyRes.data.payment_plan === 'emi' ? 'EMI' : 'Full',
            })
            if (verifyRes.data.payment_plan === 'emi') {
              trackEvent('InstallmentPaid', {
                installment_number: verifyRes.data.emi_installments_paid,
                total_installments: EMI_INSTALLMENTS,
                value:              verifyRes.data.amount_paid,
                funnel_type:        'certification_course',
              })
            }
            if (verifyRes.data.payment_plan !== 'emi' || verifyRes.data.emi_installments_paid === EMI_INSTALLMENTS) {
              trackCompleteRegistration('certification_course')
            }
            setPaidData({ name: verifyRes.data.name, amount: verifyRes.data.amount_paid, paymentPlan: verifyRes.data.payment_plan, emiInstallmentsPaid: verifyRes.data.emi_installments_paid })
            setPayStep('success')
            setPayForm(PAY_INIT); setPayOtp(''); setPayOtpSent(false); setPayPlan('full')
            setPayCouponInput(''); setPayCouponApplied(null); setPayCouponError('')
          } catch {
            setPayError('Payment verification failed. Please contact support.')
            setPayStep('otp')
          }
        },
        modal: {
          ondismiss: async () => {
            try { await courseApi.failedPayment({ razorpay_order_id: order_id }) } catch { /* silent */ }
            setPayStep('pay_failed')
          },
        },
      })
      rzp.open()
    }
    catch (err: unknown) {
      setPayError(err instanceof Error ? err.message : 'Something went wrong. Please call +91 960 960 6009.')
      setPayStep('otp')
    }
    finally { setPayLoading(false) }
  }

  return (
    <main className="cp">
      <SEO
        title="Certified Nutritionist Course in 3 Months"
        description="Become a Certified Nutritionist in 3 months with MeriDiet. Online classes, 12th pass eligible. Get certified, listed & start your nutrition career from home."
        canonical="/nutritionist-course"
        jsonLd={[COURSE_SCHEMA, BREADCRUMB_SCHEMA]}
      />

      {/* ── NEW HERO BANNER ── */}
      <section className="cp-new-hero">
        <div className="cp-new-hero-body">
        <div className="cp-new-hero-inner">
            {/* Left */}
            <div className="cp-new-hero-left">
              <h1 className="cp-new-hero-h1">
                Become a Certified<br />
                Nutritionist in Just <span className="cp-new-hero-green">3 Months</span>
              </h1>
              <p className="cp-new-hero-sub">Learn from Experts &nbsp;|&nbsp; Get Certified &nbsp;|&nbsp; Start Your Career</p>

              <div className="cp-new-hero-features">
                <div className="cp-new-hero-feat">
                  <div className="cp-new-hero-feat-icon"><i className="fa-solid fa-video" /></div>
                  <span className="cp-new-hero-feat-label">Live + Recorded Classes</span>
                </div>
                <div className="cp-new-hero-feat">
                  <div className="cp-new-hero-feat-icon"><i className="fa-solid fa-book-open" /></div>
                  <span className="cp-new-hero-feat-label">Practical Learning & Case Studies</span>
                </div>
                <div className="cp-new-hero-feat">
                  <div className="cp-new-hero-feat-icon"><i className="fa-solid fa-award" /></div>
                  <span className="cp-new-hero-feat-label">MeriDiet Certificate</span>
                </div>
                <div className="cp-new-hero-feat">
                  <div className="cp-new-hero-feat-icon"><i className="fa-solid fa-wallet" /></div>
                  <span className="cp-new-hero-feat-label">₹5,000 Platform Credit</span>
                </div>
                <div className="cp-new-hero-feat">
                  <div className="cp-new-hero-feat-icon"><i className="fa-solid fa-user-tie" /></div>
                  <span className="cp-new-hero-feat-label">Career Support & Profile Listing</span>
                </div>
              </div>

              <div className="cp-new-hero-price-strip">
                <span className="cp-new-hero-price-old">₹24,999</span>
                <span className="cp-new-hero-price-now">₹14,999</span>
                <span className="cp-new-hero-price-divider" />
                <span className="cp-new-hero-price-emi">EMI ₹4,999/month</span>
              </div>

              <div className="cp-new-hero-btns">
                <a href="#enroll" className="cp-new-hero-btn-green">Enroll Now →</a>
              </div>
              <p className="cp-new-hero-counsellor">Have questions? Talk to our course counsellor before enrolling.</p>
            </div>

        </div>
          {/* Right — image, absolute so it fills body top-to-bottom */}
          <div className="cp-new-hero-right">
            <img
              src="/Frame 170.svg"
              alt="Certified Nutritionist"
              className="cp-new-hero-img"
            />
          </div>
        </div>

        {/* Stats bar */}
        <div className="cp-new-hero-stats">
          <div className="cp-new-hero-stat">
            <span className="cp-new-hero-stat-icon"><i className="fa-solid fa-clock" /></span>
            <div className="cp-new-hero-stat-text">
              <span className="cp-new-hero-stat-val">3 Months</span>
              <span className="cp-new-hero-stat-label">Duration</span>
            </div>
          </div>
          <div className="cp-new-hero-stat">
            <span className="cp-new-hero-stat-icon"><i className="fa-solid fa-graduation-cap" /></span>
            <div className="cp-new-hero-stat-text">
              <span className="cp-new-hero-stat-val">12th Pass</span>
              <span className="cp-new-hero-stat-label">Eligible</span>
            </div>
          </div>
          <div className="cp-new-hero-stat">
            <span className="cp-new-hero-stat-icon"><i className="fa-solid fa-layer-group" /></span>
            <div className="cp-new-hero-stat-text">
              <span className="cp-new-hero-stat-val">17 Comprehensive</span>
              <span className="cp-new-hero-stat-label">Modules</span>
            </div>
          </div>
          <div className="cp-new-hero-stat">
            <span className="cp-new-hero-stat-icon"><i className="fa-solid fa-certificate" /></span>
            <div className="cp-new-hero-stat-text">
              <span className="cp-new-hero-stat-val">Certificate on</span>
              <span className="cp-new-hero-stat-label">Completion</span>
            </div>
          </div>
          <div className="cp-new-hero-stat">
            <span className="cp-new-hero-stat-icon"><i className="fa-solid fa-wallet" /></span>
            <div className="cp-new-hero-stat-text">
              <span className="cp-new-hero-stat-val">₹5,000</span>
              <span className="cp-new-hero-stat-label">Wallet Credit</span>
            </div>
          </div>
          <div className="cp-new-hero-stat">
            <span className="cp-new-hero-stat-icon"><i className="fa-solid fa-circle-user" /></span>
            <div className="cp-new-hero-stat-text">
              <span className="cp-new-hero-stat-val">MeriDiet Platform</span>
              <span className="cp-new-hero-stat-label">Profile Listing</span>
            </div>
          </div>
        </div>
      </section>

      {/* ── ALL COURSES LIST ── */}
      {allCourses.length > 0 && (
        <section className="cp-all-courses">
          <div className="container">
            <div className="cp-sec-head">
              <p className="cp-eyebrow" style={{ background: '#f0fdf4', color: '#16a34a' }}>All Courses</p>
              <h2 className="cp-sec-title">Browse All Nutrition Courses</h2>
              <p className="cp-sec-sub">From short focused topics to full certification programs — find the right course for you</p>
            </div>
            <div className="cp-clist">
              {allCourses.map(course => {
                const thumb  = youtubeThumbnail(course.intro_video_id, 'mq')
                const isSelf = course.slug === 'certified-nutritionist'
                return (
                  <Link key={course.id} to={isSelf ? '/nutritionist-course' : `/courses/${course.slug}`}
                    className="cp-clist-row" style={{ textDecoration: 'none' }}
                    onClick={isSelf ? (e) => { e.preventDefault(); document.getElementById('enroll')?.scrollIntoView({ behavior: 'smooth' }) } : undefined}>
                    {thumb ? (
                      <div className="cp-clist-thumb">
                        <img src={thumb} alt={course.title} loading="lazy" />
                        <div className="cp-clist-play"><i className="fa-solid fa-play" /></div>
                      </div>
                    ) : (
                      <div className="cp-clist-thumb cp-clist-thumb--no-video">
                        <i className="fa-solid fa-book-open" style={{ fontSize: 28, color: '#1E8E3E', opacity: .6 }} />
                      </div>
                    )}
                    <div className="cp-clist-body">
                      <div className="cp-clist-badges">
                        <span className={`cp-clist-badge cp-clist-badge--${course.type}`}>
                          {course.type === 'long' ? 'Long Course' : 'Short Course'}
                        </span>
                        {course.duration && <span className="cp-clist-badge cp-clist-badge--info">{course.duration}</span>}
                        {course.language && <span className="cp-clist-badge cp-clist-badge--lang">{course.language}</span>}
                      </div>
                      <h3 className="cp-clist-title">{course.title}</h3>
                      {course.description && <p className="cp-clist-desc">{course.description}</p>}
                      <div className="cp-clist-meta">
                        {course.eligibility && <span><i className="fa-solid fa-graduation-cap" /> {course.eligibility}</span>}
                        {course.emi_enabled ? <span><i className="fa-solid fa-credit-card" /> EMI available</span> : null}
                      </div>
                    </div>
                    <div className="cp-clist-right">
                      <div className="cp-clist-price">
                        {course.original_fee && <span className="cp-clist-price-old">₹{course.original_fee.toLocaleString('en-IN')}</span>}
                        <span className="cp-clist-price-now">₹{course.fee.toLocaleString('en-IN')}</span>
                      </div>
                      <span className="cp-clist-cta">Enroll Now →</span>
                    </div>
                  </Link>
                )
              })}
            </div>
          </div>
        </section>
      )}

      {/* ── WHY CHOOSE ── */}
      <section className="cp-why">
        <div className="container">
          <div className="cp-sec-head">
            <p className="cp-eyebrow">After Completion</p>
            <h2 className="cp-sec-title">More Than a Certification —<br />A Career Opportunity</h2>
            <p className="cp-sec-sub">Unlike traditional courses that end with a certificate, the MeriDiet program gives you everything to launch your career.</p>
          </div>
          <div className="cp-why-grid">
            {AFTER_COMPLETION.map((a, i) => (
              <div key={a.title} className="cp-why-card">
                <div className="cp-why-card-icon-wrap">
                  <i className={a.icon} />
                  <span className="cp-why-step">0{i + 1}</span>
                </div>
                <div>
                  <p className="cp-why-card-title">{a.title}</p>
                  <p className="cp-why-card-text">{a.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── WHO CAN JOIN ── */}
      <section className="cp-who">
        <div className="container">
          <div className="cp-sec-head">
            <p className="cp-eyebrow">Who can join?</p>
            <h2 className="cp-sec-title">This program is designed for you</h2>
            <p className="cp-sec-sub">Whether you're starting your career or looking for a new opportunity</p>
          </div>
          <div className="cp-who-grid">
            {WHO_CAN_JOIN.map(w => (
              <div key={w.label} className="cp-who-card">
                <span className="cp-who-emoji">{w.emoji}</span>
                <span>{w.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── COURSE HIGHLIGHTS ── */}
      <section className="cp-highlights">
        <div className="container cp-highlights-inner">
          <div className="cp-highlights-left">
            <p className="cp-eyebrow">At a glance</p>
            <h2 className="cp-sec-title" style={{ textAlign: 'left' }}>Course Highlights</h2>
            <p className="cp-sec-sub" style={{ textAlign: 'left' }}>Everything you need to know before you enrol</p>
            <a href="#enroll" className="cp-btn-green" style={{ marginTop: 28, display: 'inline-block' }}>Apply Now →</a>
          </div>
          <div className="cp-highlights-table">
            {HIGHLIGHTS.map(([feature, detail]) => (
              <div key={feature} className="cp-hl-row">
                <span className="cp-hl-feature">{feature}</span>
                <span className="cp-hl-detail">{detail}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── WHY STANDS OUT ── */}
      <section className="cp-standout">
        <div className="container">
          <div className="cp-sec-head">
            <p className="cp-eyebrow">What makes us different</p>
            <h2 className="cp-sec-title">Why This Program Stands Out</h2>
          </div>
          <div className="cp-standout-grid">
            {WHY_STANDS_OUT.map(w => (
              <div key={w.title} className="cp-standout-card">
                <div className="cp-standout-icon">{w.icon}</div>
                <h4>{w.title}</h4>
                <p>{w.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── ENROL ── */}
      <section className="cp-enroll" id="enroll">
        <div className="container">
          <div className="cp-sec-head">
            <p className="cp-eyebrow">Get started today</p>
            <h2 className="cp-sec-title">Ready to Build Your Career in Nutrition?</h2>
            <p className="cp-sec-sub">Join aspiring professionals taking the first step toward a career in nutrition</p>
          </div>

          <div className="cp-toggle">
            <button className={`cp-toggle-btn${tab === 'pay' ? ' active' : ''}`} onClick={() => setTab('pay')}>💳 Register &amp; Pay</button>
            <button className={`cp-toggle-btn${tab === 'enquiry' ? ' active' : ''}`} onClick={() => setTab('enquiry')}>💬 Make an Enquiry</button>
          </div>

          {tab === 'pay' && (
            <div className="cp-panel">
              <div className="cp-panel-l cp-panel-l--pay">
                <p className="cp-panel-eyebrow">What's included</p>
                <div className="cp-panel-price">
                  <span className="cp-panel-old-price">₹24,999</span>
                  <span className="cp-panel-amount">₹14,999</span>
                  <span className="cp-panel-note">One-time · EMI ₹4,999/month</span>
                </div>
                <ul className="cp-panel-includes">
                  {INCLUDES.map(i => <li key={i}><span>✓</span>{i}</li>)}
                </ul>
                <div className="cp-panel-seats">⚡ Limited seats — first come, first served</div>
              </div>

              <div className="cp-panel-r">
                {payStep === 'success' && (
                  <div className="cp-success">
                    <div className="cp-success-icon">{paidData?.paymentPlan === 'emi' ? '📅' : '🎉'}</div>
                    {paidData?.paymentPlan === 'emi' ? (<>
                      <h3>Installment {paidData.emiInstallmentsPaid} of {EMI_INSTALLMENTS} Paid!</h3>
                      <p>
                        Great start{paidData.name ? `, ${paidData.name}` : ''}! ₹{paidData.amount.toLocaleString('en-IN')} received.
                        {(paidData.emiInstallmentsPaid ?? 0) < EMI_INSTALLMENTS
                          ? ` You have ${EMI_INSTALLMENTS - (paidData.emiInstallmentsPaid ?? 0)} installment(s) remaining.`
                          : ' All installments complete — welcome to the program!'}
                      </p>
                      <p style={{ fontSize: 12, color: '#64748b', marginTop: 8 }}>Check your email for confirmation and payment details.</p>
                    </>) : (<>
                      <h3>Payment Successful!</h3>
                      <p>Welcome to the MeriDiet Certified Nutritionist Program{paidData ? `, ${paidData.name}` : ''}! Check your email for confirmation and next steps.</p>
                    </>)}
                    <button onClick={() => { setPayStep('form'); setPayOtpSent(false) }} className="cp-btn-green" style={{ marginTop: 20, border: 'none', cursor: 'pointer' }}>← Go Back</button>
                  </div>
                )}
                {payStep === 'pay_failed' && (
                  <div className="cp-success">
                    <div className="cp-success-icon">❌</div>
                    <h3>Payment Not Completed</h3>
                    <p>Your payment was not completed. No amount has been deducted. Please try again.</p>
                    <button onClick={() => { setPayStep('otp'); setPayError('') }} className="cp-pay-btn" style={{ marginTop: 20 }}>Try Again</button>
                  </div>
                )}
                {payStep === 'paying' && (
                  <div className="cp-success">
                    <div className="cp-success-icon">⏳</div>
                    <h3>Opening Payment…</h3>
                    <p>Please complete the payment in the Razorpay window that just opened.</p>
                  </div>
                )}
                {(payStep === 'form' || payStep === 'otp') && (
                  <form onSubmit={submitPayment} noValidate>
                    <div className="cp-form-head">
                      <h3>Register &amp; Pay</h3>
                      <p>{payStep === 'form' ? 'Fill in your details to get started.' : 'Enter the OTP sent to your phone.'}</p>
                    </div>

                    {payStep === 'form' && (<>
                      {/* ── Payment Plan Selector ── */}
                      <div style={{ marginBottom: 18 }}>
                        <p style={{ fontSize: 12.5, fontWeight: 700, color: '#374151', marginBottom: 8 }}>Payment Plan</p>
                        <div style={{ display: 'flex', gap: 10 }}>
                          {([
                            { value: 'full', icon: '💳', title: 'Full Payment', amount: `₹${COURSE_FEE.toLocaleString('en-IN')}`, note: 'Coupons applicable' },
                            { value: 'emi',  icon: '📅', title: 'EMI Plan',     amount: `₹${EMI_FIRST_INSTALLMENT.toLocaleString('en-IN')} + ₹${EMI_SUBSEQUENT_INSTALLMENT.toLocaleString('en-IN')} + ₹${EMI_SUBSEQUENT_INSTALLMENT.toLocaleString('en-IN')}`, note: `₹${EMI_TOTAL.toLocaleString('en-IN')} total` },
                          ] as const).map(opt => {
                            const active = payPlan === opt.value
                            return (
                              <div key={opt.value}
                                onClick={() => { setPayPlan(opt.value); if (opt.value === 'emi') removePayCoupon(); trackEvent('PaymentPlanSelected', { plan: opt.value, funnel_type: 'certification_course' }) }}
                                style={{
                                  flex: 1, padding: '12px 14px', borderRadius: 12, cursor: 'pointer', transition: 'all 0.18s',
                                  border: `2px solid ${active ? '#16a34a' : '#e5e7eb'}`,
                                  background: active ? '#f0fdf4' : '#fff',
                                  boxShadow: active ? '0 3px 12px rgba(22,163,74,0.15)' : 'none',
                                }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                                  <span style={{ fontSize: 16 }}>{opt.icon}</span>
                                  <span style={{ fontSize: 13, fontWeight: 700, color: active ? '#15803d' : '#374151' }}>{opt.title}</span>
                                  {active && <span style={{ marginLeft: 'auto', width: 8, height: 8, borderRadius: '50%', background: '#16a34a', flexShrink: 0 }} />}
                                </div>
                                <p style={{ margin: 0, fontSize: 14, fontWeight: 800, color: active ? '#15803d' : '#111827' }}>{opt.amount}</p>
                                <p style={{ margin: 0, fontSize: 11, color: active ? '#16a34a' : '#9ca3af', marginTop: 2 }}>{opt.note}</p>
                              </div>
                            )
                          })}
                        </div>
                      </div>

                      <div className="cp-field-group">
                        <div className="cp-field">
                          <label>Full Name <span>*</span></label>
                          <input type="text" placeholder="Your full name" value={payForm.name} onChange={setP('name')} required />
                        </div>
                        <div className="cp-field">
                          <label>Email Address <span>*</span></label>
                          <input type="email" placeholder="your@email.com" value={payForm.email} onChange={setP('email')} required />
                        </div>
                      </div>
                      <div className="cp-field">
                        <label>Phone Number <span>*</span></label>
                        <div className="cp-otp-row">
                          <input type="tel" placeholder="10-digit mobile number" value={payForm.phone} onChange={setP('phone')} maxLength={10} required />
                          <button type="button" className="cp-send-otp-btn" onClick={sendPayOtp} disabled={payOtpLoading || payOtpSent}>
                            {payOtpLoading ? '…' : payOtpSent ? 'Sent ✓' : 'Send OTP'}
                          </button>
                        </div>
                      </div>
                      {payOtpSent && (
                        <p className="cp-otp-hint">OTP sent to +91 {payForm.phone}. <button type="button" className="cp-resend-link" onClick={sendPayOtp} disabled={payOtpLoading}>Resend</button></p>
                      )}

                      {/* ── Coupon Code (full plan only) ── */}
                      {payPlan === 'full' && (
                        <div className="cp-field" style={{ marginTop: 8 }}>
                          <label>Coupon Code <span style={{ fontWeight: 400, color: '#9ca3af', fontSize: 11 }}>(optional)</span></label>
                          <div className="cp-otp-row">
                            <input
                              type="text"
                              placeholder="Enter coupon code"
                              value={payCouponInput}
                              onChange={(e) => {
                                const v = e.target.value.toUpperCase()
                                setPayCouponInput(v)
                                if (payCouponApplied) setPayCouponApplied(null)
                                setPayCouponError('')
                              }}
                              style={{ textTransform: 'uppercase', letterSpacing: '1px', fontFamily: 'monospace', fontWeight: 600 }}
                            />
                            <button
                              type="button"
                              className="cp-send-otp-btn"
                              onClick={applyPayCoupon}
                              disabled={payCouponLoading || !payCouponInput.trim() || !!payCouponApplied}
                            >
                              {payCouponLoading ? '…' : payCouponApplied ? 'Applied ✓' : 'Apply'}
                            </button>
                          </div>
                          {payCouponApplied && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6 }}>
                              <span style={{ fontSize: 13, color: '#16a34a', fontWeight: 600 }}>
                                ✓ <strong>{payCouponApplied.code}</strong> — you save ₹{payCouponApplied.discount.toLocaleString('en-IN')}
                              </span>
                              <button type="button" onClick={removePayCoupon} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: 12, padding: 0, fontWeight: 600 }}>Remove</button>
                            </div>
                          )}
                          {payCouponError && <p className="cp-field-error" style={{ marginTop: 4 }}>{payCouponError}</p>}
                        </div>
                      )}
                    </>)}

                    {payStep === 'otp' && (<>
                      <div className="cp-otp-back">
                        <span>Sending to +91 {payForm.phone}</span>
                        <button type="button" onClick={() => { setPayStep('form'); setPayError('') }}>Change</button>
                      </div>
                      <div className="cp-field">
                        <label>Enter OTP <span>*</span></label>
                        <input type="text" inputMode="numeric" maxLength={4} placeholder="Enter 4-digit OTP" value={payOtp} onChange={e => setPayOtp(e.target.value)} autoFocus required />
                      </div>
                      <p className="cp-otp-hint">
                        Didn't receive it? <button type="button" className="cp-resend-link" onClick={sendPayOtp} disabled={payOtpLoading}>{payOtpLoading ? 'Sending…' : 'Resend OTP'}</button>
                      </p>

                      {/* ── Price Summary ── */}
                      <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, padding: '14px 16px', marginTop: 8, marginBottom: 4 }}>
                        {payPlan === 'emi' ? (<>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: '#64748b', marginBottom: 8 }}>
                            <span>Payment Plan</span>
                            <span style={{ fontWeight: 700, color: '#374151' }}>₹{EMI_FIRST_INSTALLMENT.toLocaleString('en-IN')} + ₹{EMI_SUBSEQUENT_INSTALLMENT.toLocaleString('en-IN')} + ₹{EMI_SUBSEQUENT_INSTALLMENT.toLocaleString('en-IN')}</span>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: '#64748b', marginBottom: 8 }}>
                            <span>Total Course Fee</span>
                            <span>₹{EMI_TOTAL.toLocaleString('en-IN')}</span>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 15, fontWeight: 800, color: '#0f172a', borderTop: '1px solid #e2e8f0', paddingTop: 10 }}>
                            <span>Pay Now (Installment 1 of {EMI_INSTALLMENTS})</span>
                            <span style={{ color: '#16a34a' }}>₹{EMI_FIRST_INSTALLMENT.toLocaleString('en-IN')}</span>
                          </div>
                        </>) : (<>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: '#64748b', marginBottom: payCouponApplied ? 8 : 0 }}>
                            <span>Course Fee</span>
                            <span>₹{COURSE_FEE.toLocaleString('en-IN')}</span>
                          </div>
                          {payCouponApplied && (<>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: '#16a34a', fontWeight: 600, marginBottom: 8 }}>
                              <span>Coupon ({payCouponApplied.code})</span>
                              <span>−₹{payCouponApplied.discount.toLocaleString('en-IN')}</span>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 15, fontWeight: 800, color: '#0f172a', borderTop: '1px solid #e2e8f0', paddingTop: 10 }}>
                              <span>You Pay</span>
                              <span style={{ color: '#16a34a' }}>₹{payCouponApplied.finalAmount.toLocaleString('en-IN')}</span>
                            </div>
                          </>)}
                        </>)}
                      </div>
                    </>)}

                    {payError && <p className="cp-field-error">{payError}</p>}

                    {payStep === 'form' && payOtpSent && (
                      <button type="button" className="cp-btn-green" style={{ width: '100%', marginTop: 4, padding: '13px', border: 'none', borderRadius: 10, fontSize: 15, cursor: 'pointer' }} onClick={() => setPayStep('otp')}>
                        Continue →
                      </button>
                    )}
                    {payStep === 'otp' && (
                      <button type="submit" className="cp-pay-btn" disabled={payLoading}>
                        {payLoading ? 'Please wait…' : payPlan === 'emi'
                          ? `🔒 Pay ₹${EMI_FIRST_INSTALLMENT.toLocaleString('en-IN')} (Installment 1 of ${EMI_INSTALLMENTS})`
                          : `🔒 Pay ₹${(payCouponApplied?.finalAmount ?? COURSE_FEE).toLocaleString('en-IN')} Securely`}
                      </button>
                    )}
                    <p className="cp-field-note">Powered by Razorpay · 100% secure</p>
                  </form>
                )}
              </div>
            </div>
          )}

          {tab === 'enquiry' && (
            <div className="cp-panel">
              <div className="cp-panel-l cp-panel-l--enq">
                <p className="cp-panel-eyebrow" style={{ color: '#86efac' }}>We're here to help</p>
                <h3 className="cp-enq-h3">Have questions?<br />Talk to our team.</h3>
                <p className="cp-enq-p">Fill the form and our team will personally call you — covering curriculum, fees, batch dates and career outcomes.</p>
                <div className="cp-enq-items">
                  {[['📞','Personal callback within 24 hours'],['💬','WhatsApp support available'],['🌐','Hindi & English support'],['📅','First batch — enrolling now']].map(([ic, tx]) => (
                    <div key={tx} className="cp-enq-item"><span>{ic}</span><span>{tx}</span></div>
                  ))}
                </div>
              </div>

              <div className="cp-panel-r">
                {enqStep === 'success' && (
                  <div className="cp-success">
                    <div className="cp-success-icon">✅</div>
                    <h3>Enquiry Received!</h3>
                    <p>Our team will call you within 24 hours to answer all your questions about the course.</p>
                    <button onClick={() => { setEnqStep('form'); setEnqOtpSent(false) }} className="cp-btn-green" style={{ marginTop: 20, border: 'none', cursor: 'pointer' }}>← Submit Another</button>
                  </div>
                )}
                {(enqStep === 'form' || enqStep === 'otp') && (
                  <form onSubmit={submitEnquiry} noValidate>
                    <div className="cp-form-head">
                      <h3>Enquiry Form</h3>
                      <p>{enqStep === 'form' ? 'Our counsellor will reach out personally.' : 'Enter the OTP sent to your phone.'}</p>
                    </div>

                    {enqStep === 'form' && (<>
                      <div className="cp-field-group">
                        <div className="cp-field">
                          <label>Full Name <span>*</span></label>
                          <input type="text" placeholder="Your full name" value={enqForm.name} onChange={setE('name')} required />
                        </div>
                        <div className="cp-field">
                          <label>Email Address <span>*</span></label>
                          <input type="email" placeholder="your@email.com" value={enqForm.email} onChange={setE('email')} required />
                        </div>
                      </div>
                      <div className="cp-field">
                        <label>Phone Number <span>*</span></label>
                        <div className="cp-otp-row">
                          <input type="tel" placeholder="10-digit mobile number" value={enqForm.phone} onChange={setE('phone')} maxLength={10} required />
                          <button type="button" className="cp-send-otp-btn" onClick={sendEnqOtp} disabled={enqOtpLoading || enqOtpSent}>
                            {enqOtpLoading ? '…' : enqOtpSent ? 'Sent ✓' : 'Send OTP'}
                          </button>
                        </div>
                      </div>
                      {enqOtpSent && (
                        <p className="cp-otp-hint">OTP sent to +91 {enqForm.phone}. <button type="button" className="cp-resend-link" onClick={sendEnqOtp} disabled={enqOtpLoading}>Resend</button></p>
                      )}
                      <div className="cp-field">
                        <label>Highest Qualification</label>
                        <select value={enqForm.qualification} onChange={setE('qualification')}>
                          <option value="">Select your qualification</option>
                          <option>10th / High School</option><option>12th / Intermediate</option>
                          <option>Diploma</option><option>Bachelor's Degree</option>
                          <option>Master's Degree</option><option>PhD / Doctorate</option>
                        </select>
                      </div>
                      <div className="cp-field">
                        <label>Your Query <span style={{ fontWeight: 400, color: '#9ca3af' }}>(optional)</span></label>
                        <textarea placeholder="What would you like to know about the course?" value={enqForm.message} onChange={setE('message')} rows={3} />
                      </div>
                    </>)}

                    {enqStep === 'otp' && (<>
                      <div className="cp-otp-back">
                        <span>Sending to +91 {enqForm.phone}</span>
                        <button type="button" onClick={() => { setEnqStep('form'); setEnqError('') }}>Change</button>
                      </div>
                      <div className="cp-field">
                        <label>Enter OTP <span>*</span></label>
                        <input type="text" inputMode="numeric" maxLength={4} placeholder="Enter 4-digit OTP" value={enqOtp} onChange={e => setEnqOtp(e.target.value)} autoFocus required />
                      </div>
                      <p className="cp-otp-hint">
                        Didn't receive it? <button type="button" className="cp-resend-link" onClick={sendEnqOtp} disabled={enqOtpLoading}>{enqOtpLoading ? 'Sending…' : 'Resend OTP'}</button>
                      </p>
                    </>)}

                    {enqError && <p className="cp-field-error">{enqError}</p>}

                    {enqStep === 'form' && enqOtpSent && (
                      <button type="button" className="cp-enq-btn" style={{ marginTop: 4 }} onClick={() => setEnqStep('otp')}>
                        Continue →
                      </button>
                    )}
                    {enqStep === 'otp' && (
                      <button type="submit" className="cp-enq-btn" disabled={enqLoading}>
                        {enqLoading ? 'Submitting…' : 'Submit Enquiry →'}
                      </button>
                    )}
                    <p className="cp-field-note">No spam, ever. We'll only call once.</p>
                  </form>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ── FAQ ── */}
      <section className="cp-faq">
        <div className="container cp-faq-wrap">
          <div className="cp-sec-head">
            <p className="cp-eyebrow">Got questions?</p>
            <h2 className="cp-sec-title">Frequently Asked Questions</h2>
          </div>
          <div className="cp-faq-list">
            {FAQS.map((f, i) => (
              <div key={i} className={`cp-faq-item${openFaq === i ? ' open' : ''}`}>
                <button className="cp-faq-q" onClick={() => setOpenFaq(openFaq === i ? null : i)}>
                  {f.q}
                  <span className="cp-faq-icon">{openFaq === i ? '−' : '+'}</span>
                </button>
                {openFaq === i && <div className="cp-faq-a">{f.a}</div>}
              </div>
            ))}
          </div>
        </div>
      </section>

    </main>
  )
}
