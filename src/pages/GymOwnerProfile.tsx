import { useEffect, useRef, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import gymOwnerApi from '../api/gymOwner'
import { ApiError } from '../api/client'
import { useToast } from '../context/ToastContext'
import { useAuth } from '../context/AuthContext'
import type { GymOwnerOutletContext } from '../components/GymOwnerLayout'
import SearchableSelect from '../components/SearchableSelect'
import { IN_STATES } from '../data/indiaCities'

export default function GymOwnerProfile() {
  const { user } = useAuth()
  const { showToast } = useToast()
  const { profile, profileLoading, refreshProfile } = useOutletContext<GymOwnerOutletContext>()

  const [gymName,      setGymName]      = useState('')
  const [city,         setCity]         = useState('')
  const [state,        setState]        = useState('')
  const [stateCode,    setStateCode]    = useState('')
  const [address,      setAddress]      = useState('')
  const [pincode,      setPincode]      = useState('')
  const [cities,       setCities]       = useState<string[]>([])
  const [citiesLoading, setCitiesLoading] = useState(false)
  const [editing,      setEditing]      = useState(false)
  const [saving,       setSaving]       = useState(false)
  const [logoUploading, setLogoUploading] = useState(false)
  const logoInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!profile) return
    setGymName(profile.gym_name ?? '')
    setCity(profile.city ?? '')
    setState(profile.state ?? '')
    setStateCode(IN_STATES.find(s => s.name === profile.state)?.isoCode ?? '')
    setAddress(profile.address ?? '')
    setPincode(profile.pincode ?? '')
  }, [profile])

  useEffect(() => {
    if (!state) { setCities([]); return }
    setCitiesLoading(true)
    fetch('https://countriesnow.space/api/v0.1/countries/state/cities', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ country: 'India', state }),
    })
      .then(r => r.json())
      .then(res => { if (!res.error) setCities(res.data ?? []) })
      .catch(() => {})
      .finally(() => setCitiesLoading(false))
  }, [state])

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!gymName.trim()) { showToast('Gym name is required.', 'error'); return }
    setSaving(true)
    try {
      await gymOwnerApi.updateProfile({
        gym_name: gymName.trim(),
        city:     city.trim() || undefined,
        state:    state.trim() || undefined,
        address:  address.trim() || undefined,
        pincode:  pincode.trim() || undefined,
      })
      showToast('Profile updated successfully!', 'success')
      setEditing(false)
      refreshProfile()
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Failed to update profile', 'error')
    } finally {
      setSaving(false)
    }
  }

  function handleCancel() {
    if (!profile) return
    setGymName(profile.gym_name ?? '')
    setCity(profile.city ?? '')
    setState(profile.state ?? '')
    setStateCode(IN_STATES.find(s => s.name === profile.state)?.isoCode ?? '')
    setAddress(profile.address ?? '')
    setPincode(profile.pincode ?? '')
    setEditing(false)
  }

  async function handleLogoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setLogoUploading(true)
    try {
      await gymOwnerApi.uploadLogo(file)
      showToast('Logo uploaded successfully!', 'success')
      refreshProfile()
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Failed to upload logo', 'error')
    } finally {
      setLogoUploading(false)
      if (logoInputRef.current) logoInputRef.current.value = ''
    }
  }

  if (profileLoading) {
    return (
      <div className="dd-page">
        <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}>
          <div className="page-loader-spinner" />
        </div>
      </div>
    )
  }

  const initials = user?.full_name
    ? user.full_name.split(' ').map((w: string) => w[0]).slice(0, 2).join('').toUpperCase()
    : 'G'

  return (
    <div className="dd-page">
      <div className="dd-page-header">
        <div>
          <h2 className="dd-page-title">My Profile</h2>
          <p className="dd-page-sub">Manage your gym information</p>
        </div>
      </div>

      <div className="gopd-grid">
        {/* Account info (read-only) */}
        <div className="dd-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 20 }}>
            <div style={{
              width: 60, height: 60, borderRadius: '50%',
              background: 'linear-gradient(135deg, #16a34a, #22c55e)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: '#fff', fontWeight: 700, fontSize: 20
            }}>
              {initials}
            </div>
            <div>
              <p style={{ fontWeight: 700, fontSize: 17, margin: 0 }}>{user?.full_name}</p>
              <p style={{ fontSize: 13, color: '#6b7280', margin: 0 }}>Gym Owner · Verified</p>
            </div>
          </div>

          <h3 className="dd-card-title">Account Details</h3>
          <div className="gopd-detail-list">
            {user?.email && (
              <div className="gopd-detail-row">
                <span className="gopd-detail-label"><i className="fa-regular fa-envelope" /> Email</span>
                <span className="gopd-detail-value">{user.email}</span>
              </div>
            )}
            {user?.phone_number && (
              <div className="gopd-detail-row">
                <span className="gopd-detail-label"><i className="fa-solid fa-phone" /> Phone</span>
                <span className="gopd-detail-value">{user.phone_code} {user.phone_number}</span>
              </div>
            )}
          </div>

          {/* Credits */}
          <div style={{
            marginTop: 20, background: 'rgba(22,163,74,0.06)', borderRadius: 10,
            padding: '14px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <i className="fa-solid fa-coins" style={{ color: '#16a34a', fontSize: 20 }} />
              <div>
                <p style={{ fontSize: 12, color: '#6b7280', margin: 0 }}>Plan Credits Balance</p>
                <p style={{ fontSize: 22, fontWeight: 800, color: '#16a34a', margin: 0 }}>
                  ₹{(profile?.plan_credits ?? 0).toLocaleString('en-IN')}
                </p>
              </div>
            </div>
            <div style={{ textAlign: 'right', fontSize: 12, color: '#6b7280' }}>
              <p style={{ margin: 0 }}>1-Week plan: ₹50</p>
              <p style={{ margin: 0 }}>1-Month plan: ₹100</p>
            </div>
          </div>

          <p style={{ fontSize: 12, color: '#9ca3af', marginTop: 10 }}>
            To recharge your plan credits, contact our support team.
          </p>
        </div>

        {/* Gym Logo */}
        <div className="dd-card">
          <h3 className="dd-card-title">Gym Logo</h3>
          <p style={{ fontSize: 13, color: '#6b7280', marginBottom: 16 }}>
            Upload your gym logo to appear on diet plan previews and printouts.
          </p>
          <div style={{ display: 'flex', alignItems: 'center', gap: 20, marginBottom: 16 }}>
            <div style={{
              width: 96, height: 96, borderRadius: 12, border: '2px dashed #d1d5db',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              overflow: 'hidden', background: '#f9fafb', flexShrink: 0,
            }}>
              {profile?.logo_url ? (
                <img
                  src={profile.logo_url}
                  alt="Gym logo"
                  style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                />
              ) : (
                <i className="fa-solid fa-image" style={{ fontSize: 28, color: '#d1d5db' }} />
              )}
            </div>
            <div>
              <p style={{ fontSize: 13, fontWeight: 600, margin: '0 0 4px' }}>
                {profile?.logo_url ? 'Logo uploaded' : 'No logo yet'}
              </p>
              <p style={{ fontSize: 12, color: '#9ca3af', margin: '0 0 12px' }}>
                JPEG, PNG, WebP or SVG · Max 2 MB
              </p>
              <input
                ref={logoInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/svg+xml"
                style={{ display: 'none' }}
                onChange={handleLogoChange}
              />
              <button
                className="dd-cta-btn"
                style={{ fontSize: 13, padding: '8px 16px' }}
                disabled={logoUploading}
                onClick={() => logoInputRef.current?.click()}
              >
                {logoUploading
                  ? <><i className="fa-solid fa-spinner fa-spin" /> Uploading…</>
                  : <><i className="fa-solid fa-upload" /> {profile?.logo_url ? 'Replace Logo' : 'Upload Logo'}</>
                }
              </button>
            </div>
          </div>
        </div>

        {/* Gym info (editable) */}
        <div className="dd-card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <h3 className="dd-card-title" style={{ margin: 0 }}>Gym Information</h3>
            {!editing && (
              <button
                onClick={() => setEditing(true)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 6,
                  padding: '6px 12px', borderRadius: 8, border: '1.5px solid #e5e7eb',
                  background: '#f9fafb', color: '#374151', fontSize: 13, fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                <i className="fa-solid fa-pen" style={{ fontSize: 11 }} /> Edit
              </button>
            )}
          </div>

          {!editing ? (
            <div className="gopd-detail-list">
              <div className="gopd-detail-row">
                <span className="gopd-detail-label"><i className="fa-solid fa-dumbbell" /> Gym Name</span>
                <span className="gopd-detail-value">{profile?.gym_name || '—'}</span>
              </div>
              <div className="gopd-detail-row">
                <span className="gopd-detail-label"><i className="fa-solid fa-city" /> City</span>
                <span className="gopd-detail-value">{profile?.city || '—'}</span>
              </div>
              <div className="gopd-detail-row">
                <span className="gopd-detail-label"><i className="fa-solid fa-map" /> State</span>
                <span className="gopd-detail-value">{profile?.state || '—'}</span>
              </div>
              <div className="gopd-detail-row">
                <span className="gopd-detail-label"><i className="fa-solid fa-location-dot" /> Address</span>
                <span className="gopd-detail-value">{profile?.address || '—'}</span>
              </div>
              <div className="gopd-detail-row">
                <span className="gopd-detail-label"><i className="fa-solid fa-hashtag" /> Pincode</span>
                <span className="gopd-detail-value">{profile?.pincode || '—'}</span>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="gop-field">
                <label className="gop-label">Gym Name <span className="gop-required">*</span></label>
                <input
                  className="gop-input"
                  type="text"
                  value={gymName}
                  onChange={e => setGymName(e.target.value)}
                  required
                />
              </div>
              <div className="gop-field">
                <label className="gop-label">Address</label>
                <input className="gop-input" type="text" value={address} onChange={e => setAddress(e.target.value)} />
              </div>
              <div className="gop-field">
                <label className="gop-label">State</label>
                <SearchableSelect
                  options={IN_STATES.map(s => ({ value: s.isoCode, label: s.name }))}
                  value={stateCode}
                  onChange={code => {
                    const name = IN_STATES.find(s => s.isoCode === code)?.name ?? ''
                    setStateCode(code)
                    setState(name)
                    setCity('')
                  }}
                  placeholder="Select state"
                  searchPlaceholder="Search state..."
                />
              </div>
              <div className="gop-field">
                <label className="gop-label">City</label>
                <SearchableSelect
                  options={cities.map(c => ({ value: c, label: c }))}
                  value={city}
                  onChange={setCity}
                  placeholder={citiesLoading ? 'Loading cities…' : !state ? 'Select a state first' : 'Select city'}
                  searchPlaceholder="Search city..."
                  disabled={!state || citiesLoading}
                />
              </div>
              <div className="gop-field">
                <label className="gop-label">Pincode</label>
                <input className="gop-input" type="text" value={pincode} onChange={e => setPincode(e.target.value)} />
              </div>

              <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
                <button type="button" className="gop-cancel-btn" onClick={handleCancel}>
                  Cancel
                </button>
                <button type="submit" className="dd-cta-btn" disabled={saving} style={{ flex: 1 }}>
                  {saving ? 'Saving…' : 'Save Changes'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
