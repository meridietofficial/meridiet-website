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
        text: 'Your centre keeps 75% of hybrid fees, 80% of local paid workshops and 30% of online courses referred by your centre. Your share is 100% on walk-in consultations and 80% on MeriDiet app and website consultation leads. There is no additional fixed monthly royalty.',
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
    body: 'A qualified dietitian can see clients in a private cabin between batches. MeriDiet software helps with branded meal plans, progress tracking and follow-ups.',
    rows: [
      ['Consultation source', 'Centre share'],
      ['Local walk-in clients', '100%'],
      ['App or website consultation lead', '80%'],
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

const COURSES = [
  {
    duration: '1 month · 30 hours',
    title: 'Foundation in Nutrition',
    body: 'Students compare food labels and build a family meal plan using familiar ingredients. A class might compare two breakfast cereals by serving size, sugar and fibre.',
    price: 'Online ₹3,499 · Hybrid ₹4,999',
  },
  {
    duration: '3 months · 90 hours',
    title: 'Applied Nutrition & Diet Planning',
    body: 'Students prepare 30 meal plans and study 10 clinical cases. For example, they might plan meals for a vegetarian night-shift worker and explain their choices to faculty.',
    price: 'Online ₹14,999 · Hybrid ₹24,999',
  },
  {
    duration: '2 days · 8 hours',
    title: 'AI & Digital Practice for Dietitians',
    body: 'Qualified dietitians and eligible nutrition students practise reviewing AI-assisted meal plans, adjusting portions to a client\'s routine and sharing a branded plan.',
    price: 'Online ₹3,499 · Hybrid ₹4,999',
  },
]

const SHARES = [
  ['Hybrid course at your centre', '75%', '25%'],
  ['Local paid workshop', '80%', '20%'],
  ['Online course you refer', '30%', '70%'],
  ['Direct MeriDiet online course sale', '0%', '100%'],
  ['Walk-in consultation', '100%', '0%'],
  ['App or website consultation lead', '80%', '20%'],
]

const STEPS = [
  {
    num: '01 / Location',
    title: 'Check local demand',
    body: 'Share your city, preferred locality, available area and opening timeline. Discuss territory availability with MeriDiet before committing to a lease.',
  },
  {
    num: '02 / Team',
    title: 'Build a timetable',
    body: 'Confirm faculty availability, dietitian visiting hours and room capacity. A new three-month batch each month means three groups may need class time by month three.',
  },
  {
    num: '03 / Admissions',
    title: 'Invite local learners',
    body: "Use MeriDiet's materials to share course dates with colleges and fitness centres. Track enquiries, confirm paid seats and arrange software access before the first practical session.",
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
    a: 'Your centre keeps 75% of hybrid fees, 80% of local paid workshops and 30% of online courses referred by your centre. Direct online course sales go to MeriDiet. Your share is 100% on walk-in consultations and 80% on MeriDiet consultation leads. Shares apply after taxes and refunds. There is no additional fixed monthly royalty.',
  },
  {
    q: 'What certificate do students receive?',
    a: 'Students receive a QR-verifiable course completion certificate. It does not confer professional registration or a clinical licence. Courses and centre operations are subject to applicable approvals.',
  },
  {
    q: 'Is my territory available?',
    a: 'Share your preferred location and available space in the franchise enquiry. MeriDiet will need to review local demand and territory availability before confirming a location.',
  },
  {
    q: 'Does the ₹5 lakh estimate include the franchise fee?',
    a: 'Yes. The ₹2.5 lakh fee is part of the estimated setup cost. The three priced items total ₹3.8 lakh, leaving less than ₹1.2 lakh for basic interiors and initial working capital if you want to stay below ₹5 lakh. Get local quotes and budget separately for deposits, major civil work and taxes.',
  },
  {
    q: 'How can I enrol 18 students with only 12 seats?',
    a: 'Capacity applies to each batch. For example, schedule 10 Applied Nutrition students on weekdays, four Foundation students in a separate time slot and four AI students over two days. Allow for ongoing batches when planning future months.',
  },
  {
    q: 'How are online course payments tracked?',
    a: 'MeriDiet tracks enquiries, collects online course payments and provides monthly settlement reports. Your centre earns a referral share when an online enrolment is attributed to you.',
  },
  {
    q: 'What if a client buys supplements at a discount?',
    a: 'For a basket with an MRP of ₹1,800, your purchase cost is ₹720. Selling at ₹1,620 leaves ₹900 before shipping, tax adjustments and other expenses. The calculator assumes full MRP. Clients decide whether to buy.',
  },
  {
    q: 'Can I estimate earnings without retail sales?',
    a: 'Yes. Set supplement clients to zero. To model courses alone, also set walk-in consultations to zero. Keep rent, salaries, marketing and utilities in operating costs.',
  },
  {
    q: 'What should I bring to the first discussion?',
    a: 'Share your locality, approximate floor area, expected rent, budget and preferred launch month. If you already run a clinic or gym, include the hours when the space is free for classes.',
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
                Run small nutrition classes and offer private dietitian consultations in 200–350 sq. ft. You can also sell supplements to clients who choose them.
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
              <p>Select a service to see its fees, costs and your share.</p>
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

        {/* ── Courses ── */}
        <section className="fr-white">
          <div className="container fr-section">
            <h2>What students <em>learn at your centre</em></h2>
            <p className="fr-courses-lead">Choose from 12+ courses. Both online and hybrid students get recorded lessons, digital materials, software practice and central assessments. Here are three courses you can discuss with prospective students.</p>
            <div className="fr-three">
              {COURSES.map((c, i) => (
                <article key={i} className="fr-course-card">
                  <strong>{c.duration}</strong>
                  <h3>{c.title}</h3>
                  <p>{c.body}</p>
                  <b>{c.price}</b>
                </article>
              ))}
            </div>
            <p className="fr-courses-note">Online learners receive one month of follow-up support. Hybrid learners join live demonstrations at your centre, use printed workbooks, receive faculty feedback and take part in three months of group mentorship.</p>
          </div>
        </section>

        {/* ── Space / Floor plan ── */}
        <section className="fr-section container fr-duo">
          <div>
            <h2>Could your space fit <em>an academy and a clinic?</em></h2>
            <p>In a 336 sq. ft. example, visitors enter beside a reception desk and waiting area. A side passage leads students to the classroom without taking them through the dietitian's cabin.</p>
            <p>Allow room for a private desk, two visitor chairs and a scale. A classroom with three rows of four chairs seats 12. Removing one row leaves eight seats and more space for demonstrations.</p>
            <a className="fr-text-link" href="/franchise/MeriDiet-Franchise-Brochure.pdf#page=3">See the sample floor plan on page 3 →</a>
          </div>
          <div className="fr-panel fr-day-panel">
            <h3>A sample day at the centre</h3>
            <strong>9 am · Clinic appointments</strong>
            <p>A dietitian reviews a client's food preferences and work hours, adjusts the meal plan and schedules a follow-up.</p>
            <strong>2 pm · Practical class</strong>
            <p>Students compare sample menus and work through a case with their instructor. They use practice accounts to keep client records private.</p>
            <strong>6 pm · Local workshop</strong>
            <p>Invite nearby gym members to a food-label workshop. Share the next course dates with interested attendees and take private appointment requests separately.</p>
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

        {/* ── Revenue sharing table ── */}
        <section className="fr-section container fr-duo" id="shares">
          <div>
            <h2>How much does <em>your centre keep?</em></h2>
            <p>The booking source determines your share. For a ₹1,500 consultation, your centre keeps ₹1,500 for a local walk-in or ₹1,200 for a MeriDiet app or website lead, assuming no tax or refund adjustments.</p>
            <p>Shares apply after applicable taxes and refunds. There is no additional fixed monthly royalty. Budget separately for the dietitian's fees and other running costs.</p>
          </div>
          <div className="fr-shares-table-wrap">
            <table className="fr-shares-table">
              <thead>
                <tr>
                  <th>Booking source</th>
                  <th>Centre</th>
                  <th>MeriDiet</th>
                </tr>
              </thead>
              <tbody>
                {SHARES.map(([source, centre, meri], i) => (
                  <tr key={i}>
                    <td>{source}</td>
                    <td>{centre}</td>
                    <td>{meri}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* ── Earnings Calculator ── */}
        <section className="fr-section fr-calc-section fr-white" id="calculator">
          <div className="container">
            <div className="fr-centre">
              <h2>Franchise <em>earnings calculator</em></h2>
              <p>The example starts with 18 new hybrid enrolments across batches from month two onwards. Enter your own figures to see how a quieter month changes the result.</p>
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
              This is an illustration, not a guaranteed income. Count new enrolments only once, even when a course runs for three months. The calculator excludes workshops, online referrals and app or website consultations. Actual enrolments, prices and expenses vary. These figures exclude initial setup, deposits, refunds, financing, depreciation and taxes. Results are rounded to the nearest rupee.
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

        {/* ── Planning your first batch ── */}
        <section className="fr-section container">
          <h2>Planning your <em>first batch</em></h2>
          <div className="fr-three fr-three--steps">
            {STEPS.map((s, i) => (
              <article key={i} className="fr-step-card">
                <strong>{s.num}</strong>
                <h3>{s.title}</h3>
                <p>{s.body}</p>
              </article>
            ))}
          </div>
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
