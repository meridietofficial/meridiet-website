import { useState, useRef, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import dietitianApi, { uploadDocuments } from '../api/dietitian'
import { dietitianRegOtpApi, dietitianRegistrationFeeApi } from '../api/payment'
import { normalizeImageFile, normalizeDocumentFile } from '../utils/imageUtils'
import { ApiError } from '../api/client'
import { useToast } from '../context/ToastContext'
import { useAuth } from '../context/AuthContext'
import AuthModal from '../components/AuthModal'
import { IN_STATES } from '../data/indiaCities'
import SearchableSelect from '../components/SearchableSelect'
import type { SelectOption } from '../components/SearchableSelect'
import SpecializationInput from '../components/SpecializationInput'
import { trackEvent, trackInitiateCheckout, trackPurchase, trackCompleteRegistration } from '../utils/analytics'
import { loadRazorpay } from '../utils/loadRazorpay'
import SEO from '../components/SEO'

/* ── Session storage key for form data (text fields only) ── */
const STORAGE_KEY = 'md_dietitian_onboarding'

/* ── URL → step number map ── */
const STEP_MAP: Record<string, number> = {
  '/for-dietitians/basic-info':      1,
  '/for-dietitians/qualification':   2,
  '/for-dietitians/document-upload': 3,
  '/for-dietitians/payment':         4,
}
const STEP_PATHS = [
  '',
  '/for-dietitians/basic-info',
  '/for-dietitians/qualification',
  '/for-dietitians/document-upload',
  '/for-dietitians/payment',
]

const STEPS = [
  { num: 1, label: 'Basic Info' },
  { num: 2, label: 'Qualifications' },
  { num: 3, label: 'Documents' },
  { num: 4, label: 'Payment' },
]

const REG_FEATURES = [
  { icon: 'fa-solid fa-tag',            text: 'White Label Diet Charts with your branding' },
  { icon: 'fa-solid fa-video',          text: 'Online Appointments & Video Consultations' },
  { icon: 'fa-solid fa-users',          text: 'Manage Online + Offline Clients in one place' },
  { icon: 'fa-solid fa-calendar-check', text: 'Appointment & Follow-up Tracking' },
  { icon: 'fa-solid fa-wallet',         text: 'Earnings Dashboard & Payout Management' },
  { icon: 'fa-solid fa-shield-halved',  text: 'Verified Dietitian Badge on your profile' },
  { icon: 'fa-solid fa-headset',        text: 'Dedicated Support at every step' },
  { icon: 'fa-solid fa-infinity',       text: 'Lifetime access — no monthly fees ever' },
]

/* ── Degrees ── */
const DEGREES: SelectOption[] = [
  { value: '', label: 'Undergraduate Degrees', isGroup: true },
  { value: 'B.Sc. Nutrition & Dietetics',            label: 'B.Sc. Nutrition & Dietetics' },
  { value: 'B.Sc. Food Science & Nutrition',         label: 'B.Sc. Food Science & Nutrition' },
  { value: 'B.Sc. Clinical Nutrition',               label: 'B.Sc. Clinical Nutrition' },
  { value: 'B.Sc. Dietetics',                        label: 'B.Sc. Dietetics' },
  { value: 'B.Sc. Food & Nutrition',                 label: 'B.Sc. Food & Nutrition' },
  { value: 'B.Sc. Food Technology',                  label: 'B.Sc. Food Technology' },
  { value: 'B.Sc. Home Science (Nutrition)',          label: 'B.Sc. Home Science (Nutrition)' },
  { value: 'B.Sc. Home Science (Food & Nutrition)',   label: 'B.Sc. Home Science (Food & Nutrition)' },
  { value: 'B.Sc. Biochemistry',                     label: 'B.Sc. Biochemistry' },
  { value: 'B.Sc. Biotechnology',                    label: 'B.Sc. Biotechnology' },
  { value: 'B.Sc. Agriculture (Food Science)',        label: 'B.Sc. Agriculture (Food Science)' },
  { value: 'B.H.Sc. Home Science',                   label: 'B.H.Sc. Home Science' },

  { value: '', label: 'Postgraduate Degrees', isGroup: true },
  { value: 'M.Sc. Nutrition & Dietetics',            label: 'M.Sc. Nutrition & Dietetics' },
  { value: 'M.Sc. Clinical Nutrition & Dietetics',   label: 'M.Sc. Clinical Nutrition & Dietetics' },
  { value: 'M.Sc. Food Science & Nutrition',         label: 'M.Sc. Food Science & Nutrition' },
  { value: 'M.Sc. Food & Nutrition',                 label: 'M.Sc. Food & Nutrition' },
  { value: 'M.Sc. Dietetics',                        label: 'M.Sc. Dietetics' },
  { value: 'M.Sc. Food Technology',                  label: 'M.Sc. Food Technology' },
  { value: 'M.Sc. Home Science (Food & Nutrition)',   label: 'M.Sc. Home Science (Food & Nutrition)' },
  { value: 'M.Sc. Sports Nutrition',                 label: 'M.Sc. Sports Nutrition' },
  { value: 'M.Sc. Public Health Nutrition',          label: 'M.Sc. Public Health Nutrition' },
  { value: 'M.Sc. Community Nutrition',              label: 'M.Sc. Community Nutrition' },
  { value: 'M.Sc. Human Nutrition',                  label: 'M.Sc. Human Nutrition' },
  { value: 'M.Sc. Maternal & Child Nutrition',       label: 'M.Sc. Maternal & Child Nutrition' },
  { value: 'M.Sc. Biochemistry',                     label: 'M.Sc. Biochemistry' },
  { value: 'M.Sc. Applied Nutrition',                label: 'M.Sc. Applied Nutrition' },

  { value: '', label: 'PG Diploma & Diploma', isGroup: true },
  { value: 'PG Diploma in Dietetics',                          label: 'PG Diploma in Dietetics' },
  { value: 'PG Diploma in Clinical Nutrition & Dietetics',     label: 'PG Diploma in Clinical Nutrition & Dietetics' },
  { value: 'PG Diploma in Nutrition & Dietetics',              label: 'PG Diploma in Nutrition & Dietetics' },
  { value: 'PG Diploma in Sports Nutrition',                   label: 'PG Diploma in Sports Nutrition' },
  { value: 'PG Diploma in Food Science & Nutrition',           label: 'PG Diploma in Food Science & Nutrition' },
  { value: 'PG Diploma in Dietetics & Applied Nutrition',      label: 'PG Diploma in Dietetics & Applied Nutrition' },
  { value: 'PG Diploma in Child Nutrition & Dietetics',        label: 'PG Diploma in Child Nutrition & Dietetics' },
  { value: 'PG Diploma in Diabetes Education',                 label: 'PG Diploma in Diabetes Education' },
  { value: 'PG Diploma in Community Nutrition',                label: 'PG Diploma in Community Nutrition' },
  { value: 'PGDDN – PG Diploma in Dietetics & Nutrition (IGNOU)', label: 'PGDDN – PG Diploma in Dietetics & Nutrition (IGNOU)' },
  { value: 'Diploma in Nutrition & Health Education (DNHE)',   label: 'Diploma in Nutrition & Health Education (DNHE)' },
  { value: 'Diploma in Dietetics & Nutrition',                 label: 'Diploma in Dietetics & Nutrition' },

  { value: '', label: 'Doctorate', isGroup: true },
  { value: 'Ph.D. Nutrition',                        label: 'Ph.D. Nutrition' },
  { value: 'Ph.D. Food Science & Nutrition',         label: 'Ph.D. Food Science & Nutrition' },
  { value: 'Ph.D. Clinical Nutrition',               label: 'Ph.D. Clinical Nutrition' },
  { value: 'Ph.D. Nutritional Biochemistry',         label: 'Ph.D. Nutritional Biochemistry' },
  { value: 'Ph.D. Food & Nutrition',                 label: 'Ph.D. Food & Nutrition' },
  { value: 'Ph.D. Dietetics',                        label: 'Ph.D. Dietetics' },
  { value: 'Ph.D. Home Science (Nutrition)',          label: 'Ph.D. Home Science (Nutrition)' },

  { value: '', label: 'Medical Degrees', isGroup: true },
  { value: 'MBBS',                                   label: 'MBBS' },
  { value: 'MD Medicine',                            label: 'MD Medicine' },
  { value: 'MD Biochemistry',                        label: 'MD Biochemistry' },
  { value: 'DNB (General Medicine)',                 label: 'DNB (General Medicine)' },

  { value: '', label: 'Professional Certifications', isGroup: true },
  { value: 'Certified Diabetes Educator (CDE)',      label: 'Certified Diabetes Educator (CDE)' },
  { value: 'Certified Sports Nutritionist',          label: 'Certified Sports Nutritionist' },
  { value: 'Certified Nutrition Specialist (CNS)',   label: 'Certified Nutrition Specialist (CNS)' },
  { value: 'Registered Dietitian (RD)',              label: 'Registered Dietitian (RD)' },
  { value: 'Other',                                  label: 'Other' },
]

const EXPERIENCE_OPTIONS = [
  { value: 'Less than 1 year', label: '< 1 Year',   sub: 'Fresher' },
  { value: '1 – 3 years',      label: '1 – 3 Yrs',  sub: 'Junior'  },
  { value: '3 – 5 years',      label: '3 – 5 Yrs',  sub: 'Mid-level' },
  { value: '5 – 10 years',     label: '5 – 10 Yrs', sub: 'Senior'  },
  { value: '10+ years',        label: '10+ Yrs',    sub: 'Expert'  },
]

type Form = {
  fullName: string; email: string; phone: string
  city: string; state: string; stateCode: string; password: string
  qualification: string; experience: string; license: string
  specializations: string[]
  agreeTerms: boolean
}

const INIT: Form = {
  fullName: '', email: '', phone: '',
  city: '', state: '', stateCode: '', password: '',
  qualification: '', experience: '', license: '',
  specializations: [],
  agreeTerms: false,
}

function loadSaved(): Partial<Form> {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : {}
  } catch { return {} }
}

