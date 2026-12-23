const sections = [
  {
    title: '1. Introduction',
    content: `Welcome to MeriDiet Technologies Pvt. Ltd. ("MeriDiet", "we", "our", or "us").

We value your privacy and are committed to protecting your personal information. This Privacy Policy explains how we collect, use, store, share, and protect your information when you use our website, mobile applications, diet planning services, calculators, consultations, AI tools, and related services.

By using our platform, you agree to the terms outlined in this Privacy Policy.`,
  },
  {
    title: '2. Information We Collect',
    content: null,
    subsections: [
      {
        title: 'A. Personal Information',
        items: ['Full name', 'Email address', 'Mobile number', 'Gender', 'Age', 'Date of birth', 'Profile photo (optional)', 'Address and location (city)', 'Google account information (name, email, profile picture) if you sign in with Google'],
      },
      {
        title: 'B. Health & Wellness Information',
        items: ['Height', 'Weight', 'BMI', 'Dietary preferences', 'Allergies', 'Fitness goals', 'Medical conditions (if voluntarily provided)', 'Lifestyle habits', 'Activity level', 'Sleep patterns', 'Body measurements', 'Pregnancy or PCOS-related information (if voluntarily provided)'],
      },
      {
        title: 'C. Device Permissions & Sensor Data',
        items: [
          'Camera – accessed during video consultations with dietitians. Video is transmitted in real-time through Agora RTC and is not recorded or stored by MeriDiet.',
          'Microphone – accessed during video consultations. Audio is transmitted in real-time through Agora RTC and is not recorded or stored by MeriDiet.',
          'Photo Library / Gallery – accessed only when you choose to upload a profile picture. We do not access photos without your explicit action.',
          'Push Notifications – with your permission, we collect a unique device push token (Expo Push Token) which is stored securely on our servers solely to deliver appointment, diet plan, and payment notifications to your device. You can revoke notification permission at any time through your device settings.',
        ],
      },
      {
        title: 'D. Payment & Wallet Information',
        items: [
          'Payments are processed securely through Razorpay, a third-party payment gateway. We do not store your full debit/credit card or UPI information on our servers.',
          'We maintain records of wallet top-ups, appointment payments, and transaction history within your MeriDiet account.',
        ],
      },
      {
        title: 'E. App Activity & Usage Data',
        items: ['Appointment bookings and history', 'Consultation records', 'Diet plans viewed or received', 'Wallet transaction history', 'BMI and calorie calculator usage', 'Blogs and content accessed'],
      },
      {
        title: 'F. Technical Information',
        items: ['IP address', 'Browser type', 'Device information', 'Operating system', 'Cookies and usage analytics', 'Login activity'],
      },
    ],
  },
  {
    title: '3. How We Use Your Information',
    content: 'We use your information to:',
    items: ['Generate personalized diet plans', 'Provide AI-based recommendations', 'Enable video and in-person consultations with dietitians', 'Facilitate real-time video calls via Agora RTC infrastructure', 'Improve platform performance', 'Process payments via Razorpay', 'Manage in-app wallet balances and transactions', 'Provide customer support', 'Send reminders and notifications', 'Recommend supplements and nutrition products', 'Improve user experience and analytics', 'Prevent fraud and abuse'],
  },
  {
    title: '4. Dietitian & B2B Services',
    content: `MeriDiet also provides tools for registered dietitians and nutritionists to generate diet plans under their own branding.

In such cases:`,
    items: ['Dietitians may collect client information directly.', 'MeriDiet acts as a technology platform provider.', 'Dietitians are responsible for maintaining confidentiality and compliance regarding their client data.', 'We do not publicly disclose client information or references without explicit permission.'],
  },
  {
    title: '5. AI-Generated Recommendations',
    content: 'Our platform may use artificial intelligence and automated systems to:',
    items: ['Generate diet plans', 'Suggest nutritional guidance', 'Recommend supplements', 'Estimate nutritional deficiencies', 'Analyze wellness patterns'],
    footer: 'These recommendations are for informational and wellness purposes only and should not be considered medical diagnosis or treatment. Always consult a qualified healthcare professional before making medical or health decisions.',
  },
  {
    title: '6. Data Sharing & Third Parties',
    content: 'We do not sell your personal data. However, we may share limited information with:',
    items: [
      'Razorpay – payment processing for appointment bookings and wallet top-ups',
      'Agora RTC – real-time video and audio infrastructure for dietitian video consultations',
      'Google – when you use "Sign in with Google", your basic profile information (name, email, picture) is received from Google',
      'Cloud hosting providers – for secure data storage and application infrastructure',
      'Analytics services – for understanding platform usage and improving the product',
      'Communication providers (SMS, WhatsApp, Email) – for appointment reminders and notifications',
      'Registered dietitians you choose to consult – your health profile and appointment details are shared with the dietitian you book',
    ],
    footer: 'All third-party providers are contractually required to maintain appropriate security and privacy standards. We encourage you to review their respective privacy policies.',
  },
  {
    title: '7. Data Security',
    content: 'We implement reasonable technical and organizational measures to protect your information, including:',
    items: ['Secure servers', 'Encryption', 'Access control systems', 'Authentication mechanisms', 'Regular security monitoring'],
    footer: 'However, no online platform can guarantee 100% security.',
  },
  {
    title: '8. Push Notifications',
    content: 'We may send push notifications to your device for:',
    items: ['Appointment reminders and confirmations', 'Dietitian messages and updates', 'Diet plan delivery', 'Wallet and payment alerts', 'Platform announcements'],
    footer: 'You can disable push notifications at any time through your device settings (iOS: Settings → Notifications → MeriDiet; Android: Settings → Apps → MeriDiet → Notifications).',
  },
  {
    title: '9. Cookies & Tracking Technologies',
    content: 'We may use cookies and similar technologies to:',
    items: ['Improve website functionality', 'Remember user preferences', 'Analyze traffic and usage', 'Enhance user experience'],
    footer: 'Users may disable cookies through browser settings.',
  },
  {
    title: '10. User Rights & Account Deletion',
    content: 'You have the following rights regarding your personal data:',
    items: [
      'Access your personal data',
      'Update your information through the Profile section in the app or website',
      'Request deletion of your account and associated data',
      'Withdraw consent where applicable',
    ],
    footer: 'To delete your account: go to Profile → Settings → Delete Account within the app, or email us at support@meridiet.com with the subject "Account Deletion Request". Upon deletion, your personal data, health information, and appointment history will be permanently removed within 30 days, except where retention is required by law.',
  },
  {
    title: "11. Children's Privacy",
    content: 'Our services are not intended for children under 18 without parental or guardian supervision.',
  },
  {
    title: '12. Medical Disclaimer',
    content: 'MeriDiet is a wellness and nutrition technology platform. We do not provide:',
    items: ['Medical diagnosis', 'Emergency healthcare services', 'Prescription treatment'],
    footer: 'Information provided through calculators, AI systems, diet plans, or consultations is for informational purposes only. Always consult licensed healthcare professionals for medical advice.',
  },
  {
    title: '13. Supplement Recommendations Disclaimer',
    content: 'Supplement suggestions provided through our platform are:',
    items: ['General wellness recommendations', 'Based on user-provided information', 'Not medical prescriptions'],
    footer: 'Users should consult qualified healthcare professionals before consuming supplements.',
  },
  {
    title: '14. Data Retention',
    content: 'We may retain user information:',
    items: ['As long as required to provide services', 'For legal compliance', 'For fraud prevention', 'For business analytics'],
    footer: 'Users may request deletion of their account and associated data.',
  },
  {
    title: '15. Compliance with Indian Laws (DPDP Act 2023)',
    content: 'MeriDiet complies with India\'s Digital Personal Data Protection (DPDP) Act, 2023, and the Information Technology Act, 2000, along with applicable rules thereunder. As required by Indian law:',
    items: [
      'We collect only the personal data necessary for the stated purposes',
      'We obtain consent before processing sensitive personal data such as health information',
      'You have the right to withdraw consent, access your data, and request correction or erasure',
      'We will notify you of any data breach that may impact your rights',
    ],
  },
  {
    title: '16. Grievance Officer',
    content: 'As required under the Information Technology Act, 2000, and the DPDP Act, 2023, we have appointed a Grievance Officer to address any complaints or concerns regarding your personal data:',
    contact: true,
    grievance: true,
  },
  {
    title: '17. International Users',
    content: 'If users access our services from outside India, they understand that their data may be processed and stored in India or other jurisdictions where our service providers operate.',
  },
  {
    title: '18. Changes to This Privacy Policy',
    content: 'We may update this Privacy Policy from time to time. Updated versions will be posted on our platform with revised effective dates.',
  },
  {
    title: '19. Contact Us',
    content: null,
    contact: true,
  },
  {
    title: '20. Confidentiality Commitment',
    content: 'MeriDiet respects the privacy of both users and partner dietitians. We do not publicly disclose:',
    items: ['Customer identities', 'Consultation details', 'Business relationships', 'Client references'],
    footer: 'unless explicit permission is provided by the concerned party.',
  },
]

