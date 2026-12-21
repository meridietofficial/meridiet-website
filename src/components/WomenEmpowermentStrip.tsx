import { Link } from 'react-router-dom'

const STATS = [
  { value: '500+',  label: 'Women Trained' },
  { value: '20+',   label: 'Cities Reached' },
  { value: '50+',   label: 'NGO & CSR Partners' },
  { value: '95%',   label: 'Recommendation Rate' },
]

const CHIPS = [
  'Learn Nutrition from Home',
  'Digital & AI Skills Included',
  'Earn Certificate on Completion',
  'CSR & NGO Partnerships Welcome',
]

export default function WomenEmpowermentStrip() {
  return (
    <section className="hp-we-section">
      <div className="container hp-we-inner">

        {/* Left */}
        <div className="hp-we-left">
          <span className="hp-we-eyebrow">Women Empowerment Program</span>
          <h2 className="hp-we-title">
            Empowering Women With Skills<br />
            <em>They Can Use From Home</em>
          </h2>
          <p className="hp-we-desc">
            MeriDiet trains women in nutrition, digital skills, and entrepreneurship so they can build a livelihood from home — through NGO, CSR, and community partnerships.
          </p>
          <ul className="hp-we-chips">
            {CHIPS.map((c) => (
              <li key={c}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="10" /><path d="m9 12 2 2 4-4" />
                </svg>
                {c}
              </li>
            ))}
          </ul>
          <div className="hp-we-actions">
            <Link to="/women-empowerment" className="hp-we-btn hp-we-btn--primary">
              Learn More
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M4 12h16m-6-6 6 6-6 6" />
              </svg>
            </Link>
            <Link to="/sponsor-cohort" className="hp-we-btn hp-we-btn--outline">
              Sponsor a Cohort
            </Link>
          </div>
        </div>

        {/* Right — stat grid */}
        <div className="hp-we-stats">
          {STATS.map((s) => (
            <div key={s.label} className="hp-we-stat">
              <strong>{s.value}</strong>
              <span>{s.label}</span>
            </div>
          ))}
        </div>

      </div>
    </section>
  )
}
