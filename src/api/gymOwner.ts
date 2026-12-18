import apiClient from './client'
import ENDPOINTS from './endpoints'
import type { DietPlanStatus } from './dietitianDietPlan'

export type GymOwnerProfile = {
  id: number
  user_id: number
  full_name: string
  email: string | null
  phone_code: string | null
  phone_number: string | null
  avatar_url: string | null
  is_active: number
  gym_name: string
  city: string | null
  state: string | null
  address: string | null
  pincode: string | null
  logo_url: string | null
  is_verified: number
  subscription_status: 'unpaid' | 'active' | 'expired'
  subscription_ends_at: string | null
  plan_credits: number
  created_at: string
  updated_at: string
}

export type GymOwnerRegistrationFeeOrderResponse = {
  order_id: string
  amount: number
  currency: string
  key_id: string
}

export type GymPlanSummary = {
  id: number
  form_id: number
  client_name: string
  status: DietPlanStatus
  pdf_url: string | null
  created_at: string
  updated_at: string
  form_age?: number
  form_gender?: string
  form_diet_type?: string
  form_plan_type?: number
  form_goals?: string[]
  form_activity_level?: string
  form_weight?: number
  form_height?: string
}

export type GymPlanDetail = GymPlanSummary & {
  weeks?: unknown
  general_tips?: string[] | null
  featured_recipes?: unknown[] | null
  notes?: string | null
  calorie_range?: string | null
  protein_target_g?: number | null
  carbs_target_g?: number | null
  fat_target_g?: number | null
  primary_goal?: string | null
  hydration_guide?: string | null
  plan_duration?: string | null
  diet_type?: string | null
  bmi?: number | null
  bmi_category?: string | null
  bmr?: number | null
  tdee?: number | null
  client_profile?: unknown | null
  form?: Record<string, unknown>
}

export type CreateGymPlanBody = {
  full_name: string
  email?: string
  whatsapp?: string
  city?: string
  state?: string
  plan_type?: number
  dob?: string
  age?: number
  gender?: string
  height?: string
  height_unit?: 'cm' | 'ft_in'
  weight?: number
  weight_unit?: 'kg' | 'lbs'
  goals?: string[]
  goals_other?: string
  activity_level?: string
  work_type?: string
  workout_type?: string
  diet_type?: string
  cuisine_preference?: string[]
  food_allergies?: string[]
  foods_dislike?: string
  favorite_foods?: string
  medical_conditions?: string[]
  other_condition?: string
  on_medication?: string
  medications?: string
  digestive_health?: string
  smoke_alcohol?: string
  health_notes?: string
  whey_protein?: string
  breakfast_time?: string
  lunch_time?: string
  evening_snack_time?: string
  dinner_time?: string
}

type ProfileRes      = { success: boolean; data: GymOwnerProfile }
type RegFeeOrderRes  = { success: boolean; data: GymOwnerRegistrationFeeOrderResponse }
type RegFeeVerifyRes = { success: boolean; data: { gym_owner_id: number; subscription_status: string } }
type CreateRes      = { success: boolean; message?: string; data: { plan_id: number; form_id: number; status: DietPlanStatus; cost: number; note?: string } }
type ListRes        = { success: boolean; data: { plans: GymPlanSummary[]; pagination: { total: number; page: number; limit: number; pages: number } } }
type DetailRes      = { success: boolean; data: { plan: GymPlanDetail } }
type GenerateRes    = { success: boolean; message?: string; data?: { deducted_amount?: number; credits_remaining?: number } }
type LogoUploadRes  = { success: boolean; data: { logo_url: string } }