import SEO from './SEO'

const PrivacyPolicy = () => {
  return (
    <div className="privacy-page">
      <SEO
        title="Privacy Policy – How We Handle Your Data"
        description="Read MeriDiet's privacy policy to learn how we collect, use, and protect your personal and health data in compliance with Indian data protection laws."
        canonical="/privacy-policy"
      />
      <div className="privacy-hero">
        <div className="container">
          <h1 className="privacy-hero-title">Privacy Policy</h1>
          <p className="privacy-hero-sub">MeriDiet Technologies Pvt. Ltd. &nbsp;·&nbsp; Effective Date: December 21, 2026</p>
        </div>
      </div>

      <div className="container privacy-body">
        {sections.map((sec, i) => (
          <section key={i} className="privacy-section">
            <h2 className="privacy-section-title">{sec.title}</h2>

            {sec.contact && !('grievance' in sec) ? (
              <div className="privacy-contact-box">
                <p><strong>MeriDiet Technologies Pvt. Ltd.</strong></p>
                <p>Email: <a href="mailto:support@meridiet.com">support@meridiet.com</a></p>
                <p>Website: <a href="https://www.meridiet.com" target="_blank" rel="noreferrer">www.meridiet.com</a></p>
              </div>
            ) : sec.contact && 'grievance' in sec ? (
              <>
                {sec.content && <p className="privacy-para">{sec.content}</p>}
                <div className="privacy-contact-box">
                  <p><strong>Grievance Officer: MeriDiet Technologies Pvt. Ltd.</strong></p>
                  <p>Email: <a href="mailto:support@meridiet.com">support@meridiet.com</a></p>
                  <p>Website: <a href="https://www.meridiet.com" target="_blank" rel="noreferrer">www.meridiet.com</a></p>
                  <p>Response time: We will respond to your grievance within 30 days of receipt.</p>
                </div>
              </>
            ) : (
              <>
                {sec.content && <p className="privacy-para">{sec.content}</p>}

                {'subsections' in sec && sec.subsections && sec.subsections.map((sub, j) => (
                  <div key={j} className="privacy-subsection">
                    <h3 className="privacy-sub-title">{sub.title}</h3>
                    <ul className="privacy-list">
                      {sub.items.map((item, k) => <li key={k}>{item}</li>)}
                    </ul>
                  </div>
                ))}

                {'items' in sec && sec.items && (
                  <ul className="privacy-list">
                    {sec.items.map((item, j) => <li key={j}>{item}</li>)}
                  </ul>
                )}

                {'footer' in sec && sec.footer && <p className="privacy-para privacy-note">{sec.footer}</p>}
              </>
            )}
          </section>
        ))}
      </div>
    </div>
  )
}

export default PrivacyPolicy
