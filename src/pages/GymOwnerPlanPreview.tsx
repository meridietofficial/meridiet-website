import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams, useOutletContext } from 'react-router-dom'
import gymOwnerApi, { type GymPlanDetail } from '../api/gymOwner'
import WhiteLabelDietPlanDocument, { PAGE_W, PAGE_H } from '../components/WhiteLabelDietPlanDocument'
import type { GymOwnerOutletContext } from '../components/GymOwnerLayout'
import type { DietitianProfile } from '../api/dietitian'

function adaptPlanForDocument(plan: GymPlanDetail) {
  return {
    summary: {
      client_name:      plan.client_name,
      plan_duration:    plan.plan_duration,
      calorie_range:    plan.calorie_range,
      protein_target_g: plan.protein_target_g,
      carbs_target_g:   plan.carbs_target_g,
      fat_target_g:     plan.fat_target_g,
      primary_goal:     plan.primary_goal,
      diet_type:        plan.diet_type,
    },
    client_profile:   plan.client_profile,
    weeks:            plan.weeks,
    general_tips:     plan.general_tips,
    hydration_guide:  plan.hydration_guide,
    featured_recipes: plan.featured_recipes,
  }
}

export default function GymOwnerPlanPreview() {
  const { planId } = useParams<{ planId: string }>()
  const navigate = useNavigate()
  const { profile } = useOutletContext<GymOwnerOutletContext>()

  const outerRef = useRef<HTMLDivElement>(null)
  const docRef   = useRef<HTMLDivElement>(null)

  const [plan, setPlan]           = useState<GymPlanDetail | null>(null)
  const [loading, setLoading]     = useState(true)
  const [error, setError]         = useState<string | null>(null)
  const [scale, setScale]         = useState(1)
  const [docHeight, setDocHeight] = useState(PAGE_H)
  const [downloading, setDownloading] = useState(false)

  useEffect(() => {
    gymOwnerApi.getDietPlan(Number(planId))
      .then(data => {
        if (data.status !== 'completed' && data.status !== 'sent') {
          setError('Plan is not ready for preview yet.')
        } else {
          setPlan(data)
        }
      })
      .catch(e => setError(e instanceof Error ? e.message : 'Failed to load plan'))
      .finally(() => setLoading(false))
  }, [planId])

  useEffect(() => {
    function measure() {
      const w = outerRef.current?.clientWidth ?? PAGE_W
      const h = docRef.current?.scrollHeight ?? PAGE_H
      setScale(Math.min(1, (w - 8) / PAGE_W))
      setDocHeight(h)
    }
    measure()
    const t = setTimeout(measure, 200)
    window.addEventListener('resize', measure)
    return () => { clearTimeout(t); window.removeEventListener('resize', measure) }
  }, [plan])

  async function handleDownloadPdf() {
    if (!docRef.current || downloading) return
    setDownloading(true)

    const wrap = docRef.current
    const savedTransform = wrap.style.transform
    wrap.style.transform = 'none'
    await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))

    const API_BASE = import.meta.env.VITE_API_URL ?? 'https://api.meridiet.com/api/v1'
    const imgs = Array.from(wrap.querySelectorAll<HTMLImageElement>('img'))
    const restoreSrcs: Array<{ el: HTMLImageElement; src: string }> = []
    await Promise.all(imgs.map(async img => {
      const src = img.src
      if (!src || src.startsWith('data:') || src.startsWith(window.location.origin)) return
      try {
        const proxyUrl = `${API_BASE}/utils/proxy-image?url=${encodeURIComponent(src)}`
        const res  = await fetch(proxyUrl)
        const blob = await res.blob()
        const dataUrl = await new Promise<string>(resolve => {
          const reader = new FileReader()
          reader.onloadend = () => resolve(reader.result as string)
          reader.readAsDataURL(blob)
        })
        restoreSrcs.push({ el: img, src })
        img.src = dataUrl
      } catch { /* leave as-is */ }
    }))

    try {
      const [{ default: jsPDF }, { default: html2canvas }] = await Promise.all([
        import('jspdf'),
        import('html2canvas'),
      ])
      const pages = wrap.querySelectorAll<HTMLElement>('.dp-page')
      if (pages.length === 0) return
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'px', format: [PAGE_W, PAGE_H], hotfixes: ['px_scaling'] })
      for (let i = 0; i < pages.length; i++) {
        const canvas = await html2canvas(pages[i], {
          scale: 2,
          useCORS: false,
          allowTaint: false,
          backgroundColor: '#ffffff',
          width: PAGE_W,
          height: PAGE_H,
          windowWidth: PAGE_W,
          windowHeight: PAGE_H,
        })
        if (i > 0) pdf.addPage([PAGE_W, PAGE_H])
        pdf.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, PAGE_W, PAGE_H)
      }
      const name = (plan?.client_name || 'diet-plan').replace(/\s+/g, '-').toLowerCase()
      pdf.save(`${name}-diet-plan.pdf`)
    } catch {
      alert('Could not generate PDF. Please try again.')
    } finally {
      restoreSrcs.forEach(({ el, src }) => { el.src = src })
      wrap.style.transform = savedTransform
      setDownloading(false)
    }
  }

  const gymBrand = profile
    ? ({
        full_name:           profile.gym_name,
        email:               profile.email ?? '',
        phone_code:          profile.phone_code ?? '',
        phone_number:        profile.phone_number ?? '',
        documents:           { logo_url: profile.logo_url ?? null },
        city:                profile.city,
        state:               profile.state,
        bio:                 null,
        experience:          null,
        specialization:      [],
        degrees:             [],
        registration_number: null,
      } as unknown as DietitianProfile)
    : null

  if (loading) {
    return (
      <div className="cdp-root cdp-state-center" style={{ display: 'flex' }}>
        <div className="page-loader-spinner" />
      </div>
    )
  }

  if (error || !plan) {
    return (
      <div className="cdp-root cdp-state-center" style={{ display: 'flex' }}>
        <i className="fa-solid fa-triangle-exclamation" style={{ color: '#ef4444', fontSize: 28 }} />
        <p>{error ?? 'Plan not found'}</p>
        <button className="dd-cta-btn" onClick={() => navigate('/gym-owner-diet-plans')}>
          ← Back to Plans
        </button>
      </div>
    )
  }

  return (
    <div className="cdp-root">
      <div className="cdp-header">
        <button className="cdp-back-btn" onClick={() => navigate(`/gym-owner-diet-plans/${planId}`)}>
          <i className="fa-solid fa-arrow-left" />
        </button>
        <div>
          <h1 className="cdp-title">Diet Plan</h1>
          <p className="cdp-subtitle">{plan.client_name}</p>
        </div>
      </div>

      <div className="cdp-body">
        <div className="dpv-doc-outer">
          <div className="dpv-download-bar">
            <button className="dpv-download-btn" onClick={handleDownloadPdf} disabled={downloading}>
              {downloading
                ? <><i className="fa-solid fa-circle-notch fa-spin" /> Generating PDF…</>
                : <><i className="fa-solid fa-download" /> Download as PDF</>}
            </button>
          </div>

          <div ref={outerRef} style={{ width: '100%', overflow: 'hidden' }}>
            <div style={{
              width: PAGE_W * scale,
              height: docHeight ? docHeight * scale : 'auto',
              margin: '0 auto',
              position: 'relative',
              overflow: 'hidden',
            }}>
              <div
                ref={docRef}
                style={{
                  width: PAGE_W,
                  transformOrigin: 'top left',
                  transform: `scale(${scale})`,
                  position: 'absolute',
                  top: 0,
                  left: 0,
                }}
              >
                <WhiteLabelDietPlanDocument
                  plan={adaptPlanForDocument(plan)}
                  dietitian={gymBrand}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
