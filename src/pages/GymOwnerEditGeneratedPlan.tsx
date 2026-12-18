import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import gymOwnerApi, { type GymPlanDetail } from '../api/gymOwner'
import { useToast } from '../context/ToastContext'
import type { DietWeek, FeaturedRecipe, SmartSwap } from '../api/dietitianDietPlan'

/* ─── Meal-editor immutable helpers ─── */
type MealKey = 'breakfast' | 'lunch' | 'snack' | 'dinner'

function setFoodItem(weeks: DietWeek[], wi: number, di: number, meal: MealKey, fi: number, field: string, val: string): DietWeek[] {
  return weeks.map((w, a) => a !== wi ? w : ({
    ...w,
    days: (w.days ?? []).map((d, b) => b !== di ? d : ({
      ...d,
      [meal]: (d[meal] ?? []).map((f: any, c: number) => c !== fi ? f : ({
        ...f,
        [field]: (field === 'kcal' || field === 'protein_g') ? (val !== '' ? Number(val) : undefined) : val,
      })),
    })),
  }))
}
function addFoodItem(weeks: DietWeek[], wi: number, di: number, meal: MealKey): DietWeek[] {
  return weeks.map((w, a) => a !== wi ? w : ({
    ...w,
    days: (w.days ?? []).map((d, b) => b !== di ? d : ({
      ...d,
      [meal]: [...(d[meal] ?? []), { food: '' }],
    })),
  }))
}
function removeFoodItem(weeks: DietWeek[], wi: number, di: number, meal: MealKey, fi: number): DietWeek[] {
  return weeks.map((w, a) => a !== wi ? w : ({
    ...w,
    days: (w.days ?? []).map((d, b) => b !== di ? d : ({
      ...d,
      [meal]: (d[meal] ?? []).filter((_: any, c: number) => c !== fi),
    })),
  }))
}
function setWeekProp(weeks: DietWeek[], wi: number, field: string, val: any): DietWeek[] {
  return weeks.map((w, a) => a !== wi ? w : { ...w, [field]: val })
}
function recomputeDayTotals(weeks: DietWeek[]): DietWeek[] {
  return weeks.map(w => ({
    ...w,
    days: (w.days ?? []).map(day => {
      let kcal = 0, protein = 0
      for (const m of ['breakfast', 'lunch', 'snack', 'dinner'] as MealKey[]) {
        for (const item of ((day as any)[m] ?? [])) {
          kcal    += Number(item.kcal      ?? 0)
          protein += Number(item.protein_g ?? 0)
        }
      }
      for (const em of ((day as any).extra_meals ?? [])) {
        for (const item of (em.items ?? [])) {
          kcal    += Number(item.kcal      ?? 0)
          protein += Number(item.protein_g ?? 0)
        }
      }
      return { ...day, total_kcal: Math.round(kcal), total_protein_g: Math.round(protein * 10) / 10 }
    }),
  }))
}
function addExtraMeal(weeks: DietWeek[], wi: number, di: number): DietWeek[] {
  return weeks.map((w, a) => a !== wi ? w : ({
    ...w,
    days: (w.days ?? []).map((d, b) => b !== di ? d : ({
      ...d,
      extra_meals: [...((d as any).extra_meals ?? []), { name: 'Extra Meal', items: [] }],
    })),
  }))
}
function removeExtraMeal(weeks: DietWeek[], wi: number, di: number, ei: number): DietWeek[] {
  return weeks.map((w, a) => a !== wi ? w : ({
    ...w,
    days: (w.days ?? []).map((d, b) => b !== di ? d : ({
      ...d,
      extra_meals: ((d as any).extra_meals ?? []).filter((_: any, i: number) => i !== ei),
    })),
  }))
}
function renameExtraMeal(weeks: DietWeek[], wi: number, di: number, ei: number, name: string): DietWeek[] {
  return weeks.map((w, a) => a !== wi ? w : ({
    ...w,
    days: (w.days ?? []).map((d, b) => b !== di ? d : ({
      ...d,
      extra_meals: ((d as any).extra_meals ?? []).map((em: any, i: number) => i !== ei ? em : { ...em, name }),
    })),
  }))
}
function addExtraMealItem(weeks: DietWeek[], wi: number, di: number, ei: number): DietWeek[] {
  return weeks.map((w, a) => a !== wi ? w : ({
    ...w,
    days: (w.days ?? []).map((d, b) => b !== di ? d : ({
      ...d,
      extra_meals: ((d as any).extra_meals ?? []).map((em: any, i: number) =>
        i !== ei ? em : { ...em, items: [...(em.items ?? []), { food: '' }] }
      ),
    })),
  }))
}
function setExtraMealItem(weeks: DietWeek[], wi: number, di: number, ei: number, fi: number, field: string, val: string): DietWeek[] {
  return weeks.map((w, a) => a !== wi ? w : ({
    ...w,
    days: (w.days ?? []).map((d, b) => b !== di ? d : ({
      ...d,
      extra_meals: ((d as any).extra_meals ?? []).map((em: any, i: number) =>
        i !== ei ? em : {
          ...em,
          items: (em.items ?? []).map((f: any, c: number) => c !== fi ? f : ({
            ...f,
            [field]: (field === 'kcal' || field === 'protein_g') ? (val !== '' ? Number(val) : undefined) : val,
          })),
        }
      ),
    })),
  }))
}
function removeExtraMealItem(weeks: DietWeek[], wi: number, di: number, ei: number, fi: number): DietWeek[] {
  return weeks.map((w, a) => a !== wi ? w : ({
    ...w,
    days: (w.days ?? []).map((d, b) => b !== di ? d : ({
      ...d,
      extra_meals: ((d as any).extra_meals ?? []).map((em: any, i: number) =>
        i !== ei ? em : { ...em, items: (em.items ?? []).filter((_: any, c: number) => c !== fi) }
      ),
    })),
  }))
}
function setMealTiming(weeks: DietWeek[], wi: number, di: number, meal: MealKey, time: string): DietWeek[] {
  return weeks.map((w, a) => a !== wi ? w : ({
    ...w,
    days: (w.days ?? []).map((d, b) => b !== di ? d : ({
      ...d,
      meal_timing: { ...((d as any).meal_timing ?? {}), [meal]: time },
    })),
  }))
}
function setExtraMealTime(weeks: DietWeek[], wi: number, di: number, ei: number, time: string): DietWeek[] {
  return weeks.map((w, a) => a !== wi ? w : ({
    ...w,
    days: (w.days ?? []).map((d, b) => b !== di ? d : ({
      ...d,
      extra_meals: ((d as any).extra_meals ?? []).map((em: any, i: number) =>
        i !== ei ? em : { ...em, time }
      ),
    })),
  }))
}