const gymOwnerApi = {
  async getProfile(): Promise<GymOwnerProfile> {
    const res = await apiClient.apiGet<ProfileRes>(ENDPOINTS.gymOwner.profile)
    return res.data
  },

  async updateProfile(body: { gym_name?: string; city?: string; state?: string; address?: string; pincode?: string }): Promise<Partial<GymOwnerProfile>> {
    const res = await apiClient.apiPut<ProfileRes>(ENDPOINTS.gymOwner.profile, body)
    return res.data
  },

  async createDietPlan(body: CreateGymPlanBody): Promise<{ plan_id: number; form_id: number; status: DietPlanStatus; cost: number; note?: string }> {
    const res = await apiClient.apiPost<CreateRes>(ENDPOINTS.gymOwner.dietPlans, body)
    return res.data
  },

  async listDietPlans(params?: { status?: string; page?: number; limit?: number }): Promise<{ plans: GymPlanSummary[]; total: number }> {
    const q = new URLSearchParams()
    if (params?.status) q.set('status', params.status)
    if (params?.page)   q.set('page', String(params.page))
    if (params?.limit)  q.set('limit', String(params.limit))
    const qs = q.toString()
    const res = await apiClient.apiGet<ListRes>(`${ENDPOINTS.gymOwner.dietPlans}${qs ? '?' + qs : ''}`)
    return { plans: res.data?.plans ?? [], total: res.data?.pagination?.total ?? 0 }
  },

  async getDietPlan(id: number): Promise<GymPlanDetail> {
    const res = await apiClient.apiGet<DetailRes>(`${ENDPOINTS.gymOwner.dietPlans}/${id}`)
    return res.data.plan
  },

  async generateDietPlan(id: number): Promise<{ deducted_amount?: number; credits_remaining?: number }> {
    const res = await apiClient.apiPost<GenerateRes>(`${ENDPOINTS.gymOwner.dietPlans}/${id}/generate`, {})
    return res.data ?? {}
  },

  async updateDietPlan(id: number, body: CreateGymPlanBody): Promise<void> {
    await apiClient.apiPut(`${ENDPOINTS.gymOwner.dietPlans}/${id}`, body)
  },

  async updatePlanContent(id: number, body: Record<string, unknown>): Promise<void> {
    await apiClient.apiPut(`${ENDPOINTS.gymOwner.dietPlans}/${id}/content`, body)
  },

  async uploadLogo(file: File): Promise<{ logo_url: string }> {
    const form = new FormData()
    form.append('logo', file)
    const res = await apiClient.apiPostForm<LogoUploadRes>(ENDPOINTS.gymOwner.logo, form)
    return res.data
  },
}

export type CreditsTransaction = {
  id: number
  gym_owner_id: number
  type: 'credit' | 'debit'
  amount: number
  balance_after: number
  source: 'recharge' | 'admin_credit' | 'plan_generation' | 'signup_bonus'
  description: string
  reference_id: string | null
  created_at: string
}

export const gymOwnerCreditsRechargeApi = {
  async createOrder(amount: number): Promise<{ order_id: string; amount: number; currency: string; key_id: string }> {
    const res = await apiClient.apiPost<{ success: boolean; data: { order_id: string; amount: number; currency: string; key_id: string } }>(
      ENDPOINTS.gymOwnerCreditsRecharge.createOrder, { amount },
    )
    return res.data
  },

  async verify(razorpayData: {
    razorpay_order_id: string
    razorpay_payment_id: string
    razorpay_signature: string
  }): Promise<{ amount_added: number; plan_credits: number }> {
    const res = await apiClient.apiPost<{ success: boolean; data: { amount_added: number; plan_credits: number } }>(
      ENDPOINTS.gymOwnerCreditsRecharge.verify, razorpayData,
    )
    return res.data
  },

  async failed(orderId: string): Promise<void> {
    await apiClient.apiPost(ENDPOINTS.gymOwnerCreditsRecharge.failed, { razorpay_order_id: orderId })
  },

  async getTransactions(page = 1, limit = 20): Promise<{ transactions: CreditsTransaction[]; total: number; pages: number }> {
    const res = await apiClient.apiGet<{ success: boolean; data: { transactions: CreditsTransaction[]; pagination: { total: number; pages: number } } }>(
      `${ENDPOINTS.gymOwnerCreditsRecharge.transactions}?page=${page}&limit=${limit}`,
    )
    return {
      transactions: res.data.transactions,
      total: res.data.pagination.total,
      pages: res.data.pagination.pages,
    }
  },
}

export const gymOwnerRegistrationFeeApi = {
  async createOrder(): Promise<GymOwnerRegistrationFeeOrderResponse> {
    const res = await apiClient.apiPost<RegFeeOrderRes>(ENDPOINTS.gymOwnerRegistrationFee.createOrder, {})
    return res.data
  },

  async verify(razorpayData: {
    razorpay_order_id: string
    razorpay_payment_id: string
    razorpay_signature: string
  }): Promise<{ gym_owner_id: number; subscription_status: string }> {
    const res = await apiClient.apiPost<RegFeeVerifyRes>(ENDPOINTS.gymOwnerRegistrationFee.verify, razorpayData)
    return res.data
  },

  async failed(orderId: string): Promise<void> {
    await apiClient.apiPost(ENDPOINTS.gymOwnerRegistrationFee.failed, { razorpay_order_id: orderId })
  },
}

export default gymOwnerApi
