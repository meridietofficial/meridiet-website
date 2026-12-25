import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import SEO from '../components/SEO'
import courseApi, { type CourseItem } from '../api/course'
import { youtubeThumbnail } from '../utils/youtube'

const fmtRupees = (n: number) => '₹' + n.toLocaleString('en-IN')

function CourseRow({ course }: { course: CourseItem }) {
  const href  = course.slug === 'certified-nutritionist' ? '/nutritionist-course' : `/courses/${course.slug}`
  const thumb = youtubeThumbnail(course.intro_video_id, 'mq')

  return (
    <Link to={href} className="clist-row" style={{ textDecoration: 'none' }}>
      {thumb ? (
        <div className="clist-row-thumb">
          <img src={thumb} alt={course.title} loading="lazy" />
          <div className="clist-row-play"><i className="fa-solid fa-play" /></div>
        </div>
      ) : (
        <div className="clist-row-thumb clist-row-thumb--empty">
          <i className="fa-solid fa-book-open" />
        </div>
      )}
      <div className="clist-row-body">
        <div className="clist-tags">
          <span className={`clist-badge clist-badge-${course.type}`}>
            {course.type === 'long' ? 'Long Course' : 'Short Course'}
          </span>
          {course.duration && <span className="clist-badge clist-badge-info">{course.duration}</span>}
          {course.language  && <span className="clist-badge clist-badge-lang">{course.language}</span>}
        </div>
        <h3 className="clist-title">{course.title}</h3>
        {course.description && <p className="clist-desc">{course.description}</p>}
        <div className="clist-meta">
          {course.eligibility && <span><i className="fa-solid fa-graduation-cap" /> {course.eligibility}</span>}
          {course.emi_enabled ? <span><i className="fa-solid fa-credit-card" /> EMI available</span> : null}
        </div>
      </div>
      <div className="clist-row-right">
        <div className="clist-price">
          {course.original_fee && <span className="clist-price-original">{fmtRupees(course.original_fee)}</span>}
          <span className="clist-price-current">{fmtRupees(course.fee)}</span>
        </div>
        <span className="clist-enroll-btn">Enroll Now <i className="fa-solid fa-arrow-right" /></span>
      </div>
    </Link>
  )
}

const COURSES_PAGE_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'CollectionPage',
  name: 'Nutrition Courses — MeriDiet',
  url: 'https://meridiet.com/courses',
  description: 'Professional nutrition and dietetics courses with live classes, practical training, and career support. Open to 10th/12th pass candidates across India.',
  inLanguage: 'en-IN',
  publisher: { '@type': 'Organization', name: 'MeriDiet', url: 'https://meridiet.com' },
  mainEntity: {
    '@type': 'ItemList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        item: {
          '@type': 'Course',
          name: 'MeriDiet Certified Nutritionist Course',
          url: 'https://meridiet.com/nutritionist-course',
          description: 'Become a certified nutritionist in 3 months with live + recorded classes, practical training and a professional certificate.',
          provider: { '@type': 'Organization', name: 'MeriDiet' },
          offers: { '@type': 'Offer', price: '14999', priceCurrency: 'INR', availability: 'https://schema.org/InStock' },
        },
      },
    ],
  },
}

const COURSES_BREADCRUMB_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://meridiet.com/' },
    { '@type': 'ListItem', position: 2, name: 'Courses', item: 'https://meridiet.com/courses' },
  ],
}

