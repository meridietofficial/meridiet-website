import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import gymOwnerApi, { type CreateGymPlanBody } from '../api/gymOwner'
import { ApiError } from '../api/client'
import { useToast } from '../context/ToastContext'
import DietPlanFormFields, { DietPlanFormValues, EMPTY_FORM, ACTIVITY_OPTIONS } from '../components/DietPlanFormFields'

const GYM_ACTIVITY_OPTIONS = ACTIVITY_OPTIONS.filter(a => a.value !== 'super_active')
import SearchableSelect from '../components/SearchableSelect'
import { IN_STATES } from '../data/indiaCities'

type ClientInfo = {
  full_name: string
  email: string
  whatsapp: string
  city: string
  state: string
  stateCode: string
  breakfast_time: string
  lunch_time: string
  evening_snack_time: string
  dinner_time: string
  whey_protein: string
}

const TIMES = [
  '6:00 AM','6:30 AM','7:00 AM','7:30 AM','8:00 AM','8:30 AM','9:00 AM','9:30 AM',
  '10:00 AM','10:30 AM','11:00 AM','11:30 AM','12:00 PM','12:30 PM','1:00 PM','1:30 PM',
  '2:00 PM','2:30 PM','3:00 PM','3:30 PM','4:00 PM','4:30 PM','5:00 PM','5:30 PM',
  '6:00 PM','6:30 PM','7:00 PM','7:30 PM','8:00 PM','8:30 PM','9:00 PM','9:30 PM','10:00 PM',
]

const MEAL_TIMES = [
  { lbl: 'Breakfast',     icon: '☀️',  key: 'breakfast_time'     },
  { lbl: 'Lunch',         icon: '🌤️', key: 'lunch_time'         },
  { lbl: 'Evening Snack', icon: '🌅',  key: 'evening_snack_time' },
  { lbl: 'Dinner',        icon: '🌙',  key: 'dinner_time'        },
]

const WHEY_OPTIONS = [
  { value: 'yes_using',      label: 'Yes, I already use it', icon: '💪', desc: 'Include shakes in plan' },
  { value: 'open_to_trying', label: 'Open to trying it',     icon: '🤔', desc: 'Willing if recommended' },
  { value: 'no_food_only',   label: 'No, prefer food-only',  icon: '🥗', desc: 'Whole foods only' },
]

function isFormComplete(f: DietPlanFormValues, c: ClientInfo): boolean {
  return (
    c.full_name.trim().length > 0 &&
    f.goals.length > 0 &&
    !!f.gender &&
    !!f.height &&
    !!f.weight &&
    !!f.activity_level &&
    !!f.work_type &&
    !!f.workout_type &&
    !!f.diet_type &&
    f.medical_conditions.length > 0 &&
    !!f.on_medication &&
    !!f.digestive_health &&
    !!f.smoke_alcohol
  )
}

function buildBody(client: ClientInfo, form: DietPlanFormValues): CreateGymPlanBody {
  const goals = form.goals.map(g => g === 'other' && form.goals_other ? form.goals_other : g)
  return {
    full_name:           client.full_name.trim(),
    email:               client.email.trim()    || undefined,
    whatsapp:            client.whatsapp.trim() || undefined,
    city:                client.city.trim()     || undefined,
    state:               client.state.trim()    || undefined,
    breakfast_time:      client.breakfast_time      || undefined,
    lunch_time:          client.lunch_time          || undefined,
    evening_snack_time:  client.evening_snack_time  || undefined,
    dinner_time:         client.dinner_time         || undefined,
    whey_protein:        client.whey_protein        || undefined,
    plan_type:           form.plan_type ? Number(form.plan_type) : undefined,
    dob:                 form.dob    || undefined,
    age:                 form.age    ? Number(form.age)    : undefined,
    gender:              form.gender || undefined,
    height:              form.height || undefined,
    height_unit:         form.height_unit,
    weight:              form.weight ? Number(form.weight) : undefined,
    weight_unit:         form.weight_unit,
    goals:               goals.length ? goals : undefined,
    activity_level:      form.activity_level   || undefined,
    work_type:           form.work_type        || undefined,
    workout_type:        form.workout_type     || undefined,
    diet_type:           form.diet_type        || undefined,
    cuisine_preference:  form.cuisine_preference.length ? form.cuisine_preference : undefined,
    food_allergies:      form.food_allergies.length    ? form.food_allergies    : undefined,
    foods_dislike:       form.foods_dislike    || undefined,
    favorite_foods:      form.favorite_foods   || undefined,
    medical_conditions:  form.medical_conditions.length ? form.medical_conditions : undefined,
    other_condition:     form.other_condition  || undefined,
    on_medication:       form.on_medication    || undefined,
    medications:         form.medications      || undefined,
    digestive_health:    form.digestive_health || undefined,
    smoke_alcohol:       form.smoke_alcohol    || undefined,
    health_notes:        form.health_notes     || undefined,
  }
}

