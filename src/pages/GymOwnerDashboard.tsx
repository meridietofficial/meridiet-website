import { useEffect, useState } from 'react'
import { useNavigate, useOutletContext } from 'react-router-dom'
import gymOwnerApi, { type GymPlanSummary } from '../api/gymOwner'
import type { GymOwnerOutletContext } from '../components/GymOwnerLayout'
import type { DietPlanStatus } from '../api/dietitianDietPlan'

const STATUS_META: Partial<Record<DietPlanStatus, { label: string; color: string }>> = {
  completed:  { label: 'Ready',      color: '#16a34a' },
  sent:       { label: 'Ready',      color: '#16a34a' },
  draft:      { label: 'Draft',      color: '#f59e0b' },
  generating: { label: 'Generating', color: '#3b82f6' },
  failed:     { label: 'Failed',     color: '#ef4444' },
  archived:   { label: 'Archived',   color: '#9ca3af' },
}

function formatDate(iso: string): string {
  try { return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) }
  catch { return iso }
}

function getInitials(name: string): string {
  return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)
}

export default function GymOwnerDashboard() {
  const navigate = useNavigate()
  const { profile, profileLoading } = useOutletContext<GymOwnerOutletContext>()

  const [plans, setPlans]     = useState<GymPlanSummary[]>([])
  const [plansLoading, setPlansLoading] = useState(true)

  useEffect(() => {
    gymOwnerApi.listDietPlans({ limit: 50 })
      .then(({ plans: data }) => setPlans(data))
      .catch(() => {})
      .finally(() => setPlansLoading(false))
  }, [])

  const totalPlans     = plans.length
  const completedPlans = plans.filter(p => p.status === 'completed' || p.status === 'sent').length
  const draftPlans     = plans.filter(p => p.status === 'draft').length
  const recentPlans    = [...plans].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()).slice(0, 5)

  return (
    <div className="dd-page">
      <div className="dd-page-header">
        <div>
          <h2 className="dd-page-title">
            {profileLoading ? 'Dashboard' : `${profile?.gym_name ?? 'Your Gym'}`}
          </h2>
          <p className="dd-page-sub">Manage your clients' diet plans</p>
        </div>
        <button className="dd-cta-btn" onClick={() => navigate('/gym-owner-diet-plans/new')}>
          <i className="fa-solid fa-plus" /> New Diet Plan
        </button>
      </div>

      {/* Stats */}
      <div className="dd-stats-row">
        <div className="dd-stat-card">
          <div className="dd-stat-icon" style={{ background: 'rgba(22,163,74,0.1)', color: '#16a34a' }}>
            <i className="fa-solid fa-coins" />
          </div>
          <div>
            <p className="dd-stat-label">Plan Credits</p>
            <p className="dd-stat-value">
              {profileLoading ? '—' : `₹${(profile?.plan_credits ?? 0).toLocaleString('en-IN')}`}
            </p>
          </div>
        </div>

        <div className="dd-stat-card">
          <div className="dd-stat-icon" style={{ background: 'rgba(59,130,246,0.1)', color: '#3b82f6' }}>
            <i className="fa-solid fa-bowl-food" />
          </div>
          <div>
            <p className="dd-stat-label">Total Plans</p>
            <p className="dd-stat-value">{plansLoading ? '—' : totalPlans}</p>
          </div>
        </div>

        <div className="dd-stat-card">
          <div className="dd-stat-icon" style={{ background: 'rgba(22,163,74,0.1)', color: '#16a34a' }}>
            <i className="fa-solid fa-circle-check" />
          </div>
          <div>
            <p className="dd-stat-label">Generated</p>
            <p className="dd-stat-value">{plansLoading ? '—' : completedPlans}</p>
          </div>
        </div>

        <div className="dd-stat-card">
          <div className="dd-stat-icon" style={{ background: 'rgba(245,158,11,0.1)', color: '#f59e0b' }}>
            <i className="fa-solid fa-pen-to-square" />
          </div>
          <div>
            <p className="dd-stat-label">Drafts</p>
            <p className="dd-stat-value">{plansLoading ? '—' : draftPlans}</p>
          </div>
        </div>
      </div>

      {/* Quick create + recent plans */}
      <div className="dd-two-col">
        {/* Quick actions */}
        <div className="dd-card">
          <h3 className="dd-card-title">Quick Actions</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 12 }}>
            <button className="dd-quick-btn" onClick={() => navigate('/gym-owner-diet-plans/new')}>
              <i className="fa-solid fa-plus-circle" />
              <div>
                <p style={{ fontWeight: 600, margin: 0, fontSize: 14 }}>Create New Diet Plan</p>
                <p style={{ margin: 0, fontSize: 12, color: '#6b7280' }}>Generate AI-powered plans for your gym clients</p>
              </div>
              <i className="fa-solid fa-chevron-right" style={{ marginLeft: 'auto', color: '#9ca3af' }} />
            </button>
            <button className="dd-quick-btn" onClick={() => navigate('/gym-owner-diet-plans')}>
              <i className="fa-solid fa-list" />
              <div>
                <p style={{ fontWeight: 600, margin: 0, fontSize: 14 }}>View All Plans</p>
                <p style={{ margin: 0, fontSize: 12, color: '#6b7280' }}>Manage and download your client diet charts</p>
              </div>
              <i className="fa-solid fa-chevron-right" style={{ marginLeft: 'auto', color: '#9ca3af' }} />
            </button>
            <button className="dd-quick-btn" onClick={() => navigate('/gym-owner-profile')}>
              <i className="fa-solid fa-dumbbell" />
              <div>
                <p style={{ fontWeight: 600, margin: 0, fontSize: 14 }}>Gym Profile</p>
                <p style={{ margin: 0, fontSize: 12, color: '#6b7280' }}>Update your gym info and view credits</p>
              </div>
              <i className="fa-solid fa-chevron-right" style={{ marginLeft: 'auto', color: '#9ca3af' }} />
            </button>
          </div>
        </div>

        {/* Recent plans */}
        <div className="dd-card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <h3 className="dd-card-title" style={{ margin: 0 }}>Recent Plans</h3>
            <button
              style={{ background: 'none', border: 'none', color: '#16a34a', fontSize: 13, cursor: 'pointer', fontWeight: 600 }}
              onClick={() => navigate('/gym-owner-diet-plans')}
            >
              View all →
            </button>
          </div>

          {plansLoading ? (
            <p style={{ color: '#9ca3af', fontSize: 14, textAlign: 'center', padding: '20px 0' }}>Loading…</p>
          ) : recentPlans.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '24px 0', color: '#6b7280' }}>
              <i className="fa-solid fa-bowl-food" style={{ fontSize: 28, marginBottom: 10, opacity: 0.3 }} />
              <p style={{ fontSize: 14, margin: 0 }}>No plans yet. Create your first one!</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {recentPlans.map(plan => {
                const meta = STATUS_META[plan.status] ?? { label: plan.status, color: '#6b7280' }
                return (
                  <button
                    key={plan.id}
                    className="dd-recent-item"
                    onClick={() => navigate(`/gym-owner-diet-plans/${plan.id}`)}
                  >
                    <div className="dd-recent-avatar">{getInitials(plan.client_name)}</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ fontWeight: 600, fontSize: 14, margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {plan.client_name}
                      </p>
                      <p style={{ fontSize: 12, color: '#6b7280', margin: 0 }}>{formatDate(plan.created_at)}</p>
                    </div>
                    <span style={{ fontSize: 11, fontWeight: 600, color: meta.color, background: `${meta.color}18`, borderRadius: 6, padding: '3px 8px', flexShrink: 0 }}>
                      {meta.label}
                    </span>
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* Credits info */}
      {!profileLoading && (profile?.plan_credits ?? 0) < 100 && (
        <div style={{ background: '#fffbeb', border: '1px solid #fcd34d', borderRadius: 12, padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 12, marginTop: 4 }}>
          <i className="fa-solid fa-triangle-exclamation" style={{ color: '#d97706', fontSize: 18 }} />
          <div>
            <p style={{ fontWeight: 600, fontSize: 14, margin: 0, color: '#92400e' }}>Low Plan Credits</p>
            <p style={{ fontSize: 13, margin: 0, color: '#78350f' }}>
              Your balance is ₹{profile?.plan_credits ?? 0}. Contact support to recharge and generate more diet plans.
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
