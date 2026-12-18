import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams, useOutletContext } from 'react-router-dom'
import gymOwnerApi, { type GymPlanDetail } from '../api/gymOwner'
import { ApiError } from '../api/client'
import { useToast } from '../context/ToastContext'
import ManualDietPlanDocument, { PAGE_W, PAGE_H } from '../components/ManualDietPlanDocument'
import type { GymOwnerOutletContext } from '../components/GymOwnerLayout'
import type { DietitianProfile } from '../api/dietitian'

/* Convert flat GymPlanDetail → nested doc shape ManualDietPlanDocument expects */
function gymPlanToDoc(plan: GymPlanDetail): any {
  const fd = (plan.form ?? {}) as Record<string, unknown>
  return {
    summary: {
      client_name:      plan.client_name,
      calorie_range:    plan.calorie_range,
      plan_duration:    plan.plan_duration,
      primary_goal:     plan.primary_goal,
      protein_target_g: plan.protein_target_g,
      carbs_target_g:   plan.carbs_target_g,
      fat_target_g:     plan.fat_target_g,
    },
    client_profile: {
      personal_information: {
        full_name:     plan.client_name,
        age:           fd.age,
        gender:        fd.gender,
        date_of_birth: fd.dob,
        height:        fd.height ? `${fd.height} ${fd.height_unit ?? 'cm'}` : null,
        phone:         fd.whatsapp ?? null,
        email:         fd.email    ?? null,
        city:          fd.city     ?? null,
        state:         fd.state    ?? null,
      },
      current_vitals: {
        weight_kg:    fd.weight,
        height_cm:    typeof fd.height === 'string' ? parseFloat(fd.height as string) : fd.height,
        bmi:          plan.bmi,
        bmi_category: plan.bmi_category,
        bmr_kcal:     plan.bmr,
        tdee_kcal:    plan.tdee,
      },
      health_and_fitness_goals: {
        goals:        fd.goals,
        health_notes: fd.health_notes,
      },
      lifestyle_overview: {
        activity_level:   fd.activity_level,
        work_type:        fd.work_type,
        workout_type:     fd.workout_type,
        smoke_alcohol:    fd.smoke_alcohol,
        digestive_health: fd.digestive_health,
      },
      medical_information: {
        medical_conditions: fd.medical_conditions,
        other_condition:    fd.other_condition,
        on_medication:      fd.on_medication,
        medications:        fd.medications,
        food_allergies:     fd.food_allergies,
      },
      dietary_information: {
        diet_type:          fd.diet_type,
        cuisine_preference: fd.cuisine_preference,
        favorite_foods:     fd.favorite_foods,
        foods_dislike:      fd.foods_dislike,
      },
    },
    weeks:            plan.weeks,
    featured_recipes: plan.featured_recipes,
    general_tips:     plan.general_tips,
    hydration_guide:  plan.hydration_guide,
  }
}

/* ─── Inline document preview with download ─── */
function PlanDocPreview({ plan, gymBrand }: {
  plan: GymPlanDetail
  gymBrand: DietitianProfile | null
}) {
  const outerRef = useRef<HTMLDivElement>(null)
  const docRef   = useRef<HTMLDivElement>(null)
  const [scale, setScale]         = useState(1)
  const [docHeight, setDocHeight] = useState(PAGE_H)
  const [downloading, setDownloading] = useState(false)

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
  }, [])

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
      const name = (plan.client_name || 'diet-plan').replace(/\s+/g, '-').toLowerCase()
      pdf.save(`${name}-diet-plan.pdf`)
    } catch {
      alert('Could not generate PDF. Please try again.')
    } finally {
      restoreSrcs.forEach(({ el, src }) => { el.src = src })
      wrap.style.transform = savedTransform
      setDownloading(false)
    }
  }

  return (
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
            <ManualDietPlanDocument
              plan={gymPlanToDoc(plan)}
              dietitian={gymBrand}
            />
          </div>
        </div>
      </div>
    </div>
  )
}

/* ─── Status badge helper ─── */
const STATUS_MAP: Record<string, { label: string; color: string }> = {
  draft:      { label: 'Draft',      color: 'gray'   },
  generating: { label: 'Generating', color: 'yellow' },
  completed:  { label: 'Completed',  color: 'green'  },
  sent:       { label: 'Sent',       color: 'green'  },
  failed:     { label: 'Failed',     color: 'red'    },
}