export default function GymOwnerEditDietPlan() {
  const { planId } = useParams<{ planId: string }>()
  const navigate = useNavigate()
  const { showToast } = useToast()

  const [client, setClient] = useState<ClientInfo>({
    full_name: '', email: '', whatsapp: '',
    city: '', state: '', stateCode: '',
    breakfast_time: '8:00 AM', lunch_time: '1:30 PM',
    evening_snack_time: '5:00 PM', dinner_time: '8:30 PM',
    whey_protein: '',
  })
  const [form, setForm]     = useState<DietPlanFormValues>(EMPTY_FORM)
  const [loading, setLoading]     = useState(true)
  const [saving, setSaving]       = useState(false)
  const [generating, setGenerating] = useState(false)
  const [error, setError]         = useState<string | null>(null)
  const [cities, setCities] = useState<string[]>([])
  const [citiesLoading, setCitiesLoading] = useState(false)

  useEffect(() => {
    gymOwnerApi.getDietPlan(Number(planId))
      .then(plan => {
        const f = plan.form ?? {}
        const str = (v: unknown) => v != null ? String(v) : ''
        const arr = (v: unknown): string[] => Array.isArray(v) ? v.map(String) : []

        setClient({
          full_name:          plan.client_name ?? '',
          email:              str(f.email),
          whatsapp:           str(f.whatsapp),
          city:               str(f.city),
          state:              str(f.state),
          stateCode:          IN_STATES.find(s => s.name === str(f.state))?.isoCode ?? '',
          breakfast_time:     str(f.breakfast_time) || '8:00 AM',
          lunch_time:         str(f.lunch_time) || '1:30 PM',
          evening_snack_time: str(f.evening_snack_time) || '5:00 PM',
          dinner_time:        str(f.dinner_time) || '8:30 PM',
          whey_protein:       str(f.whey_protein),
        })

        setForm({
          ...EMPTY_FORM,
          plan_type:          str(f.plan_type),
          dob:                str(f.dob).split('T')[0] || '',
          age:                str(f.age),
          gender:             str(f.gender),
          height:             str(f.height),
          height_unit:        (f.height_unit as 'cm' | 'ft_in') || 'cm',
          weight:             str(f.weight),
          weight_unit:        (f.weight_unit as 'kg' | 'lbs') || 'kg',
          goals:              arr(f.goals),
          activity_level:     str(f.activity_level),
          work_type:          str(f.work_type),
          workout_type:       str(f.workout_type),
          diet_type:          str(f.diet_type),
          cuisine_preference: arr(f.cuisine_preference),
          food_allergies:     arr(f.food_allergies),
          foods_dislike:      str(f.foods_dislike),
          favorite_foods:     str(f.favorite_foods),
          medical_conditions: arr(f.medical_conditions),
          other_condition:    str(f.other_condition),
          on_medication:      str(f.on_medication),
          medications:        str(f.medications),
          digestive_health:   str(f.digestive_health),
          smoke_alcohol:      str(f.smoke_alcohol),
          health_notes:       str(f.health_notes),
        })

        // Load cities if state is set
        if (f.state) {
          fetch('https://countriesnow.space/api/v0.1/countries/state/cities', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ country: 'India', state: str(f.state) }),
          })
            .then(r => r.json())
            .then(data => setCities(Array.isArray(data?.data) ? data.data : []))
            .catch(() => {})
        }
      })
      .catch(e => setError(e instanceof Error ? e.message : 'Failed to load plan'))
      .finally(() => setLoading(false))
  }, [planId])

  function setClientField<K extends keyof ClientInfo>(key: K, val: ClientInfo[K]) {
    setClient(prev => ({ ...prev, [key]: val }))
  }

  function setField<K extends keyof DietPlanFormValues>(key: K, val: DietPlanFormValues[K]) {
    setForm(prev => ({ ...prev, [key]: val }))
  }

  async function handleStateChange(code: string) {
    const name = IN_STATES.find(s => s.isoCode === code)?.name ?? ''
    setClient(prev => ({ ...prev, stateCode: code, state: name, city: '' }))
    if (!name) { setCities([]); return }
    setCitiesLoading(true)
    fetch('https://countriesnow.space/api/v0.1/countries/state/cities', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ country: 'India', state: name }),
    })
      .then(r => r.json())
      .then(data => setCities(Array.isArray(data?.data) ? data.data : []))
      .catch(() => setCities([]))
      .finally(() => setCitiesLoading(false))
  }

  async function handleSave() {
    setError(null)
    setSaving(true)
    try {
      await gymOwnerApi.updateDietPlan(Number(planId), buildBody(client, form))
      showToast('Draft updated!', 'success')
      navigate(`/gym-owner-diet-plans/${planId}`)
    } catch (e: unknown) {
      const msg = e instanceof ApiError ? e.message : (e instanceof Error ? e.message : 'Failed to save')
      setError(msg)
      showToast(msg, 'error')
    } finally {
      setSaving(false)
    }
  }

  async function handleSaveAndGenerate() {
    setError(null)
    setGenerating(true)
    try {
      await gymOwnerApi.updateDietPlan(Number(planId), buildBody(client, form))
      await gymOwnerApi.generateDietPlan(Number(planId))
      showToast('Generating diet plan…', 'success')
      navigate(`/gym-owner-diet-plans/${planId}`)
    } catch (e: unknown) {
      const msg = e instanceof ApiError ? e.message : (e instanceof Error ? e.message : 'Failed to generate')
      setError(msg)
      showToast(msg, 'error')
    } finally {
      setGenerating(false)
    }
  }

  if (loading) {
    return (
      <div className="dd-page" style={{ display: 'flex', justifyContent: 'center', padding: 60 }}>
        <div className="page-loader-spinner" />
      </div>
    )
  }

  if (error && !client.full_name) {
    return (
      <div className="dd-page">
        <div className="dmp-empty" style={{ marginTop: 40 }}>
          <i className="fa-solid fa-triangle-exclamation" style={{ color: '#ef4444', fontSize: 32 }} />
          <p>{error}</p>
          <button className="dd-cta-btn" onClick={() => navigate('/gym-owner-diet-plans')}>← Back</button>
        </div>
      </div>
    )
  }

  const canSave = isFormComplete(form, client)

  return (
    <div className="cdp-root">

      <div className="cdp-header">
        <button className="cdp-back-btn" onClick={() => navigate(`/gym-owner-diet-plans/${planId}`)}>
          <i className="fa-solid fa-arrow-left" />
        </button>
        <div>
          <h1 className="cdp-title">Edit Plan</h1>
          <p className="cdp-subtitle">Update the client's details</p>
        </div>
      </div>

      <div className="cdp-body">

        <div className="cdp-section">
          <h3 className="cdp-section-title"><span>👤</span> Client Information</h3>
          <div className="cdp-row">
            <div className="cdp-field">
              <label className="cdp-label">Full Name <span className="cdp-req">*</span></label>
              <input
                className="cdp-input"
                placeholder="e.g. Rahul Sharma"
                value={client.full_name}
                onChange={e => setClientField('full_name', e.target.value)}
                disabled={saving}
              />
            </div>
            <div className="cdp-field">
              <label className="cdp-label">Email</label>
              <input
                className="cdp-input"
                type="email"
                placeholder="rahul@gmail.com"
                value={client.email}
                onChange={e => setClientField('email', e.target.value)}
                disabled={saving}
              />
            </div>
          </div>
          <div className="cdp-row" style={{ marginTop: 14 }}>
            <div className="cdp-field">
              <label className="cdp-label">WhatsApp Number</label>
              <input
                className="cdp-input"
                type="tel"
                placeholder="9876543210"
                value={client.whatsapp}
                onChange={e => setClientField('whatsapp', e.target.value)}
                disabled={saving}
              />
            </div>
            <div className="cdp-field">
              <label className="cdp-label">State</label>
              <SearchableSelect
                options={IN_STATES.map(s => ({ value: s.isoCode, label: s.name }))}
                value={client.stateCode}
                onChange={handleStateChange}
                placeholder="Select state"
                searchPlaceholder="Search state..."
                disabled={saving}
              />
            </div>
          </div>
          <div className="cdp-row" style={{ marginTop: 14 }}>
            <div className="cdp-field">
              <label className="cdp-label">City</label>
              <SearchableSelect
                options={cities.map(c => ({ value: c, label: c }))}
                value={client.city}
                onChange={city => setClientField('city', city)}
                placeholder={citiesLoading ? 'Loading cities…' : !client.state ? 'Select state first' : 'Select city'}
                searchPlaceholder="Search city..."
                disabled={!client.state || citiesLoading || saving}
              />
            </div>
            <div className="cdp-field" />
          </div>
        </div>

        <DietPlanFormFields
          form={form}
          onChange={setField}
          disabled={saving}
          activityOptions={GYM_ACTIVITY_OPTIONS}
          afterLifestyle={
            <div className="cdp-section">
              <h3 className="cdp-section-title"><span>🕐</span> Preferred Meal Timings</h3>
              <p className="cdp-section-sub">Optional — helps AI tailor the schedule to the client's daily routine.</p>
              <div className="fp-timings-grid">
                {MEAL_TIMES.map(t => (
                  <div key={t.key} className="fp-timing-card">
                    <div className="fp-timing-header">
                      <span className="fp-timing-icon">{t.icon}</span>
                      <span className="fp-timing-lbl">{t.lbl}</span>
                    </div>
                    <select
                      className="fp-timing-select"
                      disabled={saving}
                      value={(client as Record<string, string>)[t.key] || ''}
                      onChange={e => setClientField(t.key as keyof ClientInfo, e.target.value)}
                    >
                      <option value="">Select time</option>
                      {TIMES.map(tt => <option key={tt}>{tt}</option>)}
                    </select>
                  </div>
                ))}
              </div>
            </div>
          }
          afterFoodPrefs={
            <div className="cdp-section">
              <h3 className="cdp-section-title"><span>🥛</span> Whey Protein / Supplements</h3>
              <p className="cdp-section-sub">Should we include protein shakes or supplements in the plan?</p>
              <div className="fp-diet-grid">
                {WHEY_OPTIONS.map(opt => (
                  <button
                    key={opt.value}
                    type="button"
                    disabled={saving}
                    className={`fp-diet-card${client.whey_protein === opt.value ? ' sel' : ''}`}
                    onClick={() => setClientField('whey_protein', client.whey_protein === opt.value ? '' : opt.value)}
                  >
                    {client.whey_protein === opt.value && <span className="fp-diet-check">✓</span>}
                    <span className="fp-diet-icon">{opt.icon}</span>
                    <strong className="fp-diet-name">{opt.label}</strong>
                    <span className="fp-diet-desc">{opt.desc}</span>
                  </button>
                ))}
              </div>
            </div>
          }
        />

        {error && (
          <div className="cdp-error">
            <i className="fa-solid fa-circle-exclamation" /> {error}
          </div>
        )}

        {!canSave && (
          <div style={{
            background: '#fefce8', border: '1px solid #fde68a',
            borderRadius: 10, padding: '10px 14px',
            fontSize: 13, color: '#92400e',
          }}>
            <i className="fa-solid fa-triangle-exclamation" style={{ marginRight: 6 }} />
            Fill in Client Name and all required health fields (*) to save.
          </div>
        )}

      </div>

      <div className="cdp-sticky-footer">
        <button className="cdp-btn-cancel" onClick={() => navigate(`/gym-owner-diet-plans/${planId}`)}>
          Cancel
        </button>
        <button
          className="cdp-btn-save"
          onClick={handleSave}
          disabled={saving || generating || !canSave}
        >
          <i className="fa-solid fa-floppy-disk" />
          {saving ? 'Saving…' : 'Save Changes'}
        </button>
        <button
          className="cdp-btn-save"
          style={{ background: 'linear-gradient(135deg, #7c3aed, #4f46e5)' }}
          onClick={handleSaveAndGenerate}
          disabled={saving || generating || !canSave}
        >
          <i className={generating ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-wand-magic-sparkles'} />
          {generating ? 'Generating…' : 'Save & Generate'}
        </button>
      </div>
    </div>
  )
}
