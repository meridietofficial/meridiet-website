import SEO from './SEO'

const DeleteAccount = () => {
  return (
    <div className="privacy-page">
      <SEO
        title="Delete Your Account – MeriDiet"
        description="Learn how to delete your MeriDiet account and all associated personal data, including health information and appointment history."
        canonical="/delete-account"
      />
      <div className="privacy-hero">
        <div className="container">
          <h1 className="privacy-hero-title">Delete Your Account</h1>
          <p className="privacy-hero-sub">MeriDiet Technologies Pvt. Ltd. &nbsp;·&nbsp; Data Deletion Request</p>
        </div>
      </div>

      <div className="container privacy-body">

        <section className="privacy-section">
          <h2 className="privacy-section-title">How to Delete Your Account</h2>
          <p className="privacy-para">
            You can delete your MeriDiet account and all associated personal data at any time using either of the methods below.
          </p>
        </section>

        <section className="privacy-section">
          <h2 className="privacy-section-title">Method 1: Delete from Inside the App</h2>
          <p className="privacy-para">Follow these steps in the MeriDiet mobile app:</p>
          <ol className="privacy-list">
            <li>Open the <strong>MeriDiet</strong> app and log in to your account.</li>
            <li>Tap the <strong>Profile</strong> tab at the bottom of the screen.</li>
            <li>Tap <strong>Delete Account</strong> from the menu.</li>
            <li>Confirm the deletion when prompted.</li>
          </ol>
          <p className="privacy-para privacy-note">
            Your account and data will be permanently deleted immediately upon confirmation.
          </p>
        </section>

        <section className="privacy-section">
          <h2 className="privacy-section-title">Method 2: Request via Email</h2>
          <p className="privacy-para">
            If you are unable to access the app, send an email to:{' '}
            <a href="mailto:support@meridiet.com"><strong>support@meridiet.com</strong></a>
          </p>
          <ul className="privacy-list">
            <li>Subject: <strong>Account Deletion Request</strong></li>
            <li>Include the email address or phone number registered with your account</li>
          </ul>
          <p className="privacy-para privacy-note">
            We will process your request and confirm deletion within <strong>7 business days</strong>.
          </p>
        </section>

        <section className="privacy-section">
          <h2 className="privacy-section-title">What Data Gets Deleted</h2>
          <p className="privacy-para">Upon account deletion, the following data is <strong>permanently removed</strong>:</p>
          <ul className="privacy-list">
            <li>Your name, email address, phone number, and profile photo</li>
            <li>All health information (height, weight, BMI, medical conditions, dietary preferences)</li>
            <li>Appointment history and consultation records</li>
            <li>Diet plans and form submissions</li>
            <li>Wallet balance and transaction history</li>
            <li>Push notification token and device information</li>
            <li>All in-app notifications and activity data</li>
          </ul>
        </section>

        <section className="privacy-section">
          <h2 className="privacy-section-title">Data Retention After Deletion</h2>
          <p className="privacy-para">
            All personal data is permanently deleted within <strong>30 days</strong> of the deletion request.
            Certain non-personal, anonymised data (such as aggregated usage statistics) may be retained for
            legal compliance and fraud prevention purposes as required under Indian law.
          </p>
          <p className="privacy-para privacy-note">
            Once deleted, your account cannot be recovered. If you wish to use MeriDiet again, you will need to create a new account.
          </p>
        </section>

        <section className="privacy-section">
          <h2 className="privacy-section-title">Contact Us</h2>
          <div className="privacy-contact-box">
            <p><strong>MeriDiet Technologies Pvt. Ltd.</strong></p>
            <p>Email: <a href="mailto:support@meridiet.com">support@meridiet.com</a></p>
            <p>Website: <a href="https://www.meridiet.com" target="_blank" rel="noreferrer">www.meridiet.com</a></p>
          </div>
        </section>

      </div>
    </div>
  )
}

export default DeleteAccount
