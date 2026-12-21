import { useState } from 'react'
import { Link } from 'react-router-dom'
import SEO from '../components/SEO'
import apiClient from '../api/client'

const APPLY_WEBPAGE_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'WebPage',
  name: 'Apply for MeriDiet Franchise — Enquiry Form',
  url: 'https://meridiet.com/franchise/apply',
  description: 'Submit your franchise enquiry to open a MeriDiet Nutrition Academy + Clinic in your city. Tell us your location, available space and opening timeline.',
  inLanguage: 'en-IN',
  breadcrumb: {
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home',      item: 'https://meridiet.com/' },
      { '@type': 'ListItem', position: 2, name: 'Franchise', item: 'https://meridiet.com/franchise' },
      { '@type': 'ListItem', position: 3, name: 'Apply',     item: 'https://meridiet.com/franchise/apply' },
    ],
  },
  publisher: { '@type': 'Organization', name: 'MeriDiet', url: 'https://meridiet.com' },
}

const CONTACT_ACTION_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'ContactPage',
  name: 'MeriDiet Franchise Enquiry',
  url: 'https://meridiet.com/franchise/apply',
  description: 'Enquire about opening a MeriDiet Nutrition Academy + Clinic franchise in your city.',
  contactOption: 'TollFree',
  telephone: '+91-960-960-6009',
  email: 'support@meridiet.com',
  areaServed: 'IN',
  availableLanguage: ['English', 'Hindi'],
}

type FormData = {
  person: string
  phone: string
  city: string
  area: string
  timeline: string
  extra: string
}

const INITIAL: FormData = { person: '', phone: '', city: '', area: '', timeline: '', extra: '' }

