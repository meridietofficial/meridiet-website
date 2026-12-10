import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import SEO from '../components/SEO'
import courseApi, { type CourseItem } from '../api/course'

const fmtRupees = (n: number) => '₹' + n.toLocaleString('en-IN')

function CourseVideo({ videoId }: { videoId: string }) {
  const [playing, setPlaying] = useState(false)
  const thumb = `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`
  return (
    <div className="cp-video-wrap" onClick={() => setPlaying(true)}>
      {playing ? (
        <iframe
          className="cp-video-iframe"
          src={`https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0`}
          title="Course Introduction"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      ) : (
        <>
          <img src={thumb} alt="Course Introduction" className="cp-video-thumb" />
          <div className="cp-video-overlay">
            <div className="cp-video-play"><i className="fa-solid fa-play" /></div>
            <p className="cp-video-play-label">Watch Course Introduction</p>
          </div>
        </>
      )}
    </div>
  )
}

type EnquiryStep = 'form' | 'otp' | 'done'

function EnquiryForm({ course }: { course: CourseItem }) {
  const [step, setStep] = useState<EnquiryStep>('form')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [otp, setOtp] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [countdown, setCountdown] = useState(0)

  useEffect(() => {
    if (countdown <= 0) return
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000)
    return () => clearTimeout(t)
  }, [countdown])

  const sendOtp = async () => {
    if (!name.trim() || !email.trim() || !phone.trim()) {
      setError('Please fill all required fields.')
      return
    }
    setLoading(true); setError('')
    try {
      await courseApi.sendOtp({ phone: phone.trim() })
      setStep('otp')
      setCountdown(60)
    } catch (e: unknown) {
      setError((e as Error).message || 'Failed to send OTP.')
    } finally { setLoading(false) }
  }

  const submit = async () => {
    if (!otp.trim()) { setError('Please enter the OTP.'); return }
    setLoading(true); setError('')
    try {
      await courseApi.submitEnquiry({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        otp: otp.trim(),
        course_id: course.id,
        message: message.trim() || undefined,
      })
      setStep('done')
    } catch (e: unknown) {
      setError((e as Error).message || 'Submission failed.')
    } finally { setLoading(false) }
  }

  if (step === 'done') {
    return (
      <div className="cd-enquiry-done">
        <div className="cd-enquiry-done-icon"><i className="fa-solid fa-circle-check" /></div>
        <h3>We'll be in touch!</h3>
        <p>Your enquiry has been submitted. Our team will contact you within 24 hours.</p>
      </div>
    )
  }

  return (
    <div className="cd-enquiry-form">
      <h3 className="cd-enquiry-title">Get More Information</h3>
      <p className="cd-enquiry-sub">Fill in your details and we'll contact you.</p>
      {error && <div className="cd-error">{error}</div>}

      {step === 'form' && (
        <>
          <input className="cd-input" value={name}  onChange={(e) => setName(e.target.value)}  placeholder="Full Name *" />
          <input className="cd-input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email Address *" type="email" />
          <input className="cd-input" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Mobile Number (10 digits) *" type="tel" />
          <textarea className="cd-input cd-textarea" value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Any specific questions? (optional)" rows={3} />
          <button className="cd-btn-primary" onClick={sendOtp} disabled={loading}>
            {loading ? 'Sending OTP…' : 'Send OTP & Continue'}
          </button>
        </>
      )}

      {step === 'otp' && (
        <>
          <p className="cd-otp-hint">OTP sent to <strong>{phone}</strong></p>
          <input className="cd-input" value={otp} onChange={(e) => setOtp(e.target.value)} placeholder="Enter 6-digit OTP" maxLength={6} />
          <button className="cd-btn-primary" onClick={submit} disabled={loading}>
            {loading ? 'Submitting…' : 'Submit Enquiry'}
          </button>
          <div className="cd-resend">
            {countdown > 0
              ? <span>Resend OTP in {countdown}s</span>
              : <button className="cd-btn-link" onClick={() => { setCountdown(60); sendOtp() }}>Resend OTP</button>}
          </div>
        </>
      )}
    </div>
  )
}

