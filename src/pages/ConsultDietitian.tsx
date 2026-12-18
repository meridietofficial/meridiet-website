import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { dietitianProfilePath } from '../utils/dietitianUrl'
import { MessageCircle, Search, SlidersHorizontal, X, UserRound, MessagesSquare, ShieldCheck, Lock, Stethoscope, ClipboardList, Headset } from 'lucide-react'
import dietitianApi, {
  type Specialization,
  type DietitianCard,
  type DietitianListParams,
  type PaginationMeta,
  type PincodeLocation,
} from '../api/dietitian'
import ConsultModal from '../components/ConsultModal'
import SearchableSelect from '../components/SearchableSelect'
import { IN_STATES } from '../data/indiaCities'

const COUNTRIESNOW_STATE_MAP: Record<string, string> = {
  'Dadra and Nagar Haveli and Daman and Diu': 'Dadra and Nagar Haveli',
}
import SEO from '../components/SEO'
import { trackViewContent } from '../utils/analytics'

const SPECS = [
  { label: 'Weight Loss',            icon: 'fas fa-weight-scale',    link: '/weight-loss' },
  { label: 'PCOS & Hormonal Health', icon: 'fas fa-venus',           link: '/pcos' },
  { label: 'Diabetes Management',    icon: 'fas fa-syringe',         link: '/diabetes' },
  { label: 'Thyroid Disorders',      icon: 'fas fa-shield-halved',   link: '/thyroid' },
  { label: 'Heart & Cholesterol',    icon: 'fas fa-heart-pulse' },
  { label: 'Pregnancy Nutrition',    icon: 'fas fa-person-pregnant' },
  { label: 'Muscle Gain & Sports',   icon: 'fas fa-dumbbell' },
  { label: 'Gut & Digestive Health', icon: 'fas fa-apple-whole' },
  { label: 'Child & Teen Nutrition', icon: 'fas fa-child-reaching' },
  { label: 'Kidney Disease Diet',    icon: 'fas fa-filter' },
]

const ALL_CATEGORY = 'All Dietitians'
const FEE_RANGE_MIN = 999
const FEE_RANGE_MAX = 4500

const TRUST_ITEMS = [
  { icon: Lock,           title: 'Secure Payments',     desc: '100% safe & secure' },
  { icon: Stethoscope,    title: 'Expert Dietitians',   desc: 'Verified & experienced' },
  { icon: ClipboardList,  title: 'Personalized Plans',  desc: 'Tailored just for you' },
  { icon: Headset,        title: 'Ongoing Support',     desc: '1 follow-up included per consultation' },
]

// Same experience buckets dietitians choose during registration
const EXPERIENCE_OPTIONS = ['Less than 1 year', '1 – 3 years', '3 – 5 years', '5 – 10 years', '10+ years']
const EXP_BOUNDS: Record<string, [number, number]> = {
  'Less than 1 year': [0, 1],
  '1 – 3 years':      [1, 3],
  '3 – 5 years':      [3, 5],
  '5 – 10 years':     [5, 10],
  '10+ years':        [10, Infinity],
}
const LANGUAGE_OPTIONS = ['English', 'Hindi', 'Marathi', 'Tamil', 'Telugu', 'Kannada', 'Punjabi']

const SORT_OPTIONS: { value: NonNullable<DietitianListParams['sort']>; label: string }[] = [
  { value: 'top_rated',     label: 'Top Rated' },
  { value: 'most_reviewed', label: 'Most Reviewed' },
  { value: 'available_now', label: 'Available Now' },
  { value: 'experience',    label: 'Most Experienced' },
]

// Map the (multi-select) experience checkboxes to numeric year bounds
function experienceRange(buckets: string[]): { min_years?: number; max_years?: number } {
  const ranges = buckets.map(b => EXP_BOUNDS[b]).filter(Boolean)
  if (!ranges.length) return {}
  const min = Math.min(...ranges.map(r => r[0]))
  const max = Math.max(...ranges.map(r => r[1]))
  return { min_years: min, max_years: max === Infinity ? undefined : max }
}

function initialsOf(name: string) {
  return name.replace(/^(dr\.?|dt\.?)\s+/i, '').split(/\s+/).map(w => w[0] ?? '').join('').slice(0, 2).toUpperCase()
}