export default function FranchiseApply() {
  const [form, setForm] = useState<FormData>(INITIAL)
  const [step, setStep] = useState<'form' | 'review' | 'done'>('form')
  const [errors, setErrors] = useState<Partial<Record<keyof FormData, string>>>({})
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const validate = () => {
    const errs: Partial<Record<keyof FormData, string>> = {}
    if (!form.person.trim() || !/\p{L}/u.test(form.person)) errs.person = 'Please enter your name.'
    if (!/^(?:\+?91)?[6-9]\d{9}$/.test(form.phone.replace(/[\s()-]/g, ''))) errs.phone = 'Enter a valid Indian mobile number.'
    if (!form.city.trim() || !/\p{L}/u.test(form.city)) errs.city = 'Please enter your city and state.'
    if (!form.area) errs.area = 'Please select your space.'
    if (!form.timeline) errs.timeline = 'Please select a timeline.'
    return errs
  }

  const handleReview = (e: React.FormEvent) => {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }
    setErrors({})
    setStep('review')
  }

  const saveEnquiry = async () => {
    if (submitted) return
    setSubmitting(true)
    try {
      await apiClient.apiPost('/franchise/enquiry', {
        full_name: form.person.trim(),
        phone: form.phone.trim(),
        city: form.city.trim(),
        space: form.area || null,
        timeline: form.timeline || null,
        questions: form.extra.trim() || null,
      })
      setSubmitted(true)
    } catch {
      // Non-blocking
    } finally {
      setSubmitting(false)
    }
  }

  const handleWhatsApp = async () => {
    await saveEnquiry()
    window.open(waUrl, '_blank', 'noopener,noreferrer')
  }

  const handleSubmitForm = async () => {
    await saveEnquiry()
    setStep('done')
  }

  const message = [
    "Hello MeriDiet, I'm interested in opening an Academy + Clinic.",
    '',
    `Name: ${form.person}`,
    `Phone: ${form.phone}`,
    `Location: ${form.city}`,
    `Space: ${form.area}`,
    `Timeline: ${form.timeline}`,
    form.extra.trim(),
  ].filter(Boolean).join('\n').trim()

  const waUrl = `https://wa.me/919609606009?text=${encodeURIComponent(message)}`

  const field = (name: keyof FormData) => ({
    value: form[name],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setForm(p => ({ ...p, [name]: e.target.value })),
    className: errors[name] ? 'fr-input fr-input--err' : 'fr-input',
  })

  return (
    <>
      <SEO
        title="Apply for Franchise — Open a MeriDiet Academy + Clinic | MeriDiet"
        description="Submit your franchise enquiry to open a MeriDiet Nutrition Academy + Clinic. Tell us your city, available space and opening timeline. Our team will reach out within 48 hours."
        canonical="/franchise/apply"
        jsonLd={[APPLY_WEBPAGE_SCHEMA, CONTACT_ACTION_SCHEMA]}
      />
      <main>
        <div className="container fr-apply-wrap">
          <Link to="/franchise" className="fr-back-link">
            <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 12H4m6-6-6 6 6 6" />
            </svg>
            Franchise overview
          </Link>

          <div className="fr-apply-grid">
            <div>
              <h1 className="fr-apply-h1">Partner with <em>MeriDiet</em></h1>
              <p className="fr-apply-lead">
                Tell us where you'd like to open your Academy + Clinic. Our team can discuss territory availability, setup and training with you.
              </p>
              <img
                className="fr-partner-img"
                src="/franchise/partner.webp"
                alt="A franchise partnership meeting"
              />
              <div className="fr-apply-contact">
                <a href="tel:+919609606009" className="fr-text-link">+91 960 960 6009</a>
                {' · '}
                <a href="mailto:support@meridiet.com" className="fr-text-link">support@meridiet.com</a>
              </div>
            </div>

            <div className="fr-panel">
              {step === 'form' ? (
                <form onSubmit={handleReview}>
                  <h3>Franchise enquiry</h3>

                  <label className="fr-apply-label">
                    Full name
                    <input
                      name="person"
                      autoComplete="name"
                      required
                      maxLength={75}
                      placeholder="Your full name"
                      {...field('person')}
                    />
                    {errors.person && <span className="fr-err">{errors.person}</span>}
                  </label>

                  <label className="fr-apply-label">
                    Mobile number
                    <input
                      type="tel"
                      name="phone"
                      autoComplete="tel"
                      required
                      maxLength={18}
                      placeholder="10-digit Indian mobile number"
                      {...field('phone')}
                    />
                    {errors.phone && <span className="fr-err">{errors.phone}</span>}
                  </label>

                  <label className="fr-apply-label">
                    Preferred city and state
                    <input
                      name="city"
                      required
                      maxLength={85}
                      placeholder="e.g. Amritsar, Punjab"
                      {...field('city')}
                    />
                    {errors.city && <span className="fr-err">{errors.city}</span>}
                  </label>

                  <div className="fr-apply-pair">
                    <label className="fr-apply-label">
                      Space available
                      <select name="area" required {...field('area')}>
                        <option value="">Select space</option>
                        <option>Looking for space</option>
                        <option>Below 200 sq. ft.</option>
                        <option>200–350 sq. ft.</option>
                        <option>Above 350 sq. ft.</option>
                      </select>
                      {errors.area && <span className="fr-err">{errors.area}</span>}
                    </label>
                    <label className="fr-apply-label">
                      Opening timeline
                      <select name="timeline" required {...field('timeline')}>
                        <option value="">Select timeline</option>
                        <option>Within 30 days</option>
                        <option>1–3 months</option>
                        <option>3–6 months</option>
                        <option>Exploring options</option>
                      </select>
                      {errors.timeline && <span className="fr-err">{errors.timeline}</span>}
                    </label>
                  </div>

                  <label className="fr-apply-label">
                    Questions (optional)
                    <textarea
                      name="extra"
                      maxLength={400}
                      rows={2}
                      placeholder="What would you like to know?"
                      {...field('extra')}
                    />
                  </label>

                  <small className="fr-apply-note">
                    Review your details first, then send the enquiry using WhatsApp or email. This page does not store your details.
                  </small>

                  <button type="submit" className="fr-btn fr-btn--full" style={{ marginTop: '18px' }}>
                    Review enquiry
                    <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M4 12h16m-6-6 6 6-6 6" />
                    </svg>
                  </button>
                </form>

              ) : step === 'review' ? (
                <div>
                  <h3>Review your enquiry</h3>
                  <pre className="fr-review-pre">{message}</pre>
                  <p className="fr-review-note">
                    Looks good? Send it on WhatsApp to chat with our team, or submit the form directly.
                  </p>

                  {/* WhatsApp */}
                  <button
                    className="fr-btn fr-btn--full fr-btn--wa"
                    style={{ marginBottom: '12px' }}
                    onClick={handleWhatsApp}
                    disabled={submitting}
                  >
                    <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
                      <path d="M12 0C5.374 0 0 5.373 0 12c0 2.136.564 4.14 1.546 5.877L0 24l6.303-1.519A11.945 11.945 0 0 0 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.818a9.819 9.819 0 0 1-5.007-1.374l-.36-.214-3.733.9.939-3.629-.235-.374A9.818 9.818 0 0 1 2.182 12C2.182 6.57 6.57 2.182 12 2.182c5.43 0 9.818 4.388 9.818 9.818 0 5.43-4.388 9.818-9.818 9.818z"/>
                    </svg>
                    Send on WhatsApp
                  </button>

                  {/* Submit form */}
                  <button
                    className="fr-btn fr-btn--outline fr-btn--full"
                    style={{ marginBottom: '14px' }}
                    onClick={handleSubmitForm}
                    disabled={submitting}
                  >
                    <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M22 2 11 13M22 2 15 22l-4-9-9-4 20-7z" />
                    </svg>
                    {submitting ? 'Submitting…' : 'Submit enquiry'}
                  </button>

                  <button className="fr-text-link" onClick={() => setStep('form')}>
                    ← Edit details
                  </button>
                </div>

              ) : (
                /* Success state */
                <div className="fr-review-done">
                  <div className="fr-done-icon">
                    <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10" />
                      <path d="m9 12 2 2 4-4" />
                    </svg>
                  </div>
                  <h3>Enquiry submitted!</h3>
                  <p className="fr-review-note">
                    Our team will reach out to you on <strong>{form.phone}</strong> within 24–48 hours to discuss franchise availability in <strong>{form.city}</strong>.
                  </p>
                  <a
                    className="fr-btn fr-btn--full fr-btn--wa"
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ marginBottom: '12px' }}
                  >
                    <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
                      <path d="M12 0C5.374 0 0 5.373 0 12c0 2.136.564 4.14 1.546 5.877L0 24l6.303-1.519A11.945 11.945 0 0 0 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.818a9.819 9.819 0 0 1-5.007-1.374l-.36-.214-3.733.9.939-3.629-.235-.374A9.818 9.818 0 0 1 2.182 12C2.182 6.57 6.57 2.182 12 2.182c5.43 0 9.818 4.388 9.818 9.818 0 5.43-4.388 9.818-9.818 9.818z"/>
                    </svg>
                    Also chat on WhatsApp
                  </a>
                  <Link to="/franchise" className="fr-text-link">
                    ← Back to franchise overview
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </>
  )
}