export default function CourseDetail() {
  const { slug } = useParams<{ slug: string }>()
  const navigate  = useNavigate()
  const [course, setCourse] = useState<CourseItem | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!slug) return
    // Redirect legacy slug to existing rich page
    if (slug === 'certified-nutritionist') {
      navigate('/nutritionist-course', { replace: true })
      return
    }
    courseApi.getCourse(slug)
      .then((res) => setCourse(res.data))
      .catch(() => setError('Course not found.'))
      .finally(() => setLoading(false))
  }, [slug, navigate])

  if (loading) {
    return (
      <div className="cd-state">
        <div className="cd-spinner" />
        <p>Loading course…</p>
      </div>
    )
  }

  if (error || !course) {
    return (
      <div className="cd-state">
        <i className="fa-solid fa-triangle-exclamation cd-state-icon" style={{ color: '#ef4444' }} />
        <p>{error || 'Course not found.'}</p>
        <Link to="/courses" className="cd-back-link">← Back to Courses</Link>
      </div>
    )
  }

  return (
    <>
      <SEO
        title={`${course.title} — MeriDiet`}
        description={course.description || `Enroll in ${course.title} by MeriDiet. Learn nutrition professionally.`}
        canonical={`/courses/${course.slug}`}
      />

      <main className="cd-page">
        <div className="cd-breadcrumb">
          <div className="cd-container">
            <Link to="/courses">Courses</Link>
            <i className="fa-solid fa-chevron-right" />
            <span>{course.title}</span>
          </div>
        </div>

        <div className="cd-container cd-layout">
          {/* ── Left column ── */}
          <div className="cd-main">
            <div className="cd-tags">
              <span className={`cd-badge cd-badge-${course.type}`}>
                {course.type === 'long' ? 'Long Course' : 'Short Course'}
              </span>
              {course.duration && <span className="cd-badge cd-badge-info">{course.duration}</span>}
            </div>
            <h1 className="cd-title">{course.title}</h1>
            {course.description && <p className="cd-desc">{course.description}</p>}

            {/* Meta pills */}
            <div className="cd-meta-row">
              {course.language    && <div className="cd-meta-pill"><i className="fa-solid fa-language" /> {course.language}</div>}
              {course.eligibility && <div className="cd-meta-pill"><i className="fa-solid fa-graduation-cap" /> {course.eligibility}</div>}
              {course.emi_enabled ? <div className="cd-meta-pill"><i className="fa-solid fa-credit-card" /> EMI available</div> : null}
            </div>

            {/* Video */}
            {course.intro_video_id && (
              <div style={{ marginTop: '32px' }}>
                <h2 className="cd-section-title">Course Introduction</h2>
                <CourseVideo videoId={course.intro_video_id} />
              </div>
            )}
          </div>

          {/* ── Right sticky sidebar ── */}
          <div className="cd-sidebar">
            <div className="cd-price-card">
              <div className="cd-price-row">
                <span className="cd-price-current">{fmtRupees(course.fee)}</span>
                {course.original_fee && (
                  <span className="cd-price-original">{fmtRupees(course.original_fee)}</span>
                )}
              </div>
              {course.original_fee && (
                <div className="cd-discount-badge">
                  {Math.round((1 - course.fee / course.original_fee) * 100)}% OFF
                </div>
              )}
              {course.emi_enabled && (
                <p className="cd-emi-note">EMI available • Pay in installments</p>
              )}
            </div>

            <EnquiryForm course={course} />
          </div>
        </div>
      </main>

      <style>{`
        .cd-page { background: #f8faf8; min-height: 60vh; padding-bottom: 80px; }

        .cd-breadcrumb { background: #fff; border-bottom: 1px solid #e8ede9; padding: 12px 20px; font-size: 13px; }
        .cd-breadcrumb a { color: #1E8E3E; text-decoration: none; font-weight: 600; }
        .cd-breadcrumb i { margin: 0 8px; color: #9ca3af; font-size: 10px; }
        .cd-breadcrumb span { color: #6b7280; }

        .cd-container { max-width: 1100px; margin: 0 auto; padding: 0 20px; }
        .cd-layout { display: grid; grid-template-columns: 1fr 360px; gap: 32px; padding-top: 36px; align-items: start; }

        .cd-tags { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 14px; }
        .cd-badge { font-size: 12px; font-weight: 700; border-radius: 20px; padding: 4px 12px; border: 1px solid; }
        .cd-badge-long  { background: #f0fdf4; color: #16a34a; border-color: #bbf7d0; }
        .cd-badge-short { background: #fffbeb; color: #d97706; border-color: #fde68a; }
        .cd-badge-info  { background: #eff6ff; color: #2563eb; border-color: #bfdbfe; }

        .cd-title { font-size: clamp(22px, 4vw, 36px); font-weight: 900; color: #111827; margin: 0 0 14px; line-height: 1.25; }
        .cd-desc  { font-size: 15px; color: #4b5563; line-height: 1.7; margin: 0 0 20px; }

        .cd-meta-row { display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 28px; }
        .cd-meta-pill {
          display: flex; align-items: center; gap: 7px;
          font-size: 13px; font-weight: 600; color: #374151;
          background: #fff; border: 1px solid #e8ede9;
          border-radius: 20px; padding: 6px 14px;
        }
        .cd-meta-pill i { color: #1E8E3E; }

        .cd-section-title { font-size: 18px; font-weight: 800; color: #111827; margin: 0 0 14px; }

        /* Sidebar */
        .cd-sidebar { position: sticky; top: 90px; }

        .cd-price-card {
          background: #fff; border-radius: 16px; padding: 20px 22px;
          border: 1px solid #e8ede9; box-shadow: 0 2px 12px rgba(0,0,0,0.06);
          margin-bottom: 16px;
        }
        .cd-price-row { display: flex; align-items: baseline; gap: 10px; margin-bottom: 6px; }
        .cd-price-current  { font-size: 32px; font-weight: 900; color: #1E8E3E; }
        .cd-price-original { font-size: 16px; color: #9ca3af; text-decoration: line-through; }
        .cd-discount-badge {
          display: inline-block;
          background: #dcfce7; color: #16a34a; font-weight: 800; font-size: 12px;
          border-radius: 20px; padding: 3px 12px; margin-bottom: 8px;
        }
        .cd-emi-note { font-size: 12.5px; color: #6b7280; margin: 6px 0 0; }

        /* Enquiry form */
        .cd-enquiry-form {
          background: #fff; border-radius: 16px; padding: 22px;
          border: 1px solid #e8ede9; box-shadow: 0 2px 12px rgba(0,0,0,0.06);
        }
        .cd-enquiry-title { font-size: 16px; font-weight: 800; color: #111827; margin: 0 0 4px; }
        .cd-enquiry-sub   { font-size: 13px; color: #6b7280; margin: 0 0 16px; }
        .cd-input {
          width: 100%; border: 1.5px solid #e5e7eb; border-radius: 10px;
          padding: 10px 14px; font-size: 13.5px; outline: none; display: block;
          margin-bottom: 10px; color: #111827; background: #fafafa;
          transition: border-color 0.2s;
        }
        .cd-input:focus { border-color: #1E8E3E; background: #fff; }
        .cd-textarea { resize: vertical; min-height: 80px; }
        .cd-btn-primary {
          width: 100%; padding: 12px; border: none; border-radius: 10px;
          background: linear-gradient(135deg, #1E8E3E 0%, #0d5c26 100%);
          color: #fff; font-size: 14px; font-weight: 700; cursor: pointer;
          transition: opacity 0.2s;
        }
        .cd-btn-primary:disabled { opacity: 0.6; cursor: not-allowed; }
        .cd-otp-hint { font-size: 13px; color: #6b7280; margin: 0 0 10px; }
        .cd-resend { text-align: center; margin-top: 10px; font-size: 12.5px; color: #9ca3af; }
        .cd-btn-link { background: none; border: none; color: #1E8E3E; font-weight: 700; font-size: 12.5px; cursor: pointer; padding: 0; }
        .cd-error { background: #fef2f2; color: #ef4444; border-radius: 8px; padding: 10px 14px; font-size: 13px; margin-bottom: 10px; }

        .cd-enquiry-done { text-align: center; background: #fff; border-radius: 16px; padding: 32px 22px; border: 1px solid #bbf7d0; }
        .cd-enquiry-done-icon { font-size: 48px; color: #16a34a; margin-bottom: 12px; }
        .cd-enquiry-done h3 { font-size: 18px; font-weight: 800; color: #111827; margin: 0 0 8px; }
        .cd-enquiry-done p  { font-size: 13.5px; color: #6b7280; margin: 0; line-height: 1.6; }

        .cd-state { text-align: center; padding: 100px 20px; }
        .cd-spinner {
          width: 44px; height: 44px; border: 3px solid #e5e7eb;
          border-top-color: #1E8E3E; border-radius: 50%;
          animation: cd-spin 0.7s linear infinite; margin: 0 auto 16px;
        }
        .cd-state-icon { font-size: 48px; color: #9ca3af; margin-bottom: 16px; display: block; }
        .cd-state p  { font-size: 15px; color: #6b7280; margin: 0 0 16px; }
        .cd-back-link { color: #1E8E3E; font-weight: 600; text-decoration: none; font-size: 14px; }
        @keyframes cd-spin { to { transform: rotate(360deg); } }

        @media (max-width: 768px) {
          .cd-layout { grid-template-columns: 1fr; }
          .cd-sidebar { position: static; }
        }
      `}</style>
    </>
  )
}
