import { useState } from 'react'
import { Link } from 'react-router-dom'
import SEO from '../components/SEO'

const FRANCHISE_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'BusinessOpportunity',
  name: 'MeriDiet Nutrition Academy + Clinic Franchise',
  description: 'Open a MeriDiet Academy + Clinic in your city. Teach nutrition courses, run dietitian consultations and sell health supplements from one centre. Setup under ₹5 lakh.',
  url: 'https://meridiet.com/franchise',
  image: 'https://meridiet.com/franchise/owner.webp',
  provider: {
    '@type': 'Organization',
    name: 'MeriDiet',
    url: 'https://meridiet.com',
  },
  offers: {
    '@type': 'Offer',
    priceCurrency: 'INR',
    price: '250000',
    description: 'Franchise fee for MeriDiet Academy + Clinic. Total setup under ₹5 lakh including interiors, equipment and launch marketing.',
  },
  occupationalCategory: 'Nutrition & Wellness Education',
  keywords: 'nutrition franchise India, dietitian clinic franchise, nutrition academy franchise, MeriDiet franchise, health franchise India',
}

const FAQ_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Can I use space in an existing gym or clinic for a MeriDiet franchise?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. A 200–350 sq. ft. room can host classes and private consultations at different times. Seating depends on layout and permissions. Keep client records confidential.',
      },
    },
    {
      '@type': 'Question',
      name: 'Do I have to be a dietitian to run a MeriDiet centre?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'You can manage the business and engage qualified staff. All clinical consultations must be conducted by qualified dietitians.',
      },
    },
    {
      '@type': 'Question',
      name: 'How does revenue sharing work in a MeriDiet franchise?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Your centre keeps 75% of hybrid fees, 80% of local paid workshops and 30% of online courses referred by your centre. Your share is 100% on walk-in consultations and 90% on MeriDiet consultation leads. There is no additional fixed monthly royalty.',
      },
    },
    {
      '@type': 'Question',
      name: 'What certificate do students receive at a MeriDiet centre?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Students receive a QR-verifiable course completion certificate issued by MeriDiet. It does not confer professional registration or a clinical licence.',
      },
    },
    {
      '@type': 'Question',
      name: 'How much does it cost to open a MeriDiet franchise?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The total setup estimate is under ₹5 lakh, including the ₹2,50,000 franchise fee, ₹1,00,000 for furniture and equipment, and ₹30,000 for launch marketing. Basic interiors and working capital are site-specific.',
      },
    },
    {
      '@type': 'Question',
      name: 'How do I check if my territory is available for a MeriDiet franchise?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Submit the franchise enquiry form with your preferred location and available space. MeriDiet will review local demand and territory availability before confirming.',
      },
    },
  ],
}

const WEBPAGE_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'WebPage',
  name: 'MeriDiet Nutrition Academy + Clinic Franchise',
  url: 'https://meridiet.com/franchise',
  description: 'Open a MeriDiet Academy + Clinic franchise in your city. Three revenue streams — nutrition courses, dietitian consultations and health supplements. Setup under ₹5 lakh.',
  inLanguage: 'en-IN',
  breadcrumb: {
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://meridiet.com/' },
      { '@type': 'ListItem', position: 2, name: 'Franchise', item: 'https://meridiet.com/franchise' },
    ],
  },
  speakable: {
    '@type': 'SpeakableSpecification',
    cssSelector: ['.fr-hero h1', '.fr-hero .fr-lead', '.fr-cta h2'],
  },
  publisher: {
    '@type': 'Organization',
    name: 'MeriDiet',
    url: 'https://meridiet.com',
  },
}

const STREAMS = [
  {
    id: 'academy',
    label: 'Academy',
    title: 'Nutrition courses',
    body: 'Run small batches with recorded lessons, printed workbooks and faculty feedback. Your centre retains 75% of eligible hybrid course fees.',
    rows: [
      ['Featured hybrid courses', 'Fees'],
      ['Foundation in Nutrition · 1 month', '₹4,999'],
      ['Applied Nutrition & Diet Planning · 3 months', '₹24,999'],
      ['AI & Digital Practice for Dietitians · 2 days', '₹4,999'],
    ],
    image: '/franchise/academy.webp',
    imageAlt: 'Students learning about nutrition',
  },
  {
    id: 'clinic',
    label: 'Clinic',
    title: 'Private diet consultations',
    body: 'Between batches, a qualified dietitian can see clients in the same room. MeriDiet software helps with branded meal plans, progress tracking and follow-ups.',
    rows: [
      ['Consultation source', 'Centre share'],
      ['Local walk-in clients', '100%'],
      ['MeriDiet app and website leads', '90%'],
    ],
    image: '/franchise/clinic.webp',
    imageAlt: 'A private diet consultation',
  },
  {
    id: 'retail',
    label: 'Supplements',
    title: 'Health supplements',
    body: 'Order in small quantities based on demand. Clients can choose to reorder through your centre. The following example assumes a sale at full MRP.',
    rows: [
      ['Example basket', 'Amount'],
      ['Retail price', '₹1,600'],
      ['Purchase cost at 40% of MRP', '₹640'],
      ['Gross profit before shipping and tax adjustments', '₹960'],
    ],
    image: null,
  },
]