function saveData(data: Form) {
  try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify(data)) } catch {}
}

function clearSaved() {
  try { sessionStorage.removeItem(STORAGE_KEY) } catch {}
}

const Err = ({ msg }: { msg?: string }) =>
  msg ? <p className="jd2-err">⚠ {msg}</p> : null

export default function DietitianOnboarding() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const { showToast } = useToast()
  const { user, saveAuth } = useAuth()

  const step = STEP_MAP[pathname] ?? 1

  const [loginOpen, setLoginOpen]         = useState(false)
  const [showPassword, setShowPassword]   = useState(false)
  const [data, setData]                   = useState<Form>(() => ({ ...INIT, ...loadSaved() }))
  const [errors, setErrors]               = useState<Partial<Record<keyof Form, string>>>({})
  const [uploading, setUploading]         = useState(false)
  const [docError, setDocError]           = useState('')
  const [paymentLoading, setPaymentLoading] = useState(false)

  /* OTP state */
  const [phoneVerified, setPhoneVerified]       = useState(false)
  const [phoneVerifiedAt, setPhoneVerifiedAt]   = useState<number | null>(null)
  const [otpModalOpen, setOtpModalOpen]         = useState(false)
  const [otpDigits, setOtpDigits]               = useState(['', '', '', ''])
  const [otpLoading, setOtpLoading]             = useState(false)
  const [sendOtpLoading, setSendOtpLoading]     = useState(false)
  const [otpError, setOtpError]                 = useState('')
  const [otpTimer, setOtpTimer]                 = useState(0)

  const OTP_EXPIRY_MS = 10 * 60 * 1000 // 10 minutes

  useEffect(() => {
    if (otpTimer <= 0) return
    const id = window.setInterval(() => setOtpTimer(t => t - 1), 1000)
    return () => clearInterval(id)
  }, [otpTimer])

  const isPhoneVerificationExpired = () =>
    phoneVerifiedAt !== null && Date.now() - phoneVerifiedAt > OTP_EXPIRY_MS
  const otpRefs = [
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
  ]
  const [cities, setCities]           = useState<string[]>([])
  const [citiesLoading, setCitiesLoading] = useState(false)
  const [docs, setDocs]               = useState<Record<string, File | null>>({
    profilePhoto: null, degreeCert: null, regCert: null, idProof: null,
  })

  const fileRefs = {
    profilePhoto: useRef<HTMLInputElement>(null),
    degreeCert:   useRef<HTMLInputElement>(null),
    regCert:      useRef<HTMLInputElement>(null),
    idProof:      useRef<HTMLInputElement>(null),
  }

  /* Guard: if user lands on a later step without having filled earlier steps, redirect */
  useEffect(() => {
    if (user?.role === 'dietitian') return  // already registered — skip guards
    if (step > 1 && step < 4 && !data.fullName.trim()) {
      navigate('/for-dietitians/basic-info', { replace: true })
    } else if (step > 2 && step < 4 && !data.qualification.trim()) {
      navigate('/for-dietitians/qualification', { replace: true })
    }
  }, [step, data.fullName, data.qualification, navigate, user])


  /* countriesnow uses the pre-merger name for this UT */
  const COUNTRIESNOW_STATE_MAP: Record<string, string> = {
    'Dadra and Nagar Haveli and Daman and Diu': 'Dadra and Nagar Haveli',
  }

  /* Fetch cities whenever state changes */
  useEffect(() => {
    if (!data.state) { setCities([]); return }
    const apiState = COUNTRIESNOW_STATE_MAP[data.state] ?? data.state
    setCitiesLoading(true)
    setCities([])
    fetch(`https://countriesnow.space/api/v0.1/countries/state/cities/q?country=India&state=${encodeURIComponent(apiState)}`)
      .then(r => r.json())
      .then(res => { if (!res.error) setCities(res.data ?? []) })
      .catch(() => {})
      .finally(() => setCitiesLoading(false))
  }, [data.state])

  /* Persist text fields to sessionStorage on every change */
  useEffect(() => { saveData(data) }, [data])

  const set = (k: keyof Form, v: Form[keyof Form]) => {
    setData(p => ({ ...p, [k]: v }))
    setErrors(p => { const n = { ...p }; delete n[k]; return n })
    if (k === 'phone') { setPhoneVerified(false); setPhoneVerifiedAt(null) }
  }

  const validate = (s: number) => {
    const e: typeof errors = {}
    if (s === 1) {
      if (!data.fullName.trim())  e.fullName = 'Full name is required'
      if (!data.email.trim() || !/\S+@\S+\.\S+/.test(data.email)) e.email = 'Valid email is required'
      if (!data.phone.trim() || !/^\d{10}$/.test(data.phone))     e.phone = 'Valid 10-digit number required'
      else if (!phoneVerified)                                      e.phone = 'Please verify your phone number'
      if (!data.state.trim())    e.state    = 'State is required'
      if (!data.city.trim())     e.city     = 'City is required'
      if (!data.password.trim()) e.password = 'Password is required'
      else if (data.password.length < 8) e.password = 'Password must be at least 8 characters'
    }
    if (s === 2) {
      if (!data.qualification.trim()) e.qualification = 'Please select your degree'
      if (!data.license.trim())       e.license       = 'Registration number is required'
      if (!data.experience)           e.experience    = 'Experience is required'
    }
    if (s === 3) {
      if (!data.agreeTerms) e.agreeTerms = 'You must agree to the terms to continue'
    }
    return e
  }

  const sendOtp = async () => {
    setSendOtpLoading(true)
    setErrors(p => { const n = { ...p }; delete n.phone; return n })
    try {
      await dietitianRegOtpApi.sendOtp(data.phone)
      setOtpDigits(['', '', '', ''])
      setOtpError('')
      setOtpTimer(60)
      if (!otpModalOpen) setOtpModalOpen(true)
      setTimeout(() => otpRefs[0].current?.focus(), 100)
    } catch (err) {
      setErrors(p => ({ ...p, phone: err instanceof ApiError ? err.message : 'Failed to send OTP. Please try again.' }))
    } finally {
      setSendOtpLoading(false)
    }
  }

  const submitOtp = async () => {
    const otp = otpDigits.join('')
    if (otp.length < 4) { setOtpError('Please enter the 4-digit OTP'); return }
    setOtpLoading(true)
    setOtpError('')
    try {
      await dietitianRegOtpApi.verifyOtp(data.phone, otp)
      setPhoneVerified(true)
      setPhoneVerifiedAt(Date.now())
      setOtpModalOpen(false)
      setErrors(p => { const n = { ...p }; delete n.phone; return n })
    } catch (err) {
      setOtpError(err instanceof ApiError ? err.message : 'Invalid OTP. Please try again.')
    } finally {
      setOtpLoading(false)
    }
  }

  const goNext = async () => {
    // If logged in as a dietitian AND the form email matches their account → payment retry, skip to step 4
    // If form email is different → new account registration, fall through to normal flow
    if (step === 3 && user?.role === 'dietitian') {
      const isNewAccount = data.email && data.email.toLowerCase() !== (user.email ?? '').toLowerCase()
      if (!isNewAccount) {
        navigate(STEP_PATHS[4])
        return
      }
      // Different email → register new account normally below
    }

    const e = validate(step)
    if (Object.keys(e).length > 0) { setErrors(e); return }

    if (step === 3) {
      if (!docs.profilePhoto) { setDocError('Profile Photo is required'); return }
      if (!docs.degreeCert)   { setDocError('Degree Certificate is required'); return }
      if (!docs.idProof)      { setDocError('ID Proof is required'); return }
      setDocError('')
      setErrors({})

      /* ── Check phone verification hasn't expired ── */
      if (isPhoneVerificationExpired()) {
        setPhoneVerified(false)
        setPhoneVerifiedAt(null)
        showToast('Phone verification expired. Please re-verify your number.', 'error')
        navigate(STEP_PATHS[1])
        return
      }

      /* ── Upload docs → register ── */
      setUploading(true)
      try {
        const docUrls = await uploadDocuments(
          docs as Record<'profilePhoto' | 'degreeCert' | 'regCert' | 'idProof', File | null>
        )

        const regRes = await dietitianApi.register({
          fullName:           data.fullName,
          email:              data.email,
          phone:              data.phone,
          password:           data.password,
          state:              data.state,
          city:               data.city,
          experience:         data.experience,
          registrationNumber: data.license,
          specialization:     data.specializations.length ? data.specializations : [],
          degrees: [{ degree: data.qualification, institute: '', year: '' }],
          documents: {
            profilePhoto:            docUrls.profilePhoto,
            degreeCertificate:       docUrls.degreeCert,
            registrationCertificate: docUrls.regCert,
            idProof:                 docUrls.idProof,
          },
        })

        if (regRes.data.token) {
          saveAuth(regRes.data.user as Parameters<typeof saveAuth>[0], regRes.data.token)
        }

        clearSaved()
        trackEvent('DocumentsUploaded')
        trackEvent('dietitian_onboarding_complete')
        void openPayment()
      } catch (err) {
        const msg = err instanceof ApiError ? err.message : 'Something went wrong. Please try again.'
        if (msg.toLowerCase().includes('verif') && msg.toLowerCase().includes('phone')) {
          setPhoneVerified(false)
          setPhoneVerifiedAt(null)
          showToast('Phone verification expired. Please re-verify your number.', 'error')
          navigate(STEP_PATHS[1])
          return
        }
        showToast(msg, 'error')
      } finally {
        setUploading(false)
      }
      return
    }

    setErrors({})
    const STEP_COMPLETION_EVENTS: Record<number, string> = {
      1: 'BasicInfoCompleted',
      2: 'QualificationCompleted',
    }
    if (STEP_COMPLETION_EVENTS[step]) trackEvent(STEP_COMPLETION_EVENTS[step])
    window.scrollTo({ top: 0, behavior: 'smooth' })
    navigate(STEP_PATHS[step + 1])
  }

  const goBack = () => {
    if (step === 1) {
      navigate('/for-dietitians')
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' })
      navigate(STEP_PATHS[step - 1])
    }
  }

  const openPayment = async () => {
    setPaymentLoading(true)
    try {
      await loadRazorpay()
      const order = await dietitianRegistrationFeeApi.createOrder()
      if ((order.data as { already_active?: boolean }).already_active) {
        navigate('/dietitian/verification-submitted')
        return
      }
      const regFeeAmount = order.data.amount / 100
      const regFeeCurrency = order.data.currency ?? 'INR'
      trackInitiateCheckout({ value: regFeeAmount, currency: regFeeCurrency, funnel_type: 'dietitian_onboarding' })
      const rzp = new window.Razorpay({
        key:        order.data.key_id,
        amount:     order.data.amount,
        currency:   regFeeCurrency,
        order_id:   order.data.order_id,
        name:       'MeriDiet',
        description: 'Dietitian Registration Fee',
        image:      '/logo.png',
        theme:      { color: '#006B28' },
        handler: async (rzpRes: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
          try {
            await dietitianRegistrationFeeApi.verify({
              razorpay_order_id:   rzpRes.razorpay_order_id,
              razorpay_payment_id: rzpRes.razorpay_payment_id,
              razorpay_signature:  rzpRes.razorpay_signature,
            })
            trackPurchase({
              value:          regFeeAmount,
              currency:       regFeeCurrency,
              funnel_type:    'dietitian_onboarding',
              transaction_id: rzpRes.razorpay_order_id,
            })
            trackCompleteRegistration('dietitian_onboarding')
            navigate('/dietitian/verification-submitted')
          } catch {
            showToast('Payment received but verification failed. Please contact support.', 'error')
          } finally {
            setPaymentLoading(false)
          }
        },
        modal: {
          ondismiss: async () => {
            try { await dietitianRegistrationFeeApi.failed(order.data.order_id) } catch {}
            setPaymentLoading(false)
            navigate(STEP_PATHS[4])
          },
        },
      })
      rzp.open()
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Could not initiate payment. Please try again.', 'error')
      setPaymentLoading(false)
    }
  }

  return (
    <div className="jd2-page">
      <SEO noIndex={true} title="Dietitian Onboarding" description="Onboarding — private dietitian area." />

      {/* ── Stepper ── */}
      <div className="jd2-stepper-wrap">
        <div className="jd2-stepper">
          {STEPS.map((s, i) => {
            const done   = s.num < step
            const active = s.num === step
            return (
              <div key={s.num} className="jd2-step-item">
                {i > 0 && <div className={`jd2-step-line${done || active ? ' filled' : ''}`} />}
                <div className={`jd2-step-dot${active ? ' active' : ''}${done ? ' done' : ''}`}>
                  {done ? '✓' : s.num}
                </div>
                <span className={`jd2-step-lbl${active ? ' active' : ''}`}>{s.label}</span>
              </div>
            )
          })}
        </div>
      </div>

      {/* ── Form Card ── */}
      <div className="jd2-card-wrap">
        <div className="jd2-card">

          {/* Step header */}
          <div className="jd2-card-hd">
            <div className="jd2-card-icon">
              {step === 1
                ? <img src="/jd-step1-icon.png" alt="" style={{ width: 28, height: 28, objectFit: 'contain' }} />
                : step === 2
                ? <i className="fa-solid fa-briefcase" />
                : step === 3
                ? <i className="fa-solid fa-file-arrow-up" />
                : <i className="fa-solid fa-indian-rupee-sign" />}
            </div>
            <div>
              <h2 className="jd2-card-title">
                {step === 1 ? 'Basic Information'
                  : step === 2 ? 'Professional Details'
                  : step === 3 ? 'Document Upload'
                  : 'Activate Your Account'}
              </h2>
              <p className="jd2-card-sub">
                {step === 1 ? "Let's start with some basic details"
                  : step === 2 ? 'Tell us about your professional background'
                  : step === 3 ? 'Upload your documents to complete registration'
                  : 'One-time payment to go live on MeriDiet'}
              </p>
            </div>
          </div>

          {/* ── Step 1: Basic Information ── */}
          {step === 1 && (
            <div className="jd2-fields">
              <div className="jd2-row">
                <div className="jd2-field">
                  <label className="jd2-label">Full Name <span className="jd2-req">*</span></label>
                  <div className={`jd2-input-wrap${errors.fullName ? ' err' : ''}`}>
                    <i className="jd2-ico fa-regular fa-user" />
                    <input className="jd2-input" placeholder="Enter your full name"
                      value={data.fullName} onChange={e => set('fullName', e.target.value)} />
                  </div>
                  <Err msg={errors.fullName} />
                </div>
                <div className="jd2-field">
                  <label className="jd2-label">
                    Mobile Number <span className="jd2-req">*</span>
                    {phoneVerified && <span className="jd2-phone-verified">✓ Verified</span>}
                  </label>
                  <div className={`jd2-input-wrap${errors.phone ? ' err' : ''}`}>
                    <i className="jd2-ico fa-solid fa-phone" />
                    <input className="jd2-input" type="tel" placeholder="Enter your 10-digit number"
                      maxLength={10}
                      value={data.phone}
                      readOnly={phoneVerified}
                      onChange={e => set('phone', e.target.value.replace(/\D/g, ''))} />
                    {!phoneVerified && data.phone.length === 10 && (
                      <button type="button" className="jd2-send-otp-btn" onClick={sendOtp} disabled={sendOtpLoading}>
                        {sendOtpLoading ? '...' : 'Send OTP'}
                      </button>
                    )}
                  </div>
                  <Err msg={errors.phone} />
                </div>
              </div>

              <div className="jd2-row">
                <div className="jd2-field">
                  <label className="jd2-label">Email Address <span className="jd2-req">*</span></label>
                  <div className={`jd2-input-wrap${errors.email ? ' err' : ''}`}>
                    <i className="jd2-ico fa-regular fa-envelope" />
                    <input className="jd2-input" type="email" placeholder="Enter your email address"
                      value={data.email} onChange={e => set('email', e.target.value)} />
                  </div>
                  <Err msg={errors.email} />
                </div>
                <div className="jd2-field">
                  <label className="jd2-label">State <span className="jd2-req">*</span></label>
                  <SearchableSelect
                    options={IN_STATES.map(s => ({ value: s.isoCode, label: s.name }))}
                    value={data.stateCode}
                    onChange={code => {
                      const name = IN_STATES.find(s => s.isoCode === code)?.name ?? ''
                      setData(p => ({ ...p, stateCode: code, state: name, city: '' }))
                      setErrors(p => { const n = { ...p }; delete n.state; delete n.city; return n })
                    }}
                    placeholder="Select your state"
                    searchPlaceholder="Search state..."
                    hasError={!!errors.state}
                  />
                  <Err msg={errors.state} />
                </div>
              </div>

              <div className="jd2-row">
                <div className="jd2-field">
                  <label className="jd2-label">City <span className="jd2-req">*</span></label>
                  <SearchableSelect
                    options={cities.map(c => ({ value: c, label: c }))}
                    value={data.city}
                    onChange={city => set('city', city)}
                    placeholder={citiesLoading ? 'Loading cities…' : !data.state ? 'Select a state first' : 'Select your city'}
                    searchPlaceholder="Search city..."
                    disabled={!data.state || citiesLoading}
                    hasError={!!errors.city}
                  />
                  <Err msg={errors.city} />
                </div>
                <div className="jd2-field">
                  <label className="jd2-label">Password <span className="jd2-req">*</span></label>
                  <div className={`jd2-input-wrap${errors.password ? ' err' : ''}`}>
                    <i className="jd2-ico fa-solid fa-lock" />
                    <input className="jd2-input" type={showPassword ? 'text' : 'password'} placeholder="Minimum 8 characters"
                      value={data.password} onChange={e => set('password', e.target.value)} />
                    <button type="button" className="jd2-eye-btn" onClick={() => setShowPassword(p => !p)}>
                      <i className={`fa-regular ${showPassword ? 'fa-eye-slash' : 'fa-eye'}`} />
                    </button>
                  </div>
                  <Err msg={errors.password} />
                </div>
              </div>
            </div>
          )}

          {/* ── Step 2: Professional Details (qualifications only) ── */}
          {step === 2 && (
            <div className="jd2-fields">
              <div className="jd2-row">
                <div className="jd2-field">
                  <label className="jd2-label">
                    Highest Degree <span className="jd2-req">*</span>
                    <span className="jd2-tooltip-wrap">
                      <span className="jd2-tooltip-icon">ℹ</span>
                      <span className="jd2-tooltip-box">
                        Can't find your degree? Choose <strong>"Other"</strong> at the bottom of the list.
                      </span>
                    </span>
                  </label>
                  <SearchableSelect
                    options={DEGREES}
                    value={data.qualification}
                    onChange={v => set('qualification', v)}
                    placeholder="Select your degree"
                    searchPlaceholder="Search degree..."
                    hasError={!!errors.qualification}
                  />
                  <Err msg={errors.qualification} />
                </div>
                <div className="jd2-field">
                  <label className="jd2-label">
                    Registration Number <span className="jd2-req">*</span>
                    <span className="jd2-label-hint">(if not then fill N/A)</span>
                    <span className="jd2-tooltip-wrap">
                      <span className="jd2-tooltip-icon">ℹ</span>
                      <span className="jd2-tooltip-box">
                        Don't have a registration number? Type <strong>N/A</strong>
                      </span>
                    </span>
                  </label>
                  <div className={`jd2-input-wrap${errors.license ? ' err' : ''}`}>
                    <i className="jd2-ico fa-regular fa-id-card" />
                    <input className="jd2-input" placeholder="Enter registration number"
                      value={data.license} onChange={e => set('license', e.target.value)} />
                  </div>
                  <Err msg={errors.license} />
                </div>
              </div>

              <div className="jd2-field">
                <label className="jd2-label">Experience <span className="jd2-req">*</span></label>
                <div className={`jd2-exp-chips${errors.experience ? ' err' : ''}`}>
                  {EXPERIENCE_OPTIONS.map(opt => (
                    <button
                      key={opt.value}
                      type="button"
                      className={`jd2-exp-chip${data.experience === opt.value ? ' active' : ''}`}
                      onClick={() => set('experience', opt.value)}
                    >
                      <span className="jd2-exp-chip-label">{opt.label}</span>
                      <span className="jd2-exp-chip-sub">{opt.sub}</span>
                    </button>
                  ))}
                </div>
                <Err msg={errors.experience} />
              </div>

              <div className="jd2-field">
                <label className="jd2-label">Specializations <span className="jd2-opt">(if any)</span></label>
                <SpecializationInput
                  value={data.specializations}
                  onChange={v => set('specializations', v)}
                />
              </div>
            </div>
          )}

          {/* ── Step 3: Document Upload ── */}
          {step === 3 && (
            <div className="jd2-fields">
              <div className="jd2-field">
                <label className="jd2-label">Upload Documents <span className="jd2-req">*</span></label>
                <div className="jd2-upload-grid">
                  {([
                    { key: 'profilePhoto', label: 'Profile Photo',             icon: 'fa-regular fa-image',      hint: 'JPG, PNG up\nto 2MB',      required: true },
                    { key: 'degreeCert',   label: 'Degree Certificate',        icon: 'fa-regular fa-file-lines', hint: 'JPG, PNG, PDF\nup to 5MB', required: true },
                    { key: 'idProof',      label: 'ID Proof',                  icon: 'fa-regular fa-id-card',    hint: 'JPG, PNG, PDF\nup to 5MB', required: true },
                    { key: 'regCert',      label: 'Registration\nCertificate', icon: 'fa-regular fa-file-lines', hint: 'JPG, PNG, PDF\nup to 5MB', required: false },
                  ] as const).map(d => (
                    <div key={d.key} className={`jd2-upload-box${docs[d.key] ? ' uploaded' : ''}`}
                      onClick={() => { if (!docs[d.key]) fileRefs[d.key].current?.click() }}>
                      <input
                        ref={fileRefs[d.key]}
                        type="file"
                        accept={d.key === 'profilePhoto' ? 'image/*' : 'image/*,.pdf'}
                        style={{ display: 'none' }}
                        onChange={async e => {
                          const raw = e.target.files?.[0] ?? null
                          if (!raw) return
                          try {
                            const file = d.key === 'profilePhoto'
                              ? await normalizeImageFile(raw)
                              : await normalizeDocumentFile(raw)
                            setDocs(p => ({ ...p, [d.key]: file }))
                            if (['profilePhoto', 'degreeCert', 'idProof'].includes(d.key)) setDocError('')
                          } catch (err) {
                            const fallback = d.key === 'profilePhoto'
                              ? 'Invalid file. Please upload a JPG or PNG image.'
                              : 'Invalid file. Please upload a JPG, PNG, or PDF.'
                            setDocError(err instanceof Error ? err.message : fallback)
                          }
                        }}
                      />
                      <i className={`jd2-upload-icon ${d.icon}`} />
                      <span className="jd2-upload-lbl">
                        {d.label}{d.required && <span className="jd2-req" style={{ marginLeft: 2 }}>*</span>}
                      </span>
                      {docs[d.key] && (
                        <button
                          type="button"
                          className="jd2-upload-remove"
                          onClick={e => {
                            e.stopPropagation()
                            setDocs(p => ({ ...p, [d.key]: null }))
                            if (fileRefs[d.key].current) fileRefs[d.key].current!.value = ''
                          }}
                        >✕</button>
                      )}
                      <span className="jd2-upload-hint">
                        {docs[d.key] ? '✓ ' + docs[d.key]!.name.slice(0, 14) : d.hint}
                      </span>
                    </div>
                  ))}
                </div>
                <Err msg={docError} />
              </div>

              <label className="jd2-check-label" style={{ marginTop: 8 }}>
                <input
                  type="checkbox"
                  checked={data.agreeTerms}
                  onChange={e => set('agreeTerms', e.target.checked)}
                  style={{ accentColor: 'var(--green)', width: 16, height: 16, cursor: 'pointer' }}
                />
                <span style={{ fontSize: 13, color: '#44544b' }}>
                  I agree to the{' '}
                  <a href="/terms-conditions" target="_blank" rel="noopener noreferrer"
                    style={{ color: 'var(--green)', fontWeight: 600 }}>Terms & Conditions</a>
                  {' '}and{' '}
                  <a href="/privacy-policy" target="_blank" rel="noopener noreferrer"
                    style={{ color: 'var(--green)', fontWeight: 600 }}>Privacy Policy</a>
                </span>
              </label>
              <Err msg={errors.agreeTerms} />
            </div>
          )}

          {/* ── Step 4: Payment ── */}
          {step === 4 && (
            <div className="jd2-fields">
              <div className="jd2-payment-card">
                <div className="jd2-payment-badge">🎉 Launch Offer</div>

                <div className="jd2-payment-price-row">
                  <span className="jd2-payment-old">₹2,499</span>
                  <span className="jd2-payment-amount">₹999</span>
                </div>
                <p className="jd2-payment-label">One-time · Lifetime Access · No monthly fees</p>

                <div className="jd2-payment-divider" />

                <ul className="jd2-payment-features">
                  {REG_FEATURES.map(f => (
                    <li key={f.text} className="jd2-payment-feature">
                      <span className="jd2-payment-feature-icon"><i className={f.icon} /></span>
                      {f.text}
                    </li>
                  ))}
                </ul>

                <div className="jd2-payment-divider" />

                <button
                  className="jd2-payment-btn"
                  onClick={openPayment}
                  disabled={paymentLoading}
                >
                  {paymentLoading
                    ? <><span className="jd2-spinner" /> Processing…</>
                    : <><i className="fa-solid fa-lock" style={{ marginRight: 8 }} /> Pay ₹999 & Go Live</>
                  }
                </button>

                <p className="jd2-payment-secure">
                  <i className="fa-solid fa-shield-halved" style={{ fontSize: 11, marginRight: 5, color: '#16a34a' }} />
                  Secured by Razorpay · 100% safe
                </p>
              </div>
            </div>
          )}

          {/* ── Nav buttons ── */}
          <div className="jd2-nav">
            <button className="jd2-back-btn" onClick={goBack}>
              ← {step === 1 ? 'Home' : 'Back'}
            </button>
            {step < 4 && (
              <button className="jd2-next-btn" disabled={uploading || (step === 3 && paymentLoading)} onClick={goNext}>
                {uploading
                  ? 'Submitting…'
                  : step === 3 && paymentLoading
                  ? 'Opening Payment…'
                  : step === 3
                  ? 'Pay →'
                  : 'Next →'}
              </button>
            )}
          </div>
        </div>

        <p className="jd2-login-note">
          Already have an account?{' '}
          <button type="button" className="jd2-login-link" onClick={() => setLoginOpen(true)}>Login</button>
        </p>
      </div>

      {loginOpen && (
        <AuthModal
          onClose={() => setLoginOpen(false)}
          initialUserType="dietitian"
          initialTab="login"
        />
      )}

      {/* ── OTP Modal ── */}
      {otpModalOpen && (
        <div className="jd2-otp-overlay" onClick={() => setOtpModalOpen(false)}>
          <div className="jd2-otp-modal" onClick={e => e.stopPropagation()}>
            <button className="jd2-otp-close" onClick={() => setOtpModalOpen(false)}>✕</button>
            <div className="jd2-otp-icon"><i className="fa-solid fa-mobile-screen" /></div>
            <h3 className="jd2-otp-title">Verify Your Phone</h3>
            <p className="jd2-otp-sub">Enter the 4-digit OTP sent to <strong>+91 {data.phone}</strong></p>

            <div className="jd2-otp-inputs">
              {otpDigits.map((d, i) => (
                <input
                  key={i}
                  ref={otpRefs[i]}
                  className="jd2-otp-input"
                  type="tel"
                  maxLength={1}
                  value={d}
                  onChange={e => {
                    const val = e.target.value.replace(/\D/g, '').slice(-1)
                    const next = [...otpDigits]
                    next[i] = val
                    setOtpDigits(next)
                    setOtpError('')
                    if (val && i < 3) otpRefs[i + 1].current?.focus()
                  }}
                  onKeyDown={e => {
                    if (e.key === 'Backspace' && !otpDigits[i] && i > 0) otpRefs[i - 1].current?.focus()
                  }}
                  onPaste={e => {
                    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 4)
                    if (pasted.length === 4) {
                      setOtpDigits(pasted.split(''))
                      otpRefs[3].current?.focus()
                    }
                    e.preventDefault()
                  }}
                />
              ))}
            </div>

            {otpError && <p className="jd2-otp-err">⚠ {otpError}</p>}

            <button className="jd2-otp-verify-btn" onClick={submitOtp} disabled={otpLoading}>
              {otpLoading ? 'Verifying…' : 'Verify OTP'}
            </button>

            <p className="jd2-otp-resend">
              {otpTimer > 0 ? (
                <span>Resend OTP in <strong>{otpTimer}s</strong></span>
              ) : (
                <>
                  Didn't receive it?{' '}
                  <button type="button" className="jd2-otp-resend-btn" onClick={sendOtp} disabled={sendOtpLoading}>
                    {sendOtpLoading ? 'Sending…' : 'Resend OTP'}
                  </button>
                </>
              )}
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
