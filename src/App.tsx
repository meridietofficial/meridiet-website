import { lazy, Suspense, useEffect } from 'react'
import { Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import ScrollToTop from './components/ScrollToTop'
import DietitianLayout from './components/DietitianLayout'
import GymOwnerLayout from './components/GymOwnerLayout'
import { VideoCallProvider, useVideoCall } from './context/VideoCallContext'
import { ConsultationCountProvider } from './context/ConsultationCountContext'
import { trackPageView } from './utils/analytics'
const VideoCallModal = lazy(() => import('./components/VideoCallModal'))

const HomePage      = lazy(() => import('./pages/HomePage'))
const AboutUs       = lazy(() => import('./components/AboutUs'))
const FAQ           = lazy(() => import('./components/FAQ'))
const DietForm      = lazy(() => import('./components/DietForm'))
const UserProfile   = lazy(() => import('./components/UserProfile'))
const PrivacyPolicy = lazy(() => import('./components/PrivacyPolicy'))
const TermsConditions = lazy(() => import('./components/TermsConditions'))
const RefundPolicy  = lazy(() => import('./components/RefundPolicy'))
const DeleteAccount = lazy(() => import('./components/DeleteAccount'))
const ContactUs       = lazy(() => import('./components/ContactUs'))
const ForDietitians     = lazy(() => import('./pages/ForDietitians'))
const DietitianOnboarding = lazy(() => import('./pages/DietitianOnboarding'))
const DietitianVerificationSubmitted = lazy(() => import('./pages/DietitianVerificationSubmitted'))
const ConsultDietitian    = lazy(() => import('./pages/ConsultDietitian'))
const DietitianProfile    = lazy(() => import('./pages/DietitianProfile'))
const DietitianDashboard  = lazy(() => import('./pages/DietitianDashboard'))
const DietitianMyProfile  = lazy(() => import('./pages/DietitianMyProfile'))
const DietitianMyClients      = lazy(() => import('./pages/DietitianMyClients'))
const DietitianAppointments       = lazy(() => import('./pages/DietitianAppointments'))
const DietitianAppointmentDetail  = lazy(() => import('./pages/DietitianAppointmentDetail'))
const DietitianDietPlans           = lazy(() => import('./pages/DietitianDietPlans'))
const DietitianCreateDietPlan      = lazy(() => import('./pages/DietitianCreateDietPlan'))
const DietitianDraftDietPlan       = lazy(() => import('./pages/DietitianDraftDietPlan'))
const DietitianManualDietPlans     = lazy(() => import('./pages/DietitianManualDietPlans'))
const DietitianManualDietPlanForm  = lazy(() => import('./pages/DietitianManualDietPlanForm'))
const DietitianChat           = lazy(() => import('./pages/DietitianChat'))
const DietitianFollowUps      = lazy(() => import('./pages/DietitianFollowUps'))
const DietitianReports        = lazy(() => import('./pages/DietitianReports'))
const DietitianEarnings       = lazy(() => import('./pages/DietitianEarnings'))
const DietitianWallet         = lazy(() => import('./pages/DietitianWallet'))
const DietitianReviews        = lazy(() => import('./pages/DietitianReviews'))
const DietitianSettings       = lazy(() => import('./pages/DietitianSettings'))
const DietitianClinicPatients = lazy(() => import('./pages/DietitianClinicPatients'))
const GymOwnerDashboard        = lazy(() => import('./pages/GymOwnerDashboard'))
const GymOwnerDietPlans        = lazy(() => import('./pages/GymOwnerDietPlans'))
const GymOwnerCreateDietPlan   = lazy(() => import('./pages/GymOwnerCreateDietPlan'))
const GymOwnerPlanDetail       = lazy(() => import('./pages/GymOwnerPlanDetail'))
const GymOwnerPlanPreview      = lazy(() => import('./pages/GymOwnerPlanPreview'))
const GymOwnerEditDietPlan          = lazy(() => import('./pages/GymOwnerEditDietPlan'))
const GymOwnerEditGeneratedPlan     = lazy(() => import('./pages/GymOwnerEditGeneratedPlan'))
const GymOwnerProfile          = lazy(() => import('./pages/GymOwnerProfile'))
const GymOwnerCredits          = lazy(() => import('./pages/GymOwnerCredits'))
const ResetPassword           = lazy(() => import('./pages/ResetPassword'))
const Calculators             = lazy(() => import('./pages/Calculators'))
const WomenEmpowerment        = lazy(() => import('./pages/WomenEmpowerment'))
const SponsorCohort           = lazy(() => import('./pages/SponsorCohort'))
const NutritionistCourse      = lazy(() => import('./pages/NutritionistCourse'))
const Courses                 = lazy(() => import('./pages/Courses'))
const CourseDetail            = lazy(() => import('./pages/CourseDetail'))
const Blog                    = lazy(() => import('./pages/Blog'))
const BlogList                = lazy(() => import('./pages/BlogList'))
const BlogPost                = lazy(() => import('./pages/BlogPost'))
const Career                  = lazy(() => import('./pages/Career'))
const ConditionPage           = lazy(() => import('./pages/ConditionPage'))
const NotFoundPage            = lazy(() => import('./pages/NotFoundPage'))
const Franchise               = lazy(() => import('./pages/Franchise'))
const FranchiseApply          = lazy(() => import('./pages/FranchiseApply'))

function PageLoader() {
  return (
    <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div className="page-loader-spinner" />
    </div>
  )
}

const SEO = lazy(() => import('./components/SEO'))

function FormPage() {
  const navigate = useNavigate()
  const { state } = useLocation()
  const locState = state as { resumeFormId?: number; resumeData?: Record<string, unknown> } | null
  return (
    <>
      <Suspense fallback={null}>
        <SEO
          title="AI Diet Plan Generator – Personalized Indian Diet Chart"
          description="Generate your personalized AI diet plan in 24 hours. Tailored for your body, goals, medical conditions, and Indian food preferences. Plans from ₹199."
          canonical="/diet-plan"
        />
      </Suspense>
      <DietForm
        onClose={() => navigate('/')}
        resumeFormId={locState?.resumeFormId}
        resumeData={locState?.resumeData}
      />
    </>
  )
}

const NO_NAVBAR_PREFIXES = ['/dietitian-dashboard', '/dietitian-profile', '/dietitian-my-clients', '/dietitian-appointments', '/dietitian-clinic-patients', '/dietitian-diet-plans', '/dietitian-chat', '/dietitian-follow-ups', '/dietitian-reports', '/dietitian-earnings', '/dietitian-wallet', '/dietitian-reviews', '/dietitian-settings', '/reset-password', '/gym-owner-dashboard', '/gym-owner-diet-plans', '/gym-owner-profile', '/gym-owner-credits']
const NO_FOOTER_PREFIXES = ['/diet-plan', '/form', '/for-dietitians/basic-info', '/for-dietitians/qualification', '/for-dietitians/document-upload', '/for-dietitians/payment', '/dietitian/verification-submitted', '/dietitian-dashboard', '/dietitian-profile', '/dietitian-my-clients', '/dietitian-appointments', '/dietitian-clinic-patients', '/dietitian-diet-plans', '/dietitian-chat', '/dietitian-follow-ups', '/dietitian-reports', '/dietitian-earnings', '/dietitian-wallet', '/dietitian-reviews', '/dietitian-settings', '/reset-password', '/gym-owner-dashboard', '/gym-owner-diet-plans', '/gym-owner-profile', '/gym-owner-credits']

function ActiveVideoCall() {
  const { activeCall, clearCall } = useVideoCall()
  if (!activeCall) return null
  return <VideoCallModal appointmentId={activeCall.id} clientName={activeCall.clientName} onClose={clearCall} />
}

function AppInner() {
  const navigate  = useNavigate()
  const { pathname } = useLocation()
  const openForm  = () => navigate('/diet-plan')
  const showNavbar = !NO_NAVBAR_PREFIXES.some(p => pathname === p || pathname.startsWith(p + '/'))
  const showFooter = !NO_FOOTER_PREFIXES.some(p => pathname === p || pathname.startsWith(p + '/'))

  // Fire GA4 + Meta Pixel on every route change (SPA navigation fix)
  useEffect(() => {
    trackPageView(pathname)
  }, [pathname])

  return (
    <>
      <ScrollToTop />
      {showNavbar && <Navbar onOpenForm={openForm} />}
      {showNavbar && <div className="navbar-push" />}
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/"                     element={<HomePage onOpenForm={openForm} />} />
          <Route path="/about"                element={<main><AboutUs /></main>} />
          <Route path="/faq"                  element={<main><FAQ /></main>} />
          <Route path="/profile"              element={<UserProfile />} />
          <Route path="/diet-plan/*"            element={<FormPage />} />
          <Route path="/form"                 element={<Navigate to="/diet-plan" replace />} />
          <Route path="/privacy-policy"       element={<main><PrivacyPolicy /></main>} />
          <Route path="/terms-conditions"     element={<main><TermsConditions /></main>} />
          <Route path="/refund-policy"        element={<main><RefundPolicy /></main>} />
          <Route path="/delete-account"       element={<main><DeleteAccount /></main>} />
          <Route path="/contact"              element={<main><ContactUs /></main>} />
          <Route path="/press"                element={<Blog />} />
          <Route path="/blog"               element={<BlogList />} />
          <Route path="/blog/:slug"         element={<BlogPost />} />
          <Route path="/weight-loss"        element={<ConditionPage slug="weight-loss" />} />
          <Route path="/pcos"               element={<ConditionPage slug="pcos" />} />
          <Route path="/diabetes"           element={<ConditionPage slug="diabetes" />} />
          <Route path="/thyroid"            element={<ConditionPage slug="thyroid" />} />
          <Route path="/franchise"              element={<Franchise />} />
          <Route path="/franchise/apply"      element={<FranchiseApply />} />
          <Route path="/careers"              element={<Career />} />
          <Route path="/calculators"              element={<Calculators />} />
          <Route path="/women-empowerment"        element={<WomenEmpowerment />} />
          <Route path="/sponsor-cohort"           element={<SponsorCohort />} />
          <Route path="/courses"                element={<Courses />} />
          <Route path="/courses/:slug"          element={<CourseDetail />} />
          <Route path="/nutritionist-course"    element={<NutritionistCourse />} />
          <Route path="/consult-dietitian"         element={<ConsultDietitian />} />
          <Route path="/consult-dietitian/success" element={<ConsultDietitian />} />
          <Route path="/dietitian/:id/:slug"   element={<DietitianProfile />} />
          <Route path="/dietitian/:id"        element={<DietitianProfile />} />
          <Route path="/for-dietitians"                    element={<ForDietitians />} />
          <Route path="/for-dietitians/basic-info"         element={<DietitianOnboarding />} />
          <Route path="/for-dietitians/qualification"      element={<DietitianOnboarding />} />
          <Route path="/for-dietitians/document-upload"    element={<DietitianOnboarding />} />
          <Route path="/for-dietitians/payment"            element={<DietitianOnboarding />} />
          <Route path="/dietitian/verification-submitted"  element={<DietitianVerificationSubmitted />} />
          <Route path="/join-as-dietitian"                 element={<Navigate to="/for-dietitians/basic-info" replace />} />
          <Route path="/reset-password"                    element={<ResetPassword />} />
          <Route element={<ConsultationCountProvider><DietitianLayout /></ConsultationCountProvider>}>
            <Route path="/dietitian-dashboard"               element={<DietitianDashboard />} />
            <Route path="/dietitian-profile"                 element={<DietitianMyProfile />} />
            <Route path="/dietitian-consultation-requests"   element={<Navigate to="/dietitian-appointments" replace />} />
            <Route path="/dietitian-my-clients"              element={<DietitianMyClients />} />
            <Route path="/dietitian-appointments"            element={<DietitianAppointments />} />
            <Route path="/dietitian-appointments/:id"       element={<DietitianAppointmentDetail />} />
            <Route path="/dietitian-clinic-patients"        element={<DietitianClinicPatients />} />
            <Route path="/dietitian-diet-plans"                         element={<DietitianDietPlans />} />
            <Route path="/dietitian-diet-plans/new"                    element={<DietitianCreateDietPlan />} />
            <Route path="/dietitian-diet-plans/manual"                 element={<DietitianManualDietPlans />} />
            <Route path="/dietitian-diet-plans/manual/new"             element={<DietitianManualDietPlanForm />} />
            <Route path="/dietitian-diet-plans/manual/:planId/edit"    element={<DietitianManualDietPlanForm />} />
            <Route path="/dietitian-diet-plans/:planId/edit"           element={<DietitianDraftDietPlan />} />
            <Route path="/dietitian-diet-plans/:planId"                element={<DietitianDraftDietPlan />} />
            <Route path="/dietitian-chat"                   element={<DietitianChat />} />
            <Route path="/dietitian-follow-ups"             element={<DietitianFollowUps />} />
            <Route path="/dietitian-reports"               element={<DietitianReports />} />
            <Route path="/dietitian-earnings"              element={<DietitianEarnings />} />
            <Route path="/dietitian-wallet"               element={<DietitianWallet />} />
            <Route path="/dietitian-reviews"              element={<DietitianReviews />} />
            <Route path="/dietitian-settings"             element={<DietitianSettings />} />
          </Route>
          <Route element={<GymOwnerLayout />}>
            <Route path="/gym-owner-dashboard"                        element={<GymOwnerDashboard />} />
            <Route path="/gym-owner-diet-plans"                    element={<GymOwnerDietPlans />} />
            <Route path="/gym-owner-diet-plans/new"                element={<GymOwnerCreateDietPlan />} />
            <Route path="/gym-owner-diet-plans/:planId"            element={<GymOwnerPlanDetail />} />
            <Route path="/gym-owner-diet-plans/:planId/preview"    element={<GymOwnerPlanPreview />} />
            <Route path="/gym-owner-diet-plans/:planId/edit"         element={<GymOwnerEditDietPlan />} />
            <Route path="/gym-owner-diet-plans/:planId/edit-content" element={<GymOwnerEditGeneratedPlan />} />
            <Route path="/gym-owner-profile"                       element={<GymOwnerProfile />} />
            <Route path="/gym-owner-credits"                       element={<GymOwnerCredits />} />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
      {showFooter && <Footer />}
      <Suspense fallback={null}>
        <ActiveVideoCall />
      </Suspense>
    </>
  )
}

function App() {
  return (
    <VideoCallProvider>
      <AppInner />
    </VideoCallProvider>
  )
}

export default App