function parseTimeToMinutes(time: string): number {
  if (!time) return Infinity
  const m = time.match(/(\d+):(\d+)\s*(AM|PM)/i)
  if (!m) return Infinity
  let h = parseInt(m[1]), mins = parseInt(m[2])
  const pm = m[3].toUpperCase() === 'PM'
  if (pm && h !== 12) h += 12
  if (!pm && h === 12) h = 0
  return h * 60 + mins
}

const MEAL_COLORS: Record<MealKey, string> = {
  breakfast: '#f59e0b', lunch: '#10b981', snack: '#8b5cf6', dinner: '#3b82f6',
}
const MEAL_ICONS: Record<MealKey, string> = {
  breakfast: '🌅', lunch: '☀️', snack: '🍎', dinner: '🌙',
}
const FIXED_MEAL_DEFAULT_MINS: Record<MealKey, number> = {
  breakfast: 8*60, lunch: 13*60, snack: 17*60, dinner: 20*60,
}
const SUMMARY_FIELDS: { key: string; label: string; placeholder?: string; type?: string }[] = [
  { key: 'calorie_range',    label: 'Calorie Range',      placeholder: '1800–2000 kcal/day' },
  { key: 'primary_goal',     label: 'Primary Goal',       placeholder: 'Weight Loss' },
  { key: 'plan_duration',    label: 'Plan Duration',      placeholder: '4 weeks' },
  { key: 'diet_type',        label: 'Diet Type',          placeholder: 'Vegetarian' },
  { key: 'protein_target_g', label: 'Protein Target (g)', type: 'number' },
  { key: 'carbs_target_g',   label: 'Carbs Target (g)',   type: 'number' },
  { key: 'fat_target_g',     label: 'Fat Target (g)',     type: 'number' },
  { key: 'hydration_guide',  label: 'Hydration Guide',    placeholder: 'Drink 2.5–3 L daily' },
  { key: 'notes',            label: 'Notes',              placeholder: 'Additional notes…' },
]

