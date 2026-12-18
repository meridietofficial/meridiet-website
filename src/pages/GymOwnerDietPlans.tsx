import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import gymOwnerApi, { type GymPlanSummary } from '../api/gymOwner'
import type { DietPlanStatus } from '../api/dietitianDietPlan'

type Tab = 'all' | DietPlanStatus

const STATUS_META: Partial<Record<DietPlanStatus, { label: string; color: string }>> = {
  completed:  { label: 'Ready',      color: '#16a34a' },
  sent:       { label: 'Ready',      color: '#16a34a' },
  draft:      { label: 'Draft',      color: '#f59e0b' },
  generating: { label: 'Generating', color: '#3b82f6' },
  failed:     { label: 'Failed',     color: '#ef4444' },
  archived:   { label: 'Archived',   color: '#9ca3af' },
}

const PLAN_LABEL: Record<number, string> = { 1: '1 Week', 2: '1 Month' }
const DIET_LABEL: Record<string, string> = {
  vegetarian: 'Veg', non_vegetarian: 'Non-Veg', eggetarian: 'Eggetarian', vegan: 'Vegan',
}

function formatDate(iso: string): string {
  try { return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) }
  catch { return iso }
}

function getInitials(name: string): string {
  return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)
}

export default function GymOwnerDietPlans() {
  const navigate = useNavigate()
  const [tab, setTab]         = useState<Tab>('all')
  const [search, setSearch]   = useState('')
  const [plans, setPlans]     = useState<GymPlanSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState<string | null>(null)

  useEffect(() => { fetchPlans() }, [])

  async function fetchPlans() {
    setLoading(true)
    setError(null)
    try {
      const { plans: data } = await gymOwnerApi.listDietPlans({ limit: 50 })
      setPlans(data)
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to load plans')
    } finally {
      setLoading(false)
    }
  }

  const counts = {
    all:        plans.length,
    draft:      plans.filter(p => p.status === 'draft').length,
    generating: plans.filter(p => p.status === 'generating').length,
    completed:  plans.filter(p => p.status === 'completed' || p.status === 'sent').length,
    failed:     plans.filter(p => p.status === 'failed').length,
  }

  const filtered = plans.filter(p => {
    const matchTab = tab === 'all'
      || (tab === 'completed' ? (p.status === 'completed' || p.status === 'sent') : p.status === tab)
    const q = search.toLowerCase()
    const matchSearch = !q || p.client_name.toLowerCase().includes(q)
    return matchTab && matchSearch
  })

  const tabs: { key: Tab; label: string; count: number }[] = [
    { key: 'all',        label: 'All',        count: counts.all },
    { key: 'draft',      label: 'Draft',      count: counts.draft },
    { key: 'generating', label: 'Generating', count: counts.generating },
    { key: 'completed',  label: 'Ready',      count: counts.completed },
    { key: 'failed',     label: 'Failed',     count: counts.failed },
  ]

  return (
    <div className="dd-page">
      <div className="dd-page-header">
        <div>
          <h2 className="dd-page-title">Diet Plans</h2>
          <p className="dd-page-sub">All diet plans you've created for gym clients</p>
        </div>
        <button className="dd-cta-btn" onClick={() => navigate('/gym-owner-diet-plans/new')}>
          <i className="fa-solid fa-plus" /> New Plan
        </button>
      </div>

      {/* Tabs */}
      <div className="dmp-tabs">
        {tabs.map(t => (
          <button
            key={t.key}
            className={`dmp-tab${tab === t.key ? ' dmp-tab--active' : ''}`}
            onClick={() => setTab(t.key)}
          >
            {t.label}
            {t.count > 0 && <span className="dmp-tab-badge">{t.count}</span>}
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="dmp-search-row">
        <div className="dmp-search-wrap">
          <i className="fa-solid fa-magnifying-glass dmp-search-icon" />
          <input
            className="dmp-search"
            placeholder="Search by client name…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <button className="dmp-refresh-btn" onClick={fetchPlans} title="Refresh">
          <i className="fa-solid fa-rotate-right" />
        </button>
      </div>

      {/* Content */}
      {loading ? (
        <div className="dmp-empty"><div className="page-loader-spinner" /></div>
      ) : error ? (
        <div className="dmp-empty">
          <i className="fa-solid fa-triangle-exclamation" style={{ color: '#ef4444', fontSize: 28 }} />
          <p>{error}</p>
          <button className="dd-cta-btn" onClick={fetchPlans}>Retry</button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="dmp-empty">
          <i className="fa-solid fa-bowl-food" style={{ fontSize: 36, opacity: 0.25 }} />
          <p>{search ? `No plans matching "${search}"` : 'No plans here yet'}</p>
          {tab === 'all' && !search && (
            <button className="dd-cta-btn" onClick={() => navigate('/gym-owner-diet-plans/new')}>
              Create your first plan →
            </button>
          )}
        </div>
      ) : (
        <div className="dp-list">
          {filtered.map(plan => {
            const meta = STATUS_META[plan.status] ?? { label: plan.status, color: '#6b7280' }
            const isReady = plan.status === 'completed' || plan.status === 'sent'
            const isGenerating = plan.status === 'generating'
            const statusColor = isReady ? 'green' : plan.status === 'draft' ? 'orange' : plan.status === 'generating' ? 'blue' : plan.status === 'failed' ? 'red' : 'gray'

            return (
              <div
                key={plan.id}
                className="dp-card"
                onClick={() => navigate(`/gym-owner-diet-plans/${plan.id}`)}
              >
                <div className="dp-card-top">
                  <div className="dp-card-title-wrap">
                    <span className={`dp-status dp-status--${statusColor}`}>
                      {isGenerating && <i className="fa-solid fa-spinner fa-spin" style={{ marginRight: 4 }} />}
                      {meta.label}
                    </span>
                    <div className="dp-client-pill">
                      <span className="dp-client-avatar">{getInitials(plan.client_name)}</span>
                      <span className="dp-client-name-text">{plan.client_name}</span>
                    </div>
                    {(plan.form_age || plan.form_gender || plan.form_diet_type) && (
                      <span style={{ fontSize: 12, color: '#6b7280' }}>
                        {[
                          plan.form_age ? `${plan.form_age} yrs` : null,
                          plan.form_gender ? plan.form_gender.charAt(0).toUpperCase() + plan.form_gender.slice(1) : null,
                          plan.form_diet_type ? (DIET_LABEL[plan.form_diet_type] ?? plan.form_diet_type) : null,
                        ].filter(Boolean).join(' · ')}
                      </span>
                    )}
                    {plan.form_plan_type && (
                      <span className="dmp-tag">{PLAN_LABEL[plan.form_plan_type] ?? `Type ${plan.form_plan_type}`}</span>
                    )}
                    {plan.form_goals?.slice(0, 2).map((g, i) => (
                      <span key={i} className="dmp-tag">{g.replace(/_/g, ' ')}</span>
                    ))}
                    <span style={{ fontSize: 11, color: '#9ca3af', marginLeft: 4 }}>
                      {formatDate(plan.created_at)}
                    </span>
                  </div>

                  <div className="dp-card-actions" onClick={e => e.stopPropagation()}>
                    <button
                      className="dp-btn-view"
                      onClick={() => navigate(`/gym-owner-diet-plans/${plan.id}`)}
                    >
                      <i className="fa-solid fa-eye" /> View
                    </button>
                    {plan.status === 'draft' && (
                      <button
                        className="dp-btn-view"
                        onClick={() => navigate(`/gym-owner-diet-plans/${plan.id}/edit`)}
                      >
                        <i className="fa-solid fa-pen" /> Edit
                      </button>
                    )}
                    {isReady && (
                      <button
                        className="dp-btn-view"
                        onClick={() => navigate(`/gym-owner-diet-plans/${plan.id}/edit-content`)}
                      >
                        <i className="fa-solid fa-pen" /> Edit
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
