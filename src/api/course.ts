import apiClient from './client'
import ENDPOINTS from './endpoints'

// ── Request bodies ──────────────────────────────────────────────
export type SendOtpBody       = { phone: string }
export type EnquiryBody       = { name: string; email: string; phone: string; otp: string; course_id?: number; qualification?: string; message?: string }
export type EnrollBody        = { name: string; email: string; phone: string; otp: string; course_id?: number; payment_plan?: 'full' | 'emi' }
export type EnrollAuthBody    = { course_id?: number; payment_plan?: 'full' | 'emi' }
export type CreateOrderBody   = { enrollment_id: number; coupon_code?: string }
export type VerifyPaymentBody = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }
export type FailedPaymentBody = { razorpay_order_id: string }
export type ValidateCouponBody = { code: string; amount: number }

// ── Course list/detail shapes ───────────────────────────────────
export type CourseItem = {
  id: number
  title: string
  slug: string
  description: string | null
  syllabus: string | null
  type: 'short' | 'long'
  duration: string | null
  language: string | null
  eligibility: string | null
  fee: number
  original_fee: number | null
  emi_enabled: 0 | 1
  intro_video_id: string | null
  is_active: 0 | 1
  sort_order: number
  created_at: string
  updated_at: string
}

// ── Response shapes ─────────────────────────────────────────────
type Ok<T> = { success: true; message: string; data: T }

export type EnquiryData = { id: number; name: string; email: string; created_at: string }

export type EnrollData = {
  id: number
  name: string
  email: string
  course_fee: number
  created_at: string
}

export type CourseOrderData = {
  order_id: string
  amount: number           // final amount in rupees (after discount)
  original_amount: number  // pre-discount fee
  discount_applied: number
  coupon_code: string | null
  payment_plan: 'full' | 'emi'
  installment_number: number | null
  total_installments: number | null
  currency: string
  key_id: string
  enrollment_id: number
  name: string
  email: string
  phone: string
}

export type CouponValidateData = {
  coupon_id: number
  code: string
  discount_type: 'percentage' | 'flat'
  discount_value: number
  original_amount: number
  discount_applied: number
  final_amount: number
}

export type VerifyData = {
  enrollment_id: number
  name: string
  amount_paid: number
  payment_id: string
  payment_plan?: 'full' | 'emi'
  emi_installments_paid?: number
  emi_total_installments?: number
}

export type MyEnrollment = {
  id: number
  course_id: number | null
  course_title: string | null
  course_type: 'short' | 'long' | null
  course_duration: string | null
  course_slug: string | null
  payment_plan: 'full' | 'emi'
  emi_installments_paid: number
  amount_paid: number | null
  course_fee: number
  payment_status: 'paid' | 'emi_partial'
  razorpay_payment_id: string | null
  created_at: string
}

// ── API ─────────────────────────────────────────────────────────
const courseApi = {
  listCourses: () =>
    apiClient.apiGet<Ok<CourseItem[]>>(ENDPOINTS.course.list),

  getCourse: (slug: string) =>
    apiClient.apiGet<Ok<CourseItem>>(`${ENDPOINTS.course.detail}/${slug}`),

  sendOtp: (body: SendOtpBody) =>
    apiClient.apiPost<Ok<null>>(ENDPOINTS.course.sendOtp, body),

  submitEnquiry: (body: EnquiryBody) =>
    apiClient.apiPost<Ok<EnquiryData>>(ENDPOINTS.course.enquiry, body),

  registerEnrollment: (body: EnrollBody) =>
    apiClient.apiPost<Ok<EnrollData>>(ENDPOINTS.course.enroll, body),

  registerEnrollmentAuth: (body: EnrollAuthBody) =>
    apiClient.apiPost<Ok<EnrollData>>(ENDPOINTS.course.enrollAuth, body),

  createOrder: (body: CreateOrderBody) =>
    apiClient.apiPost<Ok<CourseOrderData>>(ENDPOINTS.course.createOrder, body),

  validateCoupon: (body: ValidateCouponBody) =>
    apiClient.apiPost<Ok<CouponValidateData>>(ENDPOINTS.coupons.validate, { ...body, applicable_type: 'course' }),

  verifyPayment: (body: VerifyPaymentBody) =>
    apiClient.apiPost<Ok<VerifyData>>(ENDPOINTS.course.verifyPayment, body),

  failedPayment: (body: FailedPaymentBody) =>
    apiClient.apiPost<Ok<null>>(ENDPOINTS.course.failedPayment, body),

  getMyEnrollments: () =>
    apiClient.apiGet<Ok<MyEnrollment[]>>(ENDPOINTS.course.myEnrollments),
}

export default courseApi