export default function GymOwnerPlanDetail() {
  const { planId } = useParams<{ planId: string }>()
  const navigate = useNavigate()
  const { showToast } = useToast()
  const { profile } = useOutletContext<GymOwnerOutletContext>()

  const [plan, setPlan]       = useState<GymPlanDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState<string | null>(null)
  const [generating, setGenerating] = useState(false)
  const pollRef = useRef<number | null>(null)

  async function loadPlan() {
    try {
      const data = await gymOwnerApi.getDietPlan(Number(planId))
      setPlan(data)
      return data
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to load plan')
      return null
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadPlan().then(data => {
      if (data?.status === 'generating') startPolling()
    })
    return () => stopPolling()
  }, [planId])

  function startPolling() {
    setGenerating(true)
    pollRef.current = window.setInterval(async () => {
      const data = await loadPlan()
      if (data && data.status !== 'generating') {
        stopPolling()
        setGenerating(false)
        if (data.status === 'completed' || data.status === 'sent') {
          showToast('Diet plan generated successfully!', 'success')
        } else if (data.status === 'failed') {
          showToast('Diet plan generation failed. Please contact support.', 'error')
        }
      }
    }, 5000)
  }

  function stopPolling() {
    if (pollRef.current !== null) {
      clearInterval(pollRef.current)
      pollRef.current = null
    }
  }

  async function handleGenerate() {
    if (!plan) return
    setGenerating(true)
    try {
      await gymOwnerApi.generateDietPlan(plan.id)
      await loadPlan()
      startPolling()
    } catch (err) {
      setGenerating(false)
      showToast(err instanceof ApiError ? err.message : 'Failed to start generation', 'error')
    }
  }

  // Map gym owner profile → DietitianProfile shape for ManualDietPlanDocument branding
  const gymBrand = profile
    ? ({
        full_name:           profile.gym_name,
        email:               profile.email ?? '',
        phone_code:          profile.phone_code ?? '',
        phone_number:        profile.phone_number ?? '',
        avatar_url:          null,
        documents: {
          profile_photo:            null,
          logo_url:                 profile.logo_url ?? null,
          degree_certificate:       null,
          registration_certificate: null,
          id_proof:                 null,
          experience_certificate:   null,
        },
        city:                profile.city ?? null,
        state:               profile.state ?? null,
        bio:                 null,
        experience:          null,
        specialization:      [],
        degrees:             [],
        registration_number: null,
        languages:           [],
        services:            [],
        awards:              [],
        gym_address:         [profile.address, profile.city, profile.state, profile.pincode, 'India']
                               .filter(Boolean).join(', ') || undefined,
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

  const isReady         = plan.status === 'completed' || plan.status === 'sent'
  const isGeneratingNow = plan.status === 'generating' || generating
  const isFailed        = plan.status === 'failed'
  const isDraft         = plan.status === 'draft'
  const sm              = STATUS_MAP[plan.status] ?? { label: plan.status, color: 'gray' }

  return (
    <div className="cdp-root">
      <div className="cdp-header">
        <button className="cdp-back-btn" onClick={() => navigate('/gym-owner-diet-plans')}>
          <i className="fa-solid fa-arrow-left" />
        </button>
        <div style={{ flex: 1 }}>
          <h1 className="cdp-title">
            {isReady ? 'Diet Plan' : 'Draft Diet Plan'}
            <span className={`dp-status dp-status--${sm.color}`} style={{ marginLeft: 10, verticalAlign: 'middle', fontSize: 12 }}>
              {sm.label}
            </span>
          </h1>
          <p className="cdp-subtitle">{plan.client_name}</p>
        </div>
        {isDraft && !isGeneratingNow && (
          <button
            className="dp-btn-primary"
            onClick={() => navigate(`/gym-owner-diet-plans/${plan.id}/edit`)}
          >
            <i className="fa-solid fa-pen" /> Edit Draft
          </button>
        )}
        {isReady && (
          <button
            className="dp-btn-primary"
            onClick={() => navigate(`/gym-owner-diet-plans/${plan.id}/edit-content`)}
          >
            <i className="fa-solid fa-pen" /> Edit Plan
          </button>
        )}
      </div>

      <div className="cdp-body">

        {/* Generating banner */}
        {isGeneratingNow && (
          <div className="ddp-generating-banner">
            <div className="ddp-gen-spinner" />
            <div>
              <p className="ddp-gen-title">AI is generating the diet plan…</p>
              <p className="ddp-gen-sub">This usually takes 2–5 minutes. Please keep this page open or check back later.</p>
            </div>
          </div>
        )}

        {/* Failed banner */}
        {isFailed && (
          <div className="ddp-generating-banner" style={{ background: '#fef2f2', borderColor: '#fecaca' }}>
            <i className="fa-solid fa-circle-xmark" style={{ color: '#ef4444', fontSize: 20 }} />
            <div>
              <p className="ddp-gen-title" style={{ color: '#dc2626' }}>Generation Failed</p>
              <p className="ddp-gen-sub">Something went wrong. Please contact support and we'll resolve it quickly.</p>
            </div>
          </div>
        )}

        {/* Draft — generate CTA */}
        {isDraft && !isGeneratingNow && (
          <div className="ddp-generate-cta">
            <div className="ddp-generate-cta-left">
              <span className="ddp-generate-cta-icon">🤖</span>
              <div>
                <p className="ddp-generate-cta-title">Ready to generate the diet plan?</p>
                <p className="ddp-generate-cta-sub">
                  AI will build a personalised meal plan for <strong>{plan.client_name}</strong> based on the health details submitted.
                </p>
              </div>
            </div>
            <button className="ddp-generate-cta-btn" onClick={handleGenerate} disabled={generating}>
              {generating
                ? <><i className="fa-solid fa-spinner fa-spin" /> Generating…</>
                : <><i className="fa-solid fa-wand-magic-sparkles" /> Generate Diet Plan</>}
            </button>
          </div>
        )}

        {/* Completed / Sent — inline document preview */}
        {isReady && (
          <PlanDocPreview plan={plan} gymBrand={gymBrand} />
        )}

      </div>
    </div>
  )
}