const DEFAULTS = [10, 4, 4, 30, 1500, 60, 1800, 45000]
const CALC_LABELS = [
  'Applied Nutrition enrolments · ₹24,999 each',
  'Foundation enrolments · ₹4,999 each',
  'AI & Digital Practice enrolments · ₹4,999 each',
  'Walk-in consultations (per month)',
  'Consultation fee per visit (₹)',
  'Supplement clients (per month)',
  'Monthly basket per client (₹)',
  'Monthly operating costs (₹)',
]
const CALC_GROUPS: Record<number, string> = {
  0: 'New hybrid enrolments',
  3: 'Clinic',
  5: 'Retail',
  7: 'Expenses',
}

const FAQS = [
  {
    q: 'Can I use space in an existing gym or clinic?',
    a: 'Yes. A 200–350 sq. ft. room can host classes and private consultations at different times. Seating depends on layout and permissions. Keep client records confidential.',
  },
  {
    q: 'Do I have to be a dietitian to run the centre?',
    a: 'You can manage the business and engage qualified staff. All clinical consultations must be conducted by qualified dietitians.',
  },
  {
    q: 'How does revenue sharing work?',
    a: 'Your centre keeps 75% of hybrid fees, 80% of local paid workshops and 30% of online courses referred by your centre. Direct online course sales go to MeriDiet. Your share is 100% on walk-in consultations and 90% on MeriDiet consultation leads. Shares apply after taxes and refunds. There is no additional fixed monthly royalty.',
  },
  {
    q: 'What certificate do students receive?',
    a: 'Students receive a QR-verifiable course completion certificate. It does not confer professional registration or a clinical licence. Courses and centre operations are subject to applicable approvals.',
  },
  {
    q: 'Is my territory available?',
    a: 'Share your preferred location and available space in the franchise enquiry. MeriDiet will need to review local demand and territory availability before confirming a location.',
  },
]

function formatINR(n: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(n)
}

function computeCalc(values: number[]) {
  const [a, f, d, v, p, c, b, e] = values
  const fees = a * 24999 + (f + d) * 4999
  const retail = c * b
  const course = fees * 0.75
  const clinic = v * p
  const gross = retail * 0.6
  return { fees, course, clinic, retail, gross, expenses: e, total: course + clinic + gross - e }
}