export default function Courses() {
  const [courses, setCourses] = useState<CourseItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    courseApi.listCourses()
      .then((res) => setCourses(res.data ?? []))
      .catch(() => setError('Failed to load courses. Please try again.'))
      .finally(() => setLoading(false))
  }, [])

  const longCourses  = courses.filter((c) => c.type === 'long')
  const shortCourses = courses.filter((c) => c.type === 'short')

  return (
    <>
      <SEO
        title="Nutrition & Dietitian Courses Online India — MeriDiet"
        description="Explore certified nutrition and dietetics courses by MeriDiet. Build a career in nutrition with live + recorded classes, practical training, and professional certification. Open across India."
        canonical="/courses"
        jsonLd={[COURSES_PAGE_SCHEMA, COURSES_BREADCRUMB_SCHEMA]}
      />

      <main className="clist-page">
        <section className="clist-hero">
          <div className="clist-hero-inner">
            <span className="clist-hero-pill">Learn Nutrition</span>
            <h1 className="clist-hero-title">MeriDiet Courses</h1>
            <p className="clist-hero-sub">
              Professional nutrition courses — live classes, real-world training, and career support.
            </p>
          </div>
        </section>

        <section className="clist-section">
          <div className="clist-container">
            {loading && (
              <div className="clist-state">
                <div className="clist-spinner" />
                <p>Loading courses…</p>
              </div>
            )}

            {!loading && error && (
              <div className="clist-state">
                <i className="fa-solid fa-triangle-exclamation clist-state-icon" style={{ color: '#ef4444' }} />
                <p>{error}</p>
              </div>
            )}

            {!loading && !error && courses.length === 0 && (
              <div className="clist-state">
                <i className="fa-solid fa-book-open clist-state-icon" />
                <p>No courses available right now. Check back soon!</p>
              </div>
            )}

            {!loading && longCourses.length > 0 && (
              <>
                <div className="clist-group-header">
                  <span className="clist-group-dot clist-dot-long" />
                  Long Courses
                </div>
                <div className="clist-list">
                  {longCourses.map((c) => <CourseRow key={c.id} course={c} />)}
                </div>
              </>
            )}

            {!loading && shortCourses.length > 0 && (
              <>
                <div className="clist-group-header" style={{ marginTop: longCourses.length ? '48px' : 0 }}>
                  <span className="clist-group-dot clist-dot-short" />
                  Short Courses
                </div>
                <div className="clist-list">
                  {shortCourses.map((c) => <CourseRow key={c.id} course={c} />)}
                </div>
              </>
            )}
          </div>
        </section>
      </main>

      <style>{`
        .clist-page { background: #f8faf8; min-height: 60vh; }

        .clist-hero {
          background: linear-gradient(135deg, #1E8E3E 0%, #0d5c26 100%);
          padding: 64px 20px 56px;
          text-align: center;
        }
        .clist-hero-inner { max-width: 600px; margin: 0 auto; }
        .clist-hero-pill {
          display: inline-block;
          background: rgba(255,255,255,0.18);
          color: #fff;
          border-radius: 20px;
          padding: 4px 16px;
          font-size: 12px;
          font-weight: 700;
          letter-spacing: 0.8px;
          text-transform: uppercase;
          margin-bottom: 14px;
        }
        .clist-hero-title {
          font-size: clamp(28px, 5vw, 44px);
          font-weight: 900;
          color: #fff;
          margin: 0 0 12px;
          line-height: 1.15;
        }
        .clist-hero-sub { font-size: 16px; color: rgba(255,255,255,0.8); margin: 0; line-height: 1.6; }

        .clist-section { padding: 48px 0 72px; }
        .clist-container { max-width: 1100px; margin: 0 auto; padding: 0 20px; }

        .clist-group-header {
          display: flex; align-items: center; gap: 10px;
          font-size: 15px; font-weight: 800; color: #1a1a1a;
          text-transform: uppercase; letter-spacing: 0.6px;
          margin-bottom: 20px;
        }
        .clist-group-dot {
          width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0;
        }
        .clist-dot-long  { background: #1E8E3E; }
        .clist-dot-short { background: #d97706; }

        /* ── List layout ── */
        .clist-list { display: flex; flex-direction: column; gap: 16px; }

        .clist-row {
          display: flex; align-items: stretch; gap: 0;
          background: #fff; border-radius: 16px; overflow: hidden;
          border: 1px solid #e8ede9; box-shadow: 0 2px 8px rgba(0,0,0,0.04);
          transition: box-shadow 0.2s, transform 0.2s;
          cursor: pointer;
        }
        .clist-row:hover { box-shadow: 0 6px 24px rgba(30,142,62,0.12); transform: translateY(-2px); }

        .clist-row-thumb {
          position: relative; flex-shrink: 0;
          width: 220px; min-height: 140px;
          background: #f0fdf4;
          display: flex; align-items: center; justify-content: center; overflow: hidden;
        }
        .clist-row-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
        .clist-row-thumb--empty { color: #1E8E3E; }
        .clist-row-play {
          position: absolute; top: 50%; left: 50%; transform: translate(-50%,-50%);
          width: 44px; height: 44px; border-radius: 50%;
          background: rgba(30,142,62,0.88); color: #fff;
          display: flex; align-items: center; justify-content: center; font-size: 15px;
          box-shadow: 0 3px 12px rgba(0,0,0,0.25);
          opacity: 0; transition: opacity .2s;
        }
        .clist-row:hover .clist-row-play { opacity: 1; }

        .clist-row-body { flex: 1; padding: 18px 20px; display: flex; flex-direction: column; justify-content: center; }
        .clist-tags { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 8px; }
        .clist-badge {
          display: inline-block; font-size: 11px; font-weight: 700;
          border-radius: 20px; padding: 3px 10px; border: 1px solid;
        }
        .clist-badge-long  { background: #f0fdf4; color: #16a34a; border-color: #bbf7d0; }
        .clist-badge-short { background: #fffbeb; color: #d97706; border-color: #fde68a; }
        .clist-badge-info  { background: #eff6ff; color: #2563eb; border-color: #bfdbfe; }
        .clist-badge-lang  { background: #f5f3ff; color: #7c3aed; border-color: #ddd6fe; }

        .clist-title { font-size: 16px; font-weight: 800; color: #111827; margin: 0 0 6px; line-height: 1.4; }
        .clist-desc  { font-size: 13px; color: #6b7280; line-height: 1.6; margin: 0 0 10px;
          display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }

        .clist-meta { display: flex; flex-wrap: wrap; gap: 10px; }
        .clist-meta span { font-size: 12px; color: #6b7280; display: flex; align-items: center; gap: 5px; }
        .clist-meta i { color: #1E8E3E; font-size: 11px; }

        .clist-row-right {
          flex-shrink: 0; padding: 18px 20px;
          display: flex; flex-direction: column; align-items: flex-end; justify-content: center;
          gap: 10px; border-left: 1px solid #f3f4f6;
          min-width: 150px;
        }
        .clist-price { display: flex; flex-direction: column; align-items: flex-end; }
        .clist-price-original { font-size: 12px; color: #9ca3af; text-decoration: line-through; }
        .clist-price-current  { font-size: 22px; font-weight: 900; color: #1E8E3E; }
        .clist-enroll-btn {
          font-size: 12px; font-weight: 700; color: #1E8E3E;
          display: flex; align-items: center; gap: 6px;
          background: #f0fdf4; border-radius: 20px; padding: 7px 16px;
          white-space: nowrap; transition: background 0.15s;
        }
        .clist-row:hover .clist-enroll-btn { background: #dcfce7; }

        @media (max-width: 680px) {
          .clist-row { flex-direction: column; }
          .clist-row-thumb { width: 100%; min-height: 180px; }
          .clist-row-right { flex-direction: row; border-left: none; border-top: 1px solid #f3f4f6; align-items: center; justify-content: space-between; min-width: unset; }
        }

        .clist-state { text-align: center; padding: 80px 20px; }
        .clist-spinner {
          width: 44px; height: 44px; border: 3px solid #e5e7eb;
          border-top-color: #1E8E3E; border-radius: 50%;
          animation: spin 0.7s linear infinite;
          margin: 0 auto 16px;
        }
        .clist-state-icon { font-size: 48px; color: #9ca3af; margin-bottom: 16px; display: block; }
        .clist-state p { font-size: 15px; color: #6b7280; margin: 0; }
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </>
  )
}