export default function GymOwnerEditGeneratedPlan() {
  const { planId } = useParams<{ planId: string }>()
  const navigate   = useNavigate()
  const { showToast } = useToast()

  const [plan, setPlan]       = useState<GymPlanDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadErr, setLoadErr] = useState<string | null>(null)
  const [saving, setSaving]   = useState(false)
  const [actionErr, setActionErr] = useState<string | null>(null)

  const [editedFields, setEditedFields] = useState<Record<string, any>>({})
  const [editTips, setEditTips]         = useState<string[]>([])
  const [editWeeks, setEditWeeks]       = useState<DietWeek[]>([])
  const [editRecipes, setEditRecipes]   = useState<FeaturedRecipe[]>([])

  const [openWeekIdx, setOpenWeekIdx]     = useState<number | null>(0)
  const [openDays, setOpenDays]           = useState<Record<string, boolean>>({})
  const [openRecipeIdx, setOpenRecipeIdx] = useState<number | null>(null)
  const [editingTipIdx, setEditingTipIdx] = useState<number | null>(null)
  const [editingTipVal, setEditingTipVal] = useState('')
  const [newTip, setNewTip]               = useState('')

  useEffect(() => {
    gymOwnerApi.getDietPlan(Number(planId))
      .then(data => {
        setPlan(data)
        setEditedFields({})
        setEditTips(Array.isArray(data.general_tips) ? [...data.general_tips] : [])
        setEditWeeks(Array.isArray(data.weeks) ? JSON.parse(JSON.stringify(data.weeks)) : [])
        setEditRecipes(Array.isArray(data.featured_recipes) ? JSON.parse(JSON.stringify(data.featured_recipes)) : [])
      })
      .catch(e => setLoadErr(e instanceof Error ? e.message : 'Failed to load plan'))
      .finally(() => setLoading(false))
  }, [planId])

  if (loading) return (
    <div className="cdp-root cdp-state-center" style={{ display: 'flex' }}>
      <div className="page-loader-spinner" />
    </div>
  )
  if (loadErr || !plan) return (
    <div className="cdp-root cdp-state-center" style={{ display: 'flex' }}>
      <i className="fa-solid fa-triangle-exclamation" style={{ color: '#ef4444', fontSize: 28 }} />
      <p>{loadErr ?? 'Plan not found'}</p>
      <button className="dd-cta-btn" onClick={() => navigate('/gym-owner-diet-plans')}>← Back</button>
    </div>
  )

  const fd = (plan.form ?? {}) as Record<string, any>

  function getFieldVal(key: string): any {
    return key in editedFields ? editedFields[key] : ((plan as any)[key] ?? '')
  }
  function isFieldDirty(key: string): boolean {
    if (!(key in editedFields)) return false
    return String(editedFields[key] ?? '') !== String((plan as any)[key] ?? '')
  }
  const isDirty = Object.keys(editedFields).some(k => isFieldDirty(k)) ||
    JSON.stringify(editTips) !== JSON.stringify(plan.general_tips ?? []) ||
    JSON.stringify(editWeeks) !== JSON.stringify(plan.weeks ?? []) ||
    JSON.stringify(editRecipes) !== JSON.stringify(plan.featured_recipes ?? [])

  async function handleSave() {
    setSaving(true)
    setActionErr(null)
    try {
      const body: Record<string, unknown> = { ...editedFields }
      body.general_tips     = editTips
      body.weeks            = editWeeks
      body.featured_recipes = editRecipes
      await gymOwnerApi.updatePlanContent(Number(planId), body)
      showToast('Plan saved!', 'success')
      navigate(`/gym-owner-diet-plans/${planId}`)
    } catch (e: any) {
      const msg = e?.message ?? 'Failed to save'
      setActionErr(msg)
      showToast(msg, 'error')
    } finally {
      setSaving(false)
    }
  }

  /* Meal helpers */
  function updMealItem(wi: number, di: number, meal: MealKey, fi: number, field: string, val: string) {
    setEditWeeks(w => recomputeDayTotals(setFoodItem(w, wi, di, meal, fi, field, val)))
  }
  function addMealItm(wi: number, di: number, meal: MealKey) {
    setEditWeeks(w => recomputeDayTotals(addFoodItem(w, wi, di, meal)))
  }
  function remMealItm(wi: number, di: number, meal: MealKey, fi: number) {
    setEditWeeks(w => recomputeDayTotals(removeFoodItem(w, wi, di, meal, fi)))
  }
  function addExMeal(wi: number, di: number) { setEditWeeks(w => recomputeDayTotals(addExtraMeal(w, wi, di))) }
  function remExMeal(wi: number, di: number, ei: number) { setEditWeeks(w => recomputeDayTotals(removeExtraMeal(w, wi, di, ei))) }
  function renExMeal(wi: number, di: number, ei: number, name: string) { setEditWeeks(w => renameExtraMeal(w, wi, di, ei, name)) }
  function addExMealItm(wi: number, di: number, ei: number) { setEditWeeks(w => recomputeDayTotals(addExtraMealItem(w, wi, di, ei))) }
  function updExMealItm(wi: number, di: number, ei: number, fi: number, field: string, val: string) {
    setEditWeeks(w => recomputeDayTotals(setExtraMealItem(w, wi, di, ei, fi, field, val)))
  }
  function remExMealItm(wi: number, di: number, ei: number, fi: number) {
    setEditWeeks(w => recomputeDayTotals(removeExtraMealItem(w, wi, di, ei, fi)))
  }
  function updMealTiming(wi: number, di: number, meal: MealKey, time: string) {
    setEditWeeks(w => setMealTiming(w, wi, di, meal, time))
  }
  function updExMealTime(wi: number, di: number, ei: number, time: string) {
    setEditWeeks(w => setExtraMealTime(w, wi, di, ei, time))
  }
  function updWeekProp(wi: number, field: string, val: any) {
    setEditWeeks(w => setWeekProp(w, wi, field, val))
  }
  function addSwap(wi: number) {
    setEditWeeks(w => w.map((wk, i) => i !== wi ? wk : {
      ...wk, smart_swaps: [...(wk.smart_swaps ?? []), { instead_of: '', choose: '' }],
    }))
  }
  function updSwap(wi: number, si: number, field: keyof SmartSwap, val: string) {
    setEditWeeks(w => w.map((wk, i) => i !== wi ? wk : {
      ...wk,
      smart_swaps: (wk.smart_swaps ?? []).map((s, j) => j !== si ? s : { ...s, [field]: val }),
    }))
  }
  function remSwap(wi: number, si: number) {
    setEditWeeks(w => w.map((wk, i) => i !== wi ? wk : {
      ...wk, smart_swaps: (wk.smart_swaps ?? []).filter((_, j) => j !== si),
    }))
  }

  /* Recipe helpers */
  function updRecipe(ri: number, partial: Partial<FeaturedRecipe>) {
    setEditRecipes(r => r.map((rec, i) => i === ri ? { ...rec, ...partial } : rec))
  }
  function addRecIngredient(ri: number) {
    setEditRecipes(r => r.map((rec, i) => i === ri ? { ...rec, ingredients: [...(rec.ingredients ?? []), ''] } : rec))
  }
  function updRecIngredient(ri: number, ii: number, val: string) {
    setEditRecipes(r => r.map((rec, i) => i !== ri ? rec : {
      ...rec, ingredients: (rec.ingredients ?? []).map((x, j) => j === ii ? val : x),
    }))
  }
  function remRecIngredient(ri: number, ii: number) {
    setEditRecipes(r => r.map((rec, i) => i !== ri ? rec : {
      ...rec, ingredients: (rec.ingredients ?? []).filter((_, j) => j !== ii),
    }))
  }
  function addRecStep(ri: number) {
    setEditRecipes(r => r.map((rec, i) => i === ri ? { ...rec, steps: [...(rec.steps ?? []), ''] } : rec))
  }
  function updRecStep(ri: number, si: number, val: string) {
    setEditRecipes(r => r.map((rec, i) => i !== ri ? rec : {
      ...rec, steps: (rec.steps ?? []).map((x, j) => j === si ? val : x),
    }))
  }
  function remRecStep(ri: number, si: number) {
    setEditRecipes(r => r.map((rec, i) => i !== ri ? rec : {
      ...rec, steps: (rec.steps ?? []).filter((_, j) => j !== si),
    }))
  }
  function addRecipe() {
    setEditRecipes(r => [...r, { name: 'New Recipe', ingredients: [], steps: [] }])
    setOpenRecipeIdx(editRecipes.length)
  }
  function remRecipe(ri: number) {
    setEditRecipes(r => r.filter((_, i) => i !== ri))
    if (openRecipeIdx === ri) setOpenRecipeIdx(null)
  }

  function dayTotal(day: any) {
    if (day.total_kcal != null || day.total_protein_g != null) {
      return { kcal: day.total_kcal ?? 0, protein: day.total_protein_g ?? 0 }
    }
    let kcal = 0, protein = 0
    for (const m of ['breakfast', 'lunch', 'snack', 'dinner'] as MealKey[]) {
      for (const item of (day[m] ?? [])) {
        kcal    += Number(item.kcal      ?? 0)
        protein += Number(item.protein_g ?? 0)
      }
    }
    return { kcal, protein }
  }

  return (
    <div className="epm-root">

      {/* Sticky toolbar */}
      <div className="epm-toolbar">
        <button className="epm-back-btn" onClick={() => navigate(`/gym-owner-diet-plans/${planId}`)}>
          <i className="fa-solid fa-arrow-left" /> Back
        </button>
        <div className="epm-toolbar-title">
          <span className="epm-toolbar-name">{plan.client_name}</span>
          <span className="epm-toolbar-sub">Edit Diet Plan #{plan.id}</span>
        </div>
        <div className="epm-toolbar-actions">
          {isDirty && (
            <button className="epm-save-btn" onClick={handleSave} disabled={saving}>
              <i className="fa-solid fa-floppy-disk" /> {saving ? 'Saving…' : 'Save Changes'}
            </button>
          )}
        </div>
      </div>

      <div className="epm-body">
        {actionErr && (
          <div className="epm-error"><i className="fa-solid fa-circle-exclamation" /> {actionErr}</div>
        )}

        {/* Info cards */}
        <div className="epm-info-grid">
          <div className="epm-card">
            <div className="epm-card-header"><i className="fa-solid fa-user" /> Client Info</div>
            {([
              { label: 'Name',   value: plan.client_name },
              { label: 'Gender', value: fd.gender },
              { label: 'Age',    value: fd.age },
              { label: 'Height', value: fd.height ? `${fd.height} ${fd.height_unit ?? ''}`.trim() : undefined },
              { label: 'Weight', value: fd.weight ? `${fd.weight} ${fd.weight_unit ?? 'kg'}` : undefined },
            ] as { label: string; value: any }[]).filter(r => r.value != null).map(r => (
              <div key={r.label} className="epm-info-row">
                <span>{r.label}</span><b>{String(r.value)}</b>
              </div>
            ))}
          </div>
          <div className="epm-card">
            <div className="epm-card-header"><i className="fa-solid fa-heart-pulse" /> Vitals &amp; Targets</div>
            <div className="epm-vitals-grid">
              {([
                { label: 'BMI',     value: plan.bmi  != null ? Number(plan.bmi).toFixed(1)  : undefined, sub: plan.bmi_category ?? '' },
                { label: 'BMR',     value: plan.bmr  ? `${plan.bmr} kcal`  : undefined, sub: 'Basal Metabolic Rate' },
                { label: 'TDEE',    value: plan.tdee ? `${plan.tdee} kcal` : undefined, sub: 'Daily Energy Exp.' },
                { label: 'Protein', value: plan.protein_target_g ? `${plan.protein_target_g}g` : undefined, sub: 'Daily target' },
                { label: 'Carbs',   value: plan.carbs_target_g   ? `${plan.carbs_target_g}g`   : undefined, sub: 'Daily target' },
                { label: 'Fat',     value: plan.fat_target_g     ? `${plan.fat_target_g}g`     : undefined, sub: 'Daily target' },
              ] as { label: string; value: any; sub: string }[]).filter(v => v.value != null).map(v => (
                <div key={v.label} className="epm-vital-chip">
                  <span className="epm-vital-val">{v.value}</span>
                  <span className="epm-vital-label">{v.label}</span>
                  {v.sub && <span className="epm-vital-sub">{v.sub}</span>}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Plan Summary (Editable) */}
        <div className="epm-section">
          <div className="epm-section-header">
            <i className="fa-solid fa-bullseye" /> Plan Summary
            <span className="epm-section-badge epm-badge-editable">Editable</span>
          </div>
          <div className="epm-summary-grid">
            {SUMMARY_FIELDS.map(({ key, label, placeholder, type }) => {
              const dirty = isFieldDirty(key)
              return (
                <div key={key} className={`epm-field-block${dirty ? ' epm-field-dirty' : ''}`}>
                  <label className="epm-field-label">
                    {label}{dirty && <span className="epm-dirty-dot" />}
                  </label>
                  <input
                    className="epm-field-input"
                    type={type ?? 'text'}
                    placeholder={placeholder ?? ''}
                    value={getFieldVal(key)}
                    onChange={e => setEditedFields(prev => ({
                      ...prev,
                      [key]: type === 'number' ? Number(e.target.value) : e.target.value,
                    }))}
                  />
                </div>
              )
            })}
          </div>
        </div>

        {/* General Tips */}
        <div className="epm-section">
          <div className="epm-section-header">
            <i className="fa-solid fa-lightbulb" /> General Tips
            <span className="epm-section-badge epm-badge-editable">Editable</span>
          </div>
          <div className="epm-tips-list">
            {editTips.map((tip, ti) => (
              <div key={ti} className="epm-tip-row">
                {editingTipIdx === ti ? (
                  <>
                    <textarea className="epm-tip-textarea" rows={2} value={editingTipVal}
                      onChange={e => setEditingTipVal(e.target.value)} />
                    <div className="epm-tip-actions">
                      <button className="epm-btn-sm epm-btn-green" onClick={() => {
                        setEditTips(t => t.map((x, i) => i === ti ? editingTipVal : x))
                        setEditingTipIdx(null)
                      }}>Save</button>
                      <button className="epm-btn-sm epm-btn-gray" onClick={() => setEditingTipIdx(null)}>Cancel</button>
                    </div>
                  </>
                ) : (
                  <>
                    <span className="epm-tip-num">{ti + 1}.</span>
                    <span className="epm-tip-text">{tip}</span>
                    <div className="epm-tip-actions">
                      <button className="epm-btn-sm epm-btn-outline" title="Edit"
                        onClick={() => { setEditingTipIdx(ti); setEditingTipVal(tip) }}>
                        <i className="fa-solid fa-pen" />
                      </button>
                      <button className="epm-btn-sm epm-btn-red" title="Delete"
                        onClick={() => setEditTips(t => t.filter((_, i) => i !== ti))}>
                        <i className="fa-solid fa-trash" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}
            {editTips.length === 0 && <p className="epm-empty-hint">No tips yet — add one below.</p>}
          </div>
          <div className="epm-add-tip-row">
            <input className="epm-tip-input" placeholder="Add a new tip…" value={newTip}
              onChange={e => setNewTip(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter' && newTip.trim()) {
                  setEditTips(t => [...t, newTip.trim()]); setNewTip('')
                }
              }} />
            <button className="epm-btn-sm epm-btn-green" disabled={!newTip.trim()}
              onClick={() => { if (newTip.trim()) { setEditTips(t => [...t, newTip.trim()]); setNewTip('') } }}>
              <i className="fa-solid fa-plus" /> Add
            </button>
          </div>
        </div>

        {/* Featured Recipes */}
        <div className="epm-section">
          <div className="epm-section-header">
            <i className="fa-solid fa-bowl-food" /> Featured Recipes
            <span className="epm-section-badge epm-badge-editable">Editable</span>
          </div>
          {editRecipes.map((recipe, ri) => (
            <div key={ri} className="epm-accordion">
              <button className="epm-accordion-head"
                onClick={() => setOpenRecipeIdx(openRecipeIdx === ri ? null : ri)}>
                <span className="epm-acc-label">{recipe.name || `Recipe ${ri + 1}`}</span>
                <span className="epm-acc-meta">
                  {recipe.cook_time && <span>{recipe.cook_time}</span>}
                  {recipe.calories  && <span>{recipe.calories} kcal</span>}
                </span>
                <i className={`fa-solid fa-chevron-${openRecipeIdx === ri ? 'up' : 'down'} epm-acc-chevron`} />
              </button>
              {openRecipeIdx === ri && (
                <div className="epm-accordion-body">
                  <div className="epm-recipe-meta-grid">
                    {([
                      { key: 'name',      label: 'Name',            wide: true   },
                      { key: 'cook_time', label: 'Cook Time'                      },
                      { key: 'servings',  label: 'Servings',        type: 'number'},
                      { key: 'calories',  label: 'Calories (kcal)', type: 'number'},
                    ] as { key: string; label: string; wide?: boolean; type?: string }[]).map(({ key, label, wide, type }) => (
                      <div key={key} className={`epm-field-block${wide ? ' epm-field-wide' : ''}`}>
                        <label className="epm-field-label">{label}</label>
                        <input className="epm-field-input" type={type ?? 'text'}
                          value={(recipe as any)[key] ?? ''}
                          onChange={e => updRecipe(ri, { [key]: type === 'number' ? Number(e.target.value) : e.target.value })} />
                      </div>
                    ))}
                  </div>
                  <div className="epm-recipe-macros">
                    {(['protein_g','carbs_g','fat_g','fiber_g'] as const).map(k => (
                      <div key={k} className="epm-field-block">
                        <label className="epm-field-label">{k.replace('_g','').replace('_',' ')} (g)</label>
                        <input className="epm-field-input" type="number"
                          value={recipe.macros?.[k] ?? ''}
                          onChange={e => updRecipe(ri, {
                            macros: { ...recipe.macros, [k]: e.target.value ? Number(e.target.value) : undefined }
                          })} />
                      </div>
                    ))}
                  </div>
                  <div className="epm-recipe-list-section">
                    <div className="epm-list-label">Ingredients</div>
                    {(recipe.ingredients ?? []).map((ing, ii) => (
                      <div key={ii} className="epm-list-item-row">
                        <span className="epm-list-bullet">•</span>
                        <input className="epm-field-input" placeholder="e.g. 1 cup oats" value={ing}
                          onChange={e => updRecIngredient(ri, ii, e.target.value)} />
                        <button className="epm-btn-icon-red" onClick={() => remRecIngredient(ri, ii)}>
                          <i className="fa-solid fa-xmark" />
                        </button>
                      </div>
                    ))}
                    <button className="epm-add-item-btn" onClick={() => addRecIngredient(ri)}>
                      <i className="fa-solid fa-plus" /> Add ingredient
                    </button>
                  </div>
                  <div className="epm-recipe-list-section">
                    <div className="epm-list-label">Steps</div>
                    {(recipe.steps ?? []).map((step, si) => (
                      <div key={si} className="epm-list-item-row">
                        <span className="epm-list-bullet epm-list-num">{si + 1}.</span>
                        <input className="epm-field-input" placeholder="Describe this step…" value={step}
                          onChange={e => updRecStep(ri, si, e.target.value)} />
                        <button className="epm-btn-icon-red" onClick={() => remRecStep(ri, si)}>
                          <i className="fa-solid fa-xmark" />
                        </button>
                      </div>
                    ))}
                    <button className="epm-add-item-btn" onClick={() => addRecStep(ri)}>
                      <i className="fa-solid fa-plus" /> Add step
                    </button>
                  </div>
                  <button className="epm-delete-recipe-btn" onClick={() => remRecipe(ri)}>
                    <i className="fa-solid fa-trash" /> Delete Recipe
                  </button>
                </div>
              )}
            </div>
          ))}
          {editRecipes.length === 0 && <p className="epm-empty-hint">No recipes yet — click Add Recipe to create one.</p>}
          <button className="epm-add-recipe-btn" onClick={addRecipe}>
            <i className="fa-solid fa-plus" /> Add Recipe
          </button>
        </div>

        {/* Weekly Meal Plan */}
        {editWeeks.length > 0 && (
          <div className="epm-section">
            <div className="epm-section-header">
              <i className="fa-solid fa-calendar-week" /> Weekly Meal Plan
              <span className="epm-section-badge epm-badge-editable">Editable</span>
            </div>
            {editWeeks.map((week, wi) => (
              <div key={wi} className="epm-accordion epm-week-accordion">
                <button className="epm-accordion-head epm-week-head"
                  onClick={() => setOpenWeekIdx(openWeekIdx === wi ? null : wi)}>
                  <span className="epm-acc-label">
                    Week {week.week}{week.title ? ` — ${week.title}` : ''}
                  </span>
                  <span className="epm-acc-meta">
                    {(week.focus ?? []).slice(0, 2).map((f, i) => (
                      <span key={i} className="epm-focus-chip">{f}</span>
                    ))}
                  </span>
                  <i className={`fa-solid fa-chevron-${openWeekIdx === wi ? 'up' : 'down'} epm-acc-chevron`} />
                </button>
                {openWeekIdx === wi && (
                  <div className="epm-accordion-body">
                    <div className="epm-week-meta-grid">
                      <div className="epm-field-block">
                        <label className="epm-field-label">Title</label>
                        <input className="epm-field-input" value={week.title ?? ''}
                          onChange={e => updWeekProp(wi, 'title', e.target.value)} />
                      </div>
                      <div className="epm-field-block">
                        <label className="epm-field-label">What to Expect</label>
                        <input className="epm-field-input" value={(week as any).what_to_expect ?? ''}
                          onChange={e => updWeekProp(wi, 'what_to_expect', e.target.value)} />
                      </div>
                      <div className="epm-field-block epm-field-full">
                        <label className="epm-field-label">Description</label>
                        <textarea className="epm-field-input epm-field-textarea" rows={2}
                          value={(week as any).description ?? ''}
                          onChange={e => updWeekProp(wi, 'description', e.target.value)} />
                      </div>
                      <div className="epm-field-block epm-field-full">
                        <label className="epm-field-label">
                          Focus Points <span style={{ fontSize: 10, color: '#9ca3af' }}>(one per line)</span>
                        </label>
                        <textarea className="epm-field-input epm-field-textarea" rows={2}
                          value={(week.focus ?? []).join('\n')}
                          onChange={e => updWeekProp(wi, 'focus', e.target.value.split('\n').filter(Boolean))} />
                      </div>
                      <div className="epm-field-block epm-field-full">
                        <label className="epm-field-label">
                          Weekly Notes <span style={{ fontSize: 10, color: '#9ca3af' }}>(one per line)</span>
                        </label>
                        <textarea className="epm-field-input epm-field-textarea" rows={3}
                          value={((week as any).weekly_notes ?? []).join('\n')}
                          onChange={e => updWeekProp(wi, 'weekly_notes', e.target.value.split('\n'))} />
                      </div>
                    </div>

                    {/* Smart Swaps */}
                    <div className="epm-smart-swaps">
                      <div className="epm-sub-header">
                        <i className="fa-solid fa-arrows-rotate" /> Smart Swaps
                        <button className="epm-btn-sm epm-btn-outline" style={{ marginLeft: 'auto' }}
                          onClick={() => addSwap(wi)}>
                          <i className="fa-solid fa-plus" /> Add
                        </button>
                      </div>
                      {(week.smart_swaps ?? []).length === 0 && (
                        <p className="epm-empty-hint">No smart swaps yet.</p>
                      )}
                      {(week.smart_swaps ?? []).map((swap, si) => (
                        <div key={si} className="epm-swap-row">
                          <input className="epm-field-input epm-swap-inp" placeholder="Instead of…"
                            value={swap.instead_of}
                            onChange={e => updSwap(wi, si, 'instead_of', e.target.value)} />
                          <span className="epm-swap-arrow">→</span>
                          <input className="epm-field-input epm-swap-inp" placeholder="Choose this"
                            value={swap.choose}
                            onChange={e => updSwap(wi, si, 'choose', e.target.value)} />
                          <button className="epm-btn-icon-red" onClick={() => remSwap(wi, si)}>
                            <i className="fa-solid fa-xmark" />
                          </button>
                        </div>
                      ))}
                    </div>

                    {/* Days */}
                    {(week.days ?? []).map((day, di) => {
                      const dayKey = `${wi}-${di}`
                      const isOpen = dayKey in openDays ? openDays[dayKey] : di === 0
                      const tot    = dayTotal(day)
                      return (
                        <div key={di} className="epm-day-accordion">
                          <button className="epm-day-head"
                            onClick={() => setOpenDays(prev => ({ ...prev, [dayKey]: !isOpen }))}>
                            <span className="epm-day-label">Day {(day as any).day}</span>
                            {tot.kcal > 0 && (
                              <span className="epm-day-total">
                                {tot.kcal} kcal · {tot.protein.toFixed(0)}g protein
                              </span>
                            )}
                            <i className={`fa-solid fa-chevron-${isOpen ? 'up' : 'down'} epm-acc-chevron`} />
                          </button>
                          {isOpen && (
                            <div className="epm-day-body">
                              {[
                                ...(['breakfast','lunch','snack','dinner'] as MealKey[]).map(key => {
                                  const t = parseTimeToMinutes((day as any).meal_timing?.[key] ?? '')
                                  return { type: 'fixed' as const, key, sortMin: isFinite(t) ? t : FIXED_MEAL_DEFAULT_MINS[key] }
                                }),
                                ...((day as any).extra_meals ?? []).map((em: any, originalIdx: number) => ({
                                  type: 'extra' as const, em, originalIdx,
                                  sortMin: parseTimeToMinutes(em.time ?? ''),
                                })),
                              ].sort((a, b) => a.sortMin - b.sortMin).map(slot => {
                                if (slot.type === 'fixed') {
                                  const mealKey = slot.key as MealKey
                                  const items  = (day as any)[mealKey] ?? []
                                  const mKcal  = items.reduce((s: number, f: any) => s + (f.kcal ?? 0), 0)
                                  const col    = MEAL_COLORS[mealKey]
                                  return (
                                    <div key={mealKey} className="epm-meal-section" style={{ borderLeftColor: col }}>
                                      <div className="epm-meal-head">
                                        <span style={{ color: col, fontWeight: 700 }}>
                                          {MEAL_ICONS[mealKey]} {mealKey.charAt(0).toUpperCase() + mealKey.slice(1)}
                                        </span>
                                        <input
                                          className="epm-field-input"
                                          style={{ maxWidth: 100, padding: '2px 6px', fontSize: 12, color: '#6b7280' }}
                                          placeholder="e.g. 8:00 AM"
                                          value={(day as any).meal_timing?.[mealKey] ?? ''}
                                          onChange={e => updMealTiming(wi, di, mealKey, e.target.value)}
                                        />
                                        {mKcal > 0 && (
                                          <span className="epm-meal-kcal" style={{ background: col + '22', color: col }}>
                                            {mKcal} kcal
                                          </span>
                                        )}
                                      </div>
                                      {items.length > 0 && (
                                        <div className="epm-food-header-row">
                                          <span className="epm-fc-food">Food</span>
                                          <span className="epm-fc-qty">Qty</span>
                                          <span className="epm-fc-kcal">kcal</span>
                                          <span className="epm-fc-prot">protein (g)</span>
                                          <span />
                                        </div>
                                      )}
                                      {items.map((item: any, fi: number) => (
                                        <div key={fi} className="epm-food-row">
                                          <input className="epm-food-inp epm-fc-food" placeholder="Food name"
                                            value={item.food ?? ''}
                                            onChange={e => updMealItem(wi, di, mealKey, fi, 'food', e.target.value)} />
                                          <input className="epm-food-inp epm-fc-qty" placeholder="e.g. 1 cup"
                                            value={item.quantity ?? ''}
                                            onChange={e => updMealItem(wi, di, mealKey, fi, 'quantity', e.target.value)} />
                                          <input className="epm-food-inp epm-fc-kcal" type="number" placeholder="0"
                                            value={item.kcal ?? ''}
                                            onChange={e => updMealItem(wi, di, mealKey, fi, 'kcal', e.target.value)} />
                                          <input className="epm-food-inp epm-fc-prot" type="number" placeholder="0"
                                            value={item.protein_g ?? ''}
                                            onChange={e => updMealItem(wi, di, mealKey, fi, 'protein_g', e.target.value)} />
                                          <button className="epm-btn-icon-red"
                                            onClick={() => remMealItm(wi, di, mealKey, fi)}>
                                            <i className="fa-solid fa-xmark" />
                                          </button>
                                        </div>
                                      ))}
                                      <button className="epm-add-food-btn"
                                        onClick={() => addMealItm(wi, di, mealKey)}>
                                        <i className="fa-solid fa-plus" /> Add item
                                      </button>
                                    </div>
                                  )
                                } else {
                                  const { em, originalIdx: ei } = slot
                                  const emKcal = (em.items ?? []).reduce((s: number, f: any) => s + (f.kcal ?? 0), 0)
                                  return (
                                    <div key={`extra-${ei}`} className="epm-meal-section" style={{ borderLeftColor: '#ec4899' }}>
                                      <div className="epm-meal-head">
                                        <input
                                          className="epm-field-input"
                                          style={{ fontWeight: 700, color: '#ec4899', maxWidth: 200, padding: '2px 6px' }}
                                          value={em.name}
                                          onChange={e => renExMeal(wi, di, ei, e.target.value)}
                                          placeholder="Meal name…"
                                        />
                                        <input
                                          className="epm-field-input"
                                          style={{ maxWidth: 100, padding: '2px 6px', fontSize: 12, color: '#6b7280' }}
                                          placeholder="e.g. 5:00 PM"
                                          value={em.time ?? ''}
                                          onChange={e => updExMealTime(wi, di, ei, e.target.value)}
                                        />
                                        {emKcal > 0 && (
                                          <span className="epm-meal-kcal" style={{ background: '#fdf2f8', color: '#ec4899' }}>
                                            {emKcal} kcal
                                          </span>
                                        )}
                                        <button className="epm-btn-icon-red" style={{ marginLeft: 'auto' }}
                                          onClick={() => remExMeal(wi, di, ei)}>
                                          <i className="fa-solid fa-trash" />
                                        </button>
                                      </div>
                                      {(em.items ?? []).length > 0 && (
                                        <div className="epm-food-header-row">
                                          <span className="epm-fc-food">Food</span>
                                          <span className="epm-fc-qty">Qty</span>
                                          <span className="epm-fc-kcal">kcal</span>
                                          <span className="epm-fc-prot">protein (g)</span>
                                          <span />
                                        </div>
                                      )}
                                      {(em.items ?? []).map((item: any, fi: number) => (
                                        <div key={fi} className="epm-food-row">
                                          <input className="epm-food-inp epm-fc-food" placeholder="Food name"
                                            value={item.food ?? ''}
                                            onChange={e => updExMealItm(wi, di, ei, fi, 'food', e.target.value)} />
                                          <input className="epm-food-inp epm-fc-qty" placeholder="e.g. 1 cup"
                                            value={item.quantity ?? ''}
                                            onChange={e => updExMealItm(wi, di, ei, fi, 'quantity', e.target.value)} />
                                          <input className="epm-food-inp epm-fc-kcal" type="number" placeholder="0"
                                            value={item.kcal ?? ''}
                                            onChange={e => updExMealItm(wi, di, ei, fi, 'kcal', e.target.value)} />
                                          <input className="epm-food-inp epm-fc-prot" type="number" placeholder="0"
                                            value={item.protein_g ?? ''}
                                            onChange={e => updExMealItm(wi, di, ei, fi, 'protein_g', e.target.value)} />
                                          <button className="epm-btn-icon-red"
                                            onClick={() => remExMealItm(wi, di, ei, fi)}>
                                            <i className="fa-solid fa-xmark" />
                                          </button>
                                        </div>
                                      ))}
                                      <button className="epm-add-food-btn"
                                        onClick={() => addExMealItm(wi, di, ei)}>
                                        <i className="fa-solid fa-plus" /> Add item
                                      </button>
                                    </div>
                                  )
                                }
                              })}

                              <button
                                className="epm-add-food-btn"
                                style={{ marginTop: 8, borderColor: '#ec4899', color: '#ec4899' }}
                                onClick={() => addExMeal(wi, di)}
                              >
                                <i className="fa-solid fa-plus" /> Add Meal
                              </button>

                              {tot.kcal > 0 && (
                                <div className="epm-day-totals-bar">
                                  <span>Day Total:</span>
                                  <b>{tot.kcal} kcal</b>
                                  <b>{tot.protein.toFixed(0)}g protein</b>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Original Form Data (read-only) */}
        <div className="epm-section epm-section-readonly">
          <div className="epm-section-header">
            <i className="fa-solid fa-clipboard" /> Original Form Data
            <span className="epm-section-badge epm-badge-readonly">Read-only</span>
          </div>
          <div className="epm-form-data-grid">
            {([
              { label: 'Age',              value: fd.age },
              { label: 'Gender',           value: fd.gender },
              { label: 'Height',           value: fd.height ? `${fd.height} ${fd.height_unit ?? ''}`.trim() : undefined },
              { label: 'Weight',           value: fd.weight ? `${fd.weight} ${fd.weight_unit ?? 'kg'}` : undefined },
              { label: 'Activity Level',   value: fd.activity_level },
              { label: 'Work Type',        value: fd.work_type },
              { label: 'Workout Type',     value: fd.workout_type },
              { label: 'Diet Type',        value: fd.diet_type },
              { label: 'Digestive Health', value: fd.digestive_health },
              { label: 'Smoke / Alcohol',  value: fd.smoke_alcohol },
              { label: 'On Medication',    value: fd.on_medication },
              { label: 'Medications',      value: fd.medications },
            ] as { label: string; value: any }[]).filter(r => r.value != null && r.value !== '').map(({ label, value }) => (
              <div key={label} className="epm-form-chip">
                <span className="epm-chip-label">{label}</span>
                <span className="epm-chip-val">{String(value)}</span>
              </div>
            ))}
          </div>
          {(fd.medical_conditions ?? []).length > 0 && (
            <div className="epm-tags-row">
              <span className="epm-tags-label">Medical Conditions:</span>
              {(fd.medical_conditions as string[]).map((c: string, i: number) => (
                <span key={i} className="epm-tag epm-tag-red">{c}</span>
              ))}
            </div>
          )}
          {(fd.goals ?? []).length > 0 && (
            <div className="epm-tags-row">
              <span className="epm-tags-label">Goals:</span>
              {(fd.goals as string[]).map((g: string, i: number) => (
                <span key={i} className="epm-tag epm-tag-green">{g.replace(/_/g, ' ')}</span>
              ))}
            </div>
          )}
          {(fd.food_allergies ?? []).length > 0 && (
            <div className="epm-tags-row">
              <span className="epm-tags-label">Food Allergies:</span>
              {(fd.food_allergies as string[]).map((a: string, i: number) => (
                <span key={i} className="epm-tag epm-tag-orange">{a}</span>
              ))}
            </div>
          )}
          {fd.health_notes && (
            <div className="epm-health-notes">
              <span className="epm-tags-label">Health Notes:</span>
              <p>{fd.health_notes}</p>
            </div>
          )}
        </div>

      </div>
    </div>
  )
}