function availabilityLabel(a: string) {
  return a === 'online'
    ? { text: 'Available Now', cls: 'cd-avail--now' }
    : { text: 'Offline', cls: 'cd-avail--tomorrow' }
}

// "2026-06-05" → "5 Jun"
function shortDate(iso: string) {
  const d = new Date(iso)
  return isNaN(d.getTime()) ? iso : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}

export default function ConsultDietitian() {
  const navigate = useNavigate()

  useEffect(() => {
    trackViewContent({ content_name: 'Consult a Dietitian', content_category: 'consultation' })
  }, [])

  const [specializations, setSpecializations] = useState<Specialization[]>([])
  const [results, setResults] = useState<DietitianCard[]>([])
  const [meta, setMeta] = useState<PaginationMeta | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [consulting, setConsulting] = useState<DietitianCard | null>(null)
  const [consultMode, setConsultMode] = useState<'online' | 'offline'>('online')
  const [loadingMore, setLoadingMore] = useState(false)
  const [filtering, setFiltering] = useState(false)
  const sentinelRef = useRef<HTMLDivElement>(null)

  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [activeCategory, setActiveCategory] = useState(ALL_CATEGORY)
  const [sort, setSort] = useState<NonNullable<DietitianListParams['sort']>>('top_rated')
  const [page, setPage] = useState(1)

  // Sidebar filters — applied live (no Apply button needed)
  const [gender, setGender] = useState('all')
  const [stateCode, setStateCode] = useState('')
  const [stateName, setStateName] = useState('')
  const [city, setCity] = useState('')
  const [specialization, setSpecialization] = useState('')
  const [experience, setExperience] = useState<string[]>([])
  const [language, setLanguage] = useState('')
  const [availableNow, setAvailableNow] = useState(false)
  const [cities, setCities] = useState<string[]>([])
  const [citiesLoading, setCitiesLoading] = useState(false)
  const [feeMin, setFeeMin] = useState(FEE_RANGE_MIN)
  const [feeMax, setFeeMax] = useState(FEE_RANGE_MAX)
  const [debouncedFeeMin, setDebouncedFeeMin] = useState(FEE_RANGE_MIN)
  const [debouncedFeeMax, setDebouncedFeeMax] = useState(FEE_RANGE_MAX)
  const [sidebarOpen, setSidebarOpen] = useState(false)

  // Pincode filter — resolved via India Post API directly in the browser (no backend round-trip)
  const [pincode, setPincode] = useState('')
  const [pincodeLocation, setPincodeLocation] = useState<PincodeLocation | null>(null)
  const [pincodeError, setPincodeError] = useState('')
  const [pincodeLoading, setPincodeLoading] = useState(false)

  // Auto-resolve when user finishes typing 6 digits
  useEffect(() => {
    if (pincode.length !== 6) { setPincodeLocation(null); setPincodeError(''); return }
    let cancelled = false
    setPincodeLoading(true)
    setPincodeError('')
    setPincodeLocation(null)
    fetch(`https://api.postalpincode.in/pincode/${pincode}`)
      .then(r => r.json())
      .then((data: Array<{ Status: string; PostOffice?: Array<{ District: string; State: string }> }>) => {
        if (cancelled) return
        if (data?.[0]?.Status === 'Success' && data[0].PostOffice?.length) {
          const { District: city, State: state } = data[0].PostOffice[0]
          setPincodeLocation({ city, state })
          setStateCode('')
          setStateName('')
          setCity('')
        } else {
          setPincodeError('Invalid pincode. Please try again.')
        }
      })
      .catch(() => { if (!cancelled) setPincodeError('Could not resolve pincode. Check your connection.') })
      .finally(() => { if (!cancelled) setPincodeLoading(false) })
    return () => { cancelled = true }
  }, [pincode])

  const [heroSlide, setHeroSlide] = useState(0)
  const heroHovered = useRef(false)
  const HERO_SLIDES = 3

  // Hero carousel auto-advance
  useEffect(() => {
    const t = setInterval(() => {
      if (!heroHovered.current) setHeroSlide(s => (s + 1) % HERO_SLIDES)
    }, 4500)
    return () => clearInterval(t)
  }, [])

  // Fetch cities from countriesnow.space whenever state changes (same as registration)
  useEffect(() => {
    if (!stateName) { setCities([]); return }
    const apiState = COUNTRIESNOW_STATE_MAP[stateName] ?? stateName
    setCitiesLoading(true)
    setCities([])
    fetch(`https://countriesnow.space/api/v0.1/countries/state/cities/q?country=India&state=${encodeURIComponent(apiState)}`)
      .then(r => r.json())
      .then(res => { if (!res.error) setCities(res.data ?? []) })
      .catch(() => {})
      .finally(() => setCitiesLoading(false))
  }, [stateName])

  useEffect(() => {
    dietitianApi.getSpecializations()
      .then(list => setSpecializations(list.filter(s => s.is_active)))
      .catch(err => console.error('[Specializations] Failed to load:', err))

  }, [])

  // Debounce the search box
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 400)
    return () => clearTimeout(t)
  }, [search])

  // Debounce fee slider — wait until user stops dragging before firing API
  useEffect(() => {
    const t = setTimeout(() => { setDebouncedFeeMin(feeMin); setDebouncedFeeMax(feeMax) }, 600)
    return () => clearTimeout(t)
  }, [feeMin, feeMax])

  // Tracks the last filter fingerprint so we can distinguish a filter change
  // from a page change — and avoid firing two API calls when both happen at once.
  const filtersRef = useRef('')

  // Fetch the dietitian list whenever the query or page changes.
  // When filters change while past page 1, we reset page and bail out early;
  // the resulting page state update re-triggers this effect with page=1.
  useEffect(() => {
    const filterKey = JSON.stringify([debouncedSearch, activeCategory, sort, gender, stateName, city, specialization, experience, language, availableNow, debouncedFeeMin, debouncedFeeMax, pincodeLocation?.city])
    const filtersChanged = filterKey !== filtersRef.current
    filtersRef.current = filterKey

    if (filtersChanged && page !== 1) {
      setPage(1)
      return
    }

    const params: DietitianListParams = {
      search:         debouncedSearch || undefined,
      specialization: activeCategory !== ALL_CATEGORY ? activeCategory : (specialization || undefined),
      gender:         gender !== 'all' ? gender : undefined,
      location:       pincodeLocation?.city || city || stateName || undefined,
      language:       language || undefined,
      available_now:  availableNow || undefined,
      min_fee: debouncedFeeMin > FEE_RANGE_MIN ? debouncedFeeMin : undefined,
      max_fee: debouncedFeeMax < FEE_RANGE_MAX ? debouncedFeeMax : undefined,
      sort,
      page,
      limit: 12,
      ...experienceRange(experience),
    }
    let cancelled = false
    if (page === 1) {
      setFiltering(true)
      setLoading(true)
      // Don't clear results — keep old cards visible at reduced opacity while re-fetching
      // so the page doesn't collapse and cause a layout jump
    } else {
      setLoadingMore(true)
    }
    setError(null)
    dietitianApi.listDietitians(params)
      .then(({ data, meta }) => {
        if (!cancelled) {
          setResults(prev => page === 1 ? data : [...prev, ...data])
          setMeta(meta)
        }
      })
      .catch(err => {
        if (!cancelled) {
          setError(err?.message ?? 'Failed to load dietitians')
          if (page === 1) setResults([])
        }
      })
      .finally(() => { if (!cancelled) { setLoading(false); setFiltering(false); setLoadingMore(false) } })
    return () => { cancelled = true }
  }, [debouncedSearch, activeCategory, sort, page, gender, stateName, city, specialization, experience, language, availableNow, debouncedFeeMin, debouncedFeeMax, pincodeLocation?.city])

  // IntersectionObserver — load next page when sentinel enters view
  const loadMore = useCallback(() => {
    if (!loadingMore && !loading && meta && page < meta.totalPages) {
      setPage(p => p + 1)
    }
  }, [loadingMore, loading, meta, page])

  useEffect(() => {
    const el = sentinelRef.current
    if (!el) return
    const observer = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting) loadMore()
    }, { rootMargin: '200px' })
    observer.observe(el)
    return () => observer.disconnect()
  }, [loadMore])

  // Tabs: "All" + each specialization's short label (value kept for filtering)
  const categories = [{ value: ALL_CATEGORY, label: ALL_CATEGORY }, ...specializations]

  const toggleExperience = (val: string) =>
    setExperience(prev => prev.includes(val) ? prev.filter(e => e !== val) : [...prev, val])

  const clearFilters = () => {
    setGender('all')
    setStateCode('')
    setStateName('')
    setCity('')
    setSpecialization('')
    setExperience([])
    setLanguage('')
    setAvailableNow(false)
    setFeeMin(FEE_RANGE_MIN)
    setFeeMax(FEE_RANGE_MAX)
    setPincode('')
    setPincodeLocation(null)
    setPincodeError('')
  }

  return (
    <main className="cd-page">
      <SEO
        title="Consult a Dietitian Online | Nutrition Advice"
        description="Book a 1-on-1 consultation with verified Indian dietitians. Get expert diet advice for weight loss, PCOS, diabetes, thyroid & muscle gain."
        canonical="/consult-dietitian"
        jsonLd={[
          {
            '@context': 'https://schema.org',
            '@type': 'MedicalBusiness',
            name: 'MeriDiet – Online Dietitian Consultation',
            url: 'https://meridiet.com/consult-dietitian',
            description: 'Book 1-on-1 online consultations with verified Indian dietitians for weight loss, PCOS, diabetes, thyroid, heart health, pregnancy nutrition and more.',
            telephone: '+919609606009',
            email: 'support@meridiet.com',
            areaServed: 'IN',
            priceRange: '₹999 – ₹4500',
            medicalSpecialty: [
              'Diet and Nutrition',
              'Weight Management',
              'Diabetes Management',
              'Sports Nutrition',
            ],
            availableService: [
              { '@type': 'MedicalTherapy', name: 'Online Dietitian Consultation' },
              { '@type': 'MedicalTherapy', name: 'Personalised Diet Plan' },
              { '@type': 'MedicalTherapy', name: 'PCOS Diet Consultation' },
              { '@type': 'MedicalTherapy', name: 'Diabetes Diet Consultation' },
            ],
          },
          {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://meridiet.com/' },
              { '@type': 'ListItem', position: 2, name: 'Consult a Dietitian', item: 'https://meridiet.com/consult-dietitian' },
            ],
          },
        ]}
      />

      {/* ── Hero Carousel ── */}
      <section
        className="cd-hero"
        onMouseEnter={() => { heroHovered.current = true }}
        onMouseLeave={() => { heroHovered.current = false }}
      >
        <div className="cd-carousel">
          <div
            className="cd-carousel-track"
            style={{ transform: `translateX(-${heroSlide * 100}%)` }}
          >
            {/* Slide 1 — existing hero content (temporarily hidden) */}
            {/* <div className="cd-carousel-slide">
              <div className="container cd-hero-inner">
                <div className="cd-hero-left">
                  <h1 className="cd-hero-title">
                    Consult Top <span className="cd-green">Dietitians</span> Online
                  </h1>
                  <p className="cd-hero-sub">Get a personalised diet plan, expert guidance, and ongoing support — all in one place.</p>
                  <div className="cd-hero-badges">
                    <span className="cd-badge"><span className="cd-badge-icon"><UserRound size={14} strokeWidth={2.4} /></span> 1-on-1 Consultation</span>
                    <span className="cd-badge"><span className="cd-badge-icon"><MessagesSquare size={14} strokeWidth={2.4} /></span> 1 Follow Up</span>
                    <span className="cd-badge"><span className="cd-badge-icon"><ShieldCheck size={14} strokeWidth={2.4} /></span> 100% Confidential</span>
                  </div>
                  <div className="cd-hero-stats">
                    <div className="cd-hero-stat">
                      <span className="cd-hero-stat-val">100+</span>
                      <span className="cd-hero-stat-label">Verified Dietitians</span>
                    </div>
                    <div className="cd-hero-stat-divider" />
                    <div className="cd-hero-stat">
                      <span className="cd-hero-stat-val">500+</span>
                      <span className="cd-hero-stat-label">Happy Clients</span>
                    </div>
                    <div className="cd-hero-stat-divider" />
                    <div className="cd-hero-stat">
                      <span className="cd-hero-stat-val">4.8 ★</span>
                      <span className="cd-hero-stat-label">Average Rating</span>
                    </div>
                  </div>
                </div>

                <div className="cd-hero-card">
                  <div className="cd-hero-card-info">
                    <span className="cd-hero-card-badge">✦ 1-on-1 Expert Session</span>
                    <p className="cd-hero-card-title">Start Your Health Journey</p>
                    <p className="cd-hero-card-sub">Personalised consultation with a verified dietitian</p>
                    <div className="cd-hero-card-price-wrap">
                      <span className="cd-hero-card-price-label">Starting from</span>
                      <span className="cd-hero-card-price">₹999</span>
                    </div>
                    <p className="cd-hero-card-validity">Price set by each dietitian</p>
                    <button
                      className="cd-book-btn"
                      onClick={() => document.getElementById('cd-listing')?.scrollIntoView({ behavior: 'smooth' })}
                    >
                      Book Consultation →
                    </button>
                  </div>
                  <img className="cd-hero-card-img" src="/consult-hero-dietitian.png" alt="Dietitian consultation" />
                </div>
              </div>
            </div> */}

            {/* Slide 2 — banner image 2 */}
            <div className="cd-carousel-slide cd-carousel-slide--banner">
              <img
                src="/banner-slide-2.png"
                alt="Banner"
                className="cd-carousel-banner-img"
                onClick={() => document.getElementById('cd-listing')?.scrollIntoView({ behavior: 'smooth' })}
              />
            </div>

            {/* Slide 4 — banner image 3 */}
            <div className="cd-carousel-slide cd-carousel-slide--banner">
              <img
                src="/banner-slide-3.png"
                alt="Banner"
                className="cd-carousel-banner-img"
                onClick={() => document.getElementById('cd-listing')?.scrollIntoView({ behavior: 'smooth' })}
              />
            </div>

            {/* Slide 5 — Consult Top Dietitians Online */}
            <div className="cd-carousel-slide cd-carousel-slide--banner">
              <img
                src="/banner-slide-4.png"
                alt="Consult Top Dietitians Online"
                className="cd-carousel-banner-img"
                onClick={() => document.getElementById('cd-listing')?.scrollIntoView({ behavior: 'smooth' })}
              />
            </div>
          </div>

          {/* Prev / Next arrows */}
          <button
            className="cd-carousel-btn cd-carousel-btn--prev"
            onClick={() => setHeroSlide(s => (s - 1 + HERO_SLIDES) % HERO_SLIDES)}
            aria-label="Previous slide"
          >
            ‹
          </button>
          <button
            className="cd-carousel-btn cd-carousel-btn--next"
            onClick={() => setHeroSlide(s => (s + 1) % HERO_SLIDES)}
            aria-label="Next slide"
          >
            ›
          </button>

          {/* Dot indicators */}
          <div className="cd-carousel-dots">
            {Array.from({ length: HERO_SLIDES }).map((_, i) => (
              <button
                key={i}
                className={`cd-carousel-dot${heroSlide === i ? ' cd-carousel-dot--active' : ''}`}
                onClick={() => setHeroSlide(i)}
                aria-label={`Go to slide ${i + 1}`}
              />
            ))}
          </div>
        </div>
      </section>

      {/* ── Specialisation infinite scroll strip ── */}
      <div className="cd-spec-strip" aria-label="Specialisations covered">
        <div className="cd-spec-strip-inner">
          {[...SPECS, ...SPECS].map((s, i) =>
            s.link ? (
              <Link key={i} to={s.link} className="cd-spec-chip cd-spec-chip--link">
                <i className={`${s.icon} cd-spec-fa`} />
                {s.label}
              </Link>
            ) : (
              <span key={i} className="cd-spec-chip">
                <i className={`${s.icon} cd-spec-fa`} />
                {s.label}
              </span>
            )
          )}
        </div>
      </div>

      {/* ── Main Body ── */}
      <div className="container cd-body">

        {/* Mobile filter toggle — only visible on ≤900px */}
        <button className="cd-filter-toggle" onClick={() => setSidebarOpen(o => !o)}>
          <SlidersHorizontal size={16} strokeWidth={2.2} />
          {sidebarOpen ? 'Hide Filters' : 'Filters'}
          {sidebarOpen ? <X size={15} strokeWidth={2.5} /> : null}
        </button>

        {/* Sidebar */}
        <aside className={`cd-sidebar${sidebarOpen ? ' cd-sidebar--open' : ''}`}>
          <div className="cd-sidebar-header">
            <span className="cd-sidebar-title">
              <SlidersHorizontal size={16} strokeWidth={2.2} /> Filters
            </span>
            <button className="cd-clear-btn" onClick={clearFilters}>Clear All</button>
          </div>

          {/* 0 — Pincode */}
          <div className="cd-filter-group">
            <p className="cd-filter-label">Pincode</p>
            <div className="cd-pincode-field-wrap">
              <input
                className={`cd-pincode-field-input${pincodeError ? ' cd-pincode-field-input--err' : ''}`}
                type="text"
                inputMode="numeric"
                maxLength={6}
                placeholder="Enter 6-digit pincode"
                value={pincode}
                onChange={e => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              />
              {pincodeLoading && <span className="cd-spinner cd-spinner--sm cd-pincode-field-spinner" />}
              {pincodeLocation && !pincodeLoading && (
                <button
                  className="cd-pincode-field-clear"
                  onClick={() => { setPincode(''); setPincodeLocation(null); setPincodeError('') }}
                  aria-label="Clear pincode filter"
                >×</button>
              )}
            </div>
            {pincodeError && <p className="cd-pincode-field-error">{pincodeError}</p>}
            {pincodeLocation && (
              <p className="cd-pincode-field-resolved">
                {pincodeLocation.city}, {pincodeLocation.state}
              </p>
            )}
          </div>

          {/* 1 — Availability */}
          <div className="cd-filter-group">
            <p className="cd-filter-label">Availability</p>
            <label className="cd-check-label">
              <input type="checkbox" checked={availableNow} onChange={e => setAvailableNow(e.target.checked)} />
              <span>Available Now</span>
            </label>
          </div>

          {/* 2 — Consultation Fee */}
          <div className="cd-filter-group">
            <p className="cd-filter-label">Consultation Fee</p>
            <div className="cd-fee-range-vals">
              <span>₹{feeMin.toLocaleString('en-IN')}</span>
              <span>₹{feeMax.toLocaleString('en-IN')}</span>
            </div>
            <div className="cd-fee-range-track">
              <div
                className="cd-fee-range-fill"
                style={{
                  left: `${((feeMin - FEE_RANGE_MIN) / (FEE_RANGE_MAX - FEE_RANGE_MIN)) * 100}%`,
                  right: `${100 - ((feeMax - FEE_RANGE_MIN) / (FEE_RANGE_MAX - FEE_RANGE_MIN)) * 100}%`,
                }}
              />
              <input
                type="range"
                className="cd-fee-slider cd-fee-slider--min"
                min={FEE_RANGE_MIN}
                max={FEE_RANGE_MAX}
                step={50}
                value={feeMin}
                onChange={e => setFeeMin(Math.min(Number(e.target.value), feeMax - 1))}
              />
              <input
                type="range"
                className="cd-fee-slider cd-fee-slider--max"
                min={FEE_RANGE_MIN}
                max={FEE_RANGE_MAX}
                step={50}
                value={feeMax}
                onChange={e => setFeeMax(Math.max(Number(e.target.value), feeMin + 1))}
              />
            </div>
            <div className="cd-fee-range-labels">
              <span>₹{FEE_RANGE_MIN.toLocaleString('en-IN')}</span>
              <span>₹{FEE_RANGE_MAX.toLocaleString('en-IN')}</span>
            </div>
          </div>

          {/* 3 — Specialization */}
          <div className="cd-filter-group">
            <p className="cd-filter-label">Specialization</p>
            <SearchableSelect
              options={specializations.map(s => ({ value: s.value, label: s.value }))}
              value={specialization}
              onChange={setSpecialization}
              placeholder="Select specialization"
              searchPlaceholder="Search specialization..."
            />
          </div>

          {/* 4 — Experience */}
          <div className="cd-filter-group">
            <p className="cd-filter-label">Experience</p>
            {EXPERIENCE_OPTIONS.map(exp => (
              <label key={exp} className="cd-check-label">
                <input type="checkbox" checked={experience.includes(exp)} onChange={() => toggleExperience(exp)} />
                <span>{exp}</span>
              </label>
            ))}
          </div>

          {/* 5 — Gender */}
          <div className="cd-filter-group">
            <p className="cd-filter-label">Gender</p>
            {(['all', 'female', 'male'] as const).map(g => (
              <label key={g} className="cd-radio-label">
                <input type="radio" name="gender" value={g} checked={gender === g} onChange={() => setGender(g)} />
                <span>{g === 'all' ? 'All' : g.charAt(0).toUpperCase() + g.slice(1)}</span>
              </label>
            ))}
          </div>

          {/* 6 — Language */}
          <div className="cd-filter-group">
            <p className="cd-filter-label">Language</p>
            <SearchableSelect
              options={LANGUAGE_OPTIONS.map(l => ({ value: l, label: l }))}
              value={language}
              onChange={setLanguage}
              placeholder="Select language"
              searchPlaceholder="Search language..."
            />
          </div>

          {/* 7 — Location (disabled when pincode filter is active) */}
          <div className={`cd-filter-group${pincodeLocation ? ' cd-filter-group--muted' : ''}`}>
            <p className="cd-filter-label">
              State {pincodeLocation && <span className="cd-filter-label-hint">(pincode active)</span>}
            </p>
            <SearchableSelect
              options={IN_STATES.map(s => ({ value: s.isoCode, label: s.name }))}
              value={stateCode}
              onChange={code => {
                const name = IN_STATES.find(s => s.isoCode === code)?.name ?? ''
                setStateCode(code)
                setStateName(name)
                setCity('')
                setPincode('')
                setPincodeLocation(null)
                setPincodeError('')
              }}
              placeholder="Select state"
              searchPlaceholder="Search state..."
              disabled={!!pincodeLocation}
            />
          </div>

          <div className={`cd-filter-group${pincodeLocation ? ' cd-filter-group--muted' : ''}`}>
            <p className="cd-filter-label">
              City {pincodeLocation && <span className="cd-filter-label-hint">(pincode active)</span>}
            </p>
            <SearchableSelect
              options={cities.map(c => ({ value: c, label: c }))}
              value={city}
              onChange={v => {
                setCity(v)
                setPincode('')
                setPincodeLocation(null)
                setPincodeError('')
              }}
              placeholder={citiesLoading ? 'Loading cities…' : !stateCode ? 'Select a state first' : 'Select city'}
              searchPlaceholder="Search city..."
              disabled={!!pincodeLocation || !stateCode || citiesLoading}
            />
          </div>

        </aside>

        {/* Content */}
        <div className="cd-content">
          {/* Search + Sort */}
          <div className="cd-search-row" id="cd-listing">
            <div className="cd-search-wrap">
              <Search className="cd-search-icon" size={17} strokeWidth={2.2} />
              <input
                className="cd-search"
                placeholder="Search by name, specialization, keyword..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
              {search && (
                <button className="cd-search-clear" onClick={() => setSearch('')} aria-label="Clear search">
                  <X size={14} strokeWidth={2.6} />
                </button>
              )}
            </div>
            <div className="cd-sort-wrap">
              <span className="cd-sort-label">Sort by</span>
              <select
                className="cd-sort-select"
                value={sort}
                onChange={e => setSort(e.target.value as NonNullable<DietitianListParams['sort']>)}
              >
                {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
          </div>

          {/* Category Tabs */}
          <div className="cd-tabs">
            {categories.map(cat => (
              <button
                key={cat.value}
                className={`cd-tab${activeCategory === cat.value ? ' cd-tab--active' : ''}`}
                onClick={() => setActiveCategory(cat.value)}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Dietitian Cards */}
          <div className={`cd-cards${filtering && results.length > 0 ? ' cd-cards--filtering' : ''}`}>
            {loading && results.length === 0 ? (
              <p className="cd-no-results">Loading dietitians…</p>
            ) : error ? (
              <p className="cd-no-results">{error}</p>
            ) : !loading && !filtering && results.length === 0 ? (
              <p className="cd-no-results">No dietitians found matching your filters.</p>
            ) : (
              results.map(d => {
                const avail = availabilityLabel(d.availability)
                return (
                <div key={d.id} className="cd-card cd-card--clickable" onClick={() => navigate(dietitianProfilePath(d.id, d.full_name))}>

                  {/* ── Header ── */}
                  <div className="cd-card-top">
                    <div className="cd-card-avatar">
                      {d.avatar_url
                        ? <img src={d.avatar_url} alt={d.full_name} />
                        : <span className="cd-card-initials">{initialsOf(d.full_name)}</span>
                      }
                    </div>
                    <div className="cd-card-info">
                      <h3 className="cd-card-name">
                        {d.full_name} {d.is_verified && <span className="cd-verified">✓</span>}
                      </h3>
                      <p className="cd-card-title">{d.title}</p>
                      <span className="cd-meta-clinic" style={d.clinic_address ? undefined : { visibility: 'hidden' }}>
                        <i className="fa-solid fa-hospital-user" /> In-Clinic Available
                      </span>
                      <div className="cd-card-rating-row">
                        <div className="cd-card-rating">
                          {d.rating > 0 ? (
                            <span className="cd-stars">
                              {Array.from({ length: 5 }, (_, i) => (
                                <span key={i} className={i < Math.round(d.rating) ? 'cd-star cd-star--filled' : 'cd-star cd-star--empty'}>★</span>
                              ))}
                            </span>
                          ) : (
                            <span className="cd-rating-new">New</span>
                          )}
                        </div>
                        <span className={`cd-avail-badge ${avail.cls}`}>{avail.text}</span>
                      </div>
                    </div>
                  </div>

                  {/* ── Fee row ── */}
                  {(d.appointment_fee ?? 0) > 0 && (
                    <div className="cd-card-fee-row">
                      <span className="cd-card-fee-amt">₹{d.appointment_fee!.toLocaleString('en-IN')}</span>
                      <span className="cd-card-fee-label">per session <span className="cd-card-fee-followup">+ Follow Up</span></span>
                    </div>
                  )}

                  {/* ── Meta ── */}
                  <div className="cd-card-meta">
                    <span className="cd-meta-item">⏱ {d.experience}</span>
                    <span className="cd-meta-item">📍 {d.location}</span>
                  </div>

                  {d.specialization.length > 0 && (
                    <div className="cd-card-section">
                      <p className="cd-card-section-label">Specializations</p>
                      <div className="cd-tags">
                        {d.specialization.slice(0, 3).map(s => <span key={s} className="cd-tag">{s}</span>)}
                        {d.specialization.length > 3 && (
                          <span className="cd-tag cd-tag--more">
                            +{d.specialization.length - 3} more
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  {d.languages.length > 0 && (
                    <div className="cd-card-section">
                      <p className="cd-card-section-label">Languages</p>
                      <div className="cd-langs">
                        {d.languages.map(l => <span key={l} className="cd-lang">{l}</span>)}
                      </div>
                    </div>
                  )}

                  {d.next_available && (
                    <div className="cd-card-next">
                      <span className="cd-next-icon">🕐</span>
                      <span>Next: <strong>{d.next_available.day}, {shortDate(d.next_available.date)}</strong></span>
                    </div>
                  )}

                  {/* ── Actions ── */}
                  <div className="cd-card-actions">
                    <span className="cd-view-btn"><i className="fa-regular fa-eye" /> {d.clinic_address ? 'View' : 'See Profile'}</span>
                    <button className="cd-consult-btn" onClick={e => { e.stopPropagation(); setConsultMode('online'); setConsulting(d) }}>
                      <MessageCircle size={13} strokeWidth={2.4} /> Book Online
                    </button>
                    {d.clinic_address && (
                      <button className="cd-clinic-book-btn" onClick={e => { e.stopPropagation(); setConsultMode('offline'); setConsulting(d) }}>
                        <i className="fa-solid fa-hospital-user" /> In-Clinic
                      </button>
                    )}
                  </div>
                </div>
                )
              })
            )}
          </div>

          {/* Infinite scroll sentinel */}
          <div ref={sentinelRef} className="cd-sentinel" />
          {loadingMore && (
            <div className="cd-load-more-spinner">
              <span className="cd-spinner" />
              <span>Loading more…</span>
            </div>
          )}
          {!loadingMore && meta && page >= meta.totalPages && results.length > 0 && (
            <p className="cd-end-msg">You've seen all dietitians</p>
          )}

          {/* Trust Bar */}
          <div className="cd-trust-bar">
            {TRUST_ITEMS.map(t => (
              <div key={t.title} className="cd-trust-item">
                <span className="cd-trust-icon"><t.icon size={20} strokeWidth={2.2} /></span>
                <div>
                  <p className="cd-trust-title">{t.title}</p>
                  <p className="cd-trust-desc">{t.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {consulting && (
        <ConsultModal dietitian={consulting} fee={consulting.appointment_fee ?? 0} mode={consultMode} onClose={() => setConsulting(null)} />
      )}
    </main>
  )
}