export default function Franchise() {
  const [activeStream, setActiveStream] = useState(0)
  const [calcValues, setCalcValues] = useState<number[]>([...DEFAULTS])
  const [openFaq, setOpenFaq] = useState<number | null>(null)

  const result = computeCalc(calcValues)
  const stream = STREAMS[activeStream]

  const handleCalcChange = (i: number, val: string) => {
    const n = parseInt(val, 10)
    setCalcValues(prev => {
      const v = [...prev]
      v[i] = isNaN(n) || n < 0 ? 0 : n
      return v
    })
  }

  return (
    <>
      <SEO
        title="Nutrition Academy + Clinic Franchise | MeriDiet"
        description="Open a MeriDiet Academy + Clinic in your city. Teach nutrition courses, offer dietitian consultations and sell health supplements from one centre. Setup under ₹5 lakh."
        canonical="/franchise"
        ogImage="https://meridiet.com/franchise/owner.webp"
        ogImageAlt="Open a MeriDiet Nutrition Academy + Clinic Franchise in your city"
        jsonLd={[FRANCHISE_SCHEMA, FAQ_SCHEMA, WEBPAGE_SCHEMA]}
      />
      <main>

        {/* ── Hero ── */}
        <section className="fr-hero">
          <div className="container fr-hero-inner">
            <div className="fr-intro">
              <div className="fr-tag">
                <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 11v10h16V11M3 9l2-6h14l2 6q0 5-6 1-3 4-6 0-6 4-6-1Zm6 12v-6h6v6" />
                </svg>
                Franchise opportunity
              </div>
              <h1 className="fr-h1">
                Open a MeriDiet<br />
                <em>Academy + Clinic</em><br />
                in your city
              </h1>
              <p className="fr-lead">
                Teach nutrition courses, offer dietitian consultations and sell health supplements from one centre.
              </p>
              <div className="fr-actions">
                <Link to="/franchise/apply" className="fr-btn">
                  Apply for Franchise
                  <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 12h16m-6-6 6 6-6 6" />
                  </svg>
                </Link>
                <a
                  className="fr-btn fr-btn--outline"
                  href="/franchise/MeriDiet-Franchise-Brochure.pdf"
                  download
                >
                  <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 3v12m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4" />
                  </svg>
                  Download Brochure
                </a>
              </div>
            </div>
            <div className="fr-visual">
              <div className="fr-portrait">
                <img src="/franchise/owner.webp" alt="A nutrition educator in a classroom" />
              </div>
              <div className="fr-price-badge">
                <span>₹</span>
                <div>
                  Estimated setup
                  <strong>Under ₹5 lakh</strong>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── Stats strip ── */}
        <div className="fr-strip">
          <div className="container fr-stats">
            <div>
              <svg aria-hidden="true" width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14M5 9l4 1m6 0 4-1M5 13l4 1m6 0 4-1" />
              </svg>
              <div><b>12+ Courses</b>Online &amp; hybrid</div>
            </div>
            <div>
              <svg aria-hidden="true" width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6M7 17 17 7m-5 0h5v5m-5 5H7v-5" />
              </svg>
              <div><b>200–350 sq. ft.</b>Space required</div>
            </div>
            <div>
              <svg aria-hidden="true" width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round">
                <path d="M16 20v-1a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v1M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M17 4q6 3 0 7m1 4q4 1 4 5" />
              </svg>
              <div><b>8–12 Seats</b>Per batch</div>
            </div>
            <div>
              <svg aria-hidden="true" width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 5h12q3 0 3 3v10q0 3-3 3H6q-3 0-3-3V8q0-3 3-3ZM3 10h18M8 3v4m8-4v4m-8 8 3 3 5-5" />
              </svg>
              <div><b>5 Years</b>Franchise term</div>
            </div>
          </div>
        </div>

        {/* ── Revenue streams ── */}
        <section className="fr-section" id="model">
          <div className="container">
            <div className="fr-centre">
              <h2>One centre, <em>three revenue streams</em></h2>
              <p>Explore what you can offer at your MeriDiet centre.</p>
              <div className="fr-tabs" role="group" aria-label="Revenue streams">
                {STREAMS.map((s, i) => (
                  <button
                    key={s.id}
                    aria-pressed={i === activeStream}
                    onClick={() => setActiveStream(i)}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="fr-stream-content">
              {stream.image ? (
                <img src={stream.image} alt={stream.imageAlt ?? ''} className="fr-stream-img" />
              ) : (
                <div className="fr-retail-card">
                  <strong>60%</strong>
                  gross margin at full MRP
                </div>
              )}
              <div>
                <h3>{stream.title}</h3>
                <p>{stream.body}</p>
                {stream.rows.map(([a, b], i) => (
                  <div key={i} className="fr-row">
                    <span>{a}</span><b>{b}</b>
                  </div>
                ))}
                <a className="fr-text-link" href="#calculator">Estimate earnings →</a>
              </div>
            </div>
          </div>
        </section>

        {/* ── Investment ── */}
        <section className="fr-white">
          <div className="container fr-duo fr-section">
            <div>
              <div className="fr-tag">Investment</div>
              <h2>What does it cost<br />to <em>open a centre?</em></h2>
              <p>The complete setup estimate includes the franchise fee, basic interiors, equipment, launch marketing and initial working capital.</p>
              <a className="fr-btn" href="#calculator">
                <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 2h14v20H5zM8 6h8M9 11h.1m5.9 0h.1M9 15h.1m5.9 0h.1M9 19h.1m5.9 0h.1" />
                </svg>
                Calculate Earnings
                <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 12h16m-6-6 6 6-6 6" />
                </svg>
              </a>
            </div>
            <div className="fr-panel fr-cost-panel">
              <h3>Estimated setup <em>Under ₹5 lakh</em></h3>
              <div className="fr-row">Franchise fee<b>₹2,50,000</b></div>
              <div className="fr-row">Furniture &amp; equipment<b>₹1,00,000</b></div>
              <div className="fr-row">Launch marketing<b>₹30,000</b></div>
              <div className="fr-row">Basic interiors &amp; working capital<b>Site-specific</b></div>
              <small>Actual costs depend on your space. Security deposits, major civil work and taxes are extra. The five-year renewal fee is ₹50,000.</small>
            </div>
          </div>
        </section>

        {/* ── Earnings Calculator ── */}
        <section className="fr-section fr-calc-section" id="calculator">
          <div className="container">
            <div className="fr-centre">
              <h2>Franchise <em>earnings calculator</em></h2>
              <p>Adjust the figures below to estimate your centre's monthly surplus.</p>
            </div>
            <div className="fr-calc-grid">
              <div className="fr-panel">
                <h3>Monthly activity</h3>
                {CALC_LABELS.map((label, i) => (
                  <div key={i}>
                    {CALC_GROUPS[i] && <h4 className="fr-calc-group">{CALC_GROUPS[i]}</h4>}
                    <label className="fr-calc-label">
                      {label}
                      <input
                        type="number"
                        min="0"
                        value={calcValues[i]}
                        onChange={e => handleCalcChange(i, e.target.value)}
                        className="fr-calc-input"
                      />
                    </label>
                  </div>
                ))}
                <button
                  type="button"
                  className="fr-text-link fr-reset-btn"
                  onClick={() => setCalcValues([...DEFAULTS])}
                >
                  Reset to defaults
                </button>
              </div>
              <aside className="fr-panel fr-result-panel">
                <small className="fr-result-label">ESTIMATED MONTHLY SURPLUS</small>
                <output className="fr-result-amount">{formatINR(result.total)}</output>
                <div>
                  <div className="fr-row fr-row--muted">Hybrid fees collected<b>{formatINR(result.fees)}</b></div>
                  <div className="fr-row">Centre share (75%)<b>{formatINR(result.course)}</b></div>
                  <div className="fr-row fr-row--muted">Walk-in fees (100%)<b>{formatINR(result.clinic)}</b></div>
                  <div className="fr-row">Supplement sales<b>{formatINR(result.retail)}</b></div>
                  <div className="fr-row">Gross retail profit (60%)<b>{formatINR(result.gross)}</b></div>
                  <div className="fr-row">Operating costs<b>−{formatINR(result.expenses)}</b></div>
                </div>
                <small>Based on full course fee collection, walk-in consultations and full-MRP supplement sales. Add all staff, clinic, rent and shipping expenses to your monthly costs.</small>
                <Link to="/franchise/apply" className="fr-btn fr-btn--full">
                  Discuss your centre
                  <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 12h16m-6-6 6 6-6 6" />
                  </svg>
                </Link>
              </aside>
            </div>
            <p className="fr-calc-note">
              Illustrative estimates only. Actual enrolments, prices and expenses vary. These figures exclude initial setup, deposits, refunds, financing, depreciation and taxes. Results are rounded to the nearest rupee.
            </p>
          </div>
        </section>

        {/* ── Support section ── */}
        <section className="fr-section container">
          <h2 className="fr-centre">How <em>MeriDiet</em> supports you</h2>
          <div className="fr-support-grid">
            <article>
              <h3>What we provide</h3>
              <ul>
                <li>Lesson plans, faculty training and central assessments</li>
                <li>AI-assisted diet planning and client follow-up tools</li>
                <li>Brand materials, enquiry tracking and monthly settlements</li>
              </ul>
            </article>
            <article>
              <h3>What you manage</h3>
              <ul>
                <li>A suitable space and necessary local approvals</li>
                <li>Qualified faculty and consulting dietitians</li>
                <li>Local promotion, student support and daily operations</li>
              </ul>
            </article>
          </div>
          <div className="fr-band">
            <div><b>1,000+</b>Diet plans generated</div>
            <div><b>800+</b>Consultations</div>
            <div><b>200+</b>Registered dietitians</div>
          </div>
          <small className="fr-band-note">MeriDiet portal activity across India</small>
        </section>

        {/* ── FAQ ── */}
        <section className="fr-white">
          <div className="container fr-section fr-faq">
            <h2>Frequently asked <em>questions</em></h2>
            {FAQS.map((faq, i) => (
              <div key={i} className="fr-faq-item">
                <button
                  className="fr-faq-q"
                  aria-expanded={openFaq === i}
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                >
                  {faq.q}
                  <span className="fr-faq-icon">{openFaq === i ? '−' : '+'}</span>
                </button>
                {openFaq === i && <p className="fr-faq-a">{faq.a}</p>}
              </div>
            ))}
          </div>
        </section>

        {/* ── CTA ── */}
        <section className="container fr-cta">
          <h2>Ready to open your centre?</h2>
          <Link to="/franchise/apply" className="fr-btn">
            Apply for Franchise
            <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 12h16m-6-6 6 6-6 6" />
            </svg>
          </Link>
        </section>

      </main>
    </>
  )
}
