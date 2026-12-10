import { useState, useEffect, useCallback } from 'react'

interface NominatimAddress {
  house_number?: string
  house_name?:   string
  road?:         string
  pedestrian?:   string
  neighbourhood?: string
  quarter?:      string
  residential?:  string
  suburb?:       string
  village?:      string
  postcode?:     string
}

function buildStreetAddress(addr: NominatimAddress): string {
  return [
    addr.house_number, addr.house_name,
    addr.road || addr.pedestrian,
    addr.neighbourhood || addr.quarter || addr.residential,
    addr.suburb, addr.village,
  ].filter(Boolean).join(', ')
}

async function reverseGeocode(lat: number, lng: number) {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&addressdetails=1`,
      { headers: { 'Accept-Language': 'en' } }
    )
    const data: { address?: NominatimAddress } = await res.json()
    const addr = data?.address ?? {}
    return { streetAddress: buildStreetAddress(addr), pincode: addr.postcode ?? '' }
  } catch {
    return { streetAddress: '', pincode: '' }
  }
}

function extractCoords(url: string): { lat: number; lng: number } | null {
  // /@lat,lng,zoom
  const m1 = url.match(/@(-?\d+\.?\d*),(-?\d+\.?\d*),\d/)
  if (m1) return { lat: parseFloat(m1[1]), lng: parseFloat(m1[2]) }
  // !3dLAT!4dLNG (embedded data)
  const m2 = url.match(/!3d(-?\d+\.?\d*)!4d(-?\d+\.?\d*)/)
  if (m2) return { lat: parseFloat(m2[1]), lng: parseFloat(m2[2]) }
  // ?q=lat,lng  or  ll=lat,lng
  const m3 = url.match(/[?&](?:q|ll)=(-?\d{1,3}\.\d{4,}),(-?\d{1,3}\.\d{4,})/)
  if (m3) return { lat: parseFloat(m3[1]), lng: parseFloat(m3[2]) }
  return null
}

const API_BASE = import.meta.env.VITE_API_URL ?? 'https://api.meridiet.com/api/v1'

async function resolveUrl(url: string): Promise<string> {
  if (!url.includes('maps.app.goo.gl') && !url.includes('goo.gl/maps')) return url
  const res = await fetch(`${API_BASE}/utils/expand-url?url=${encodeURIComponent(url)}`)
  const data = await res.json()
  if (data.success && data.data?.url) return data.data.url
  throw new Error('Could not expand short URL')
}

interface Props {
  lat: number | null
  lng: number | null
  editing: boolean
  onChange: (lat: number, lng: number, address: string, pincode: string) => void
}

export default function ClinicMap({ lat, lng, editing, onChange }: Props) {
  const [urlInput, setUrlInput] = useState('')
  const [loading, setLoading]   = useState(false)
  const [error, setError]       = useState('')

  useEffect(() => {
    if (editing) { setUrlInput(''); setError('') }
  }, [editing])

  const handleParse = useCallback(async (raw: string) => {
    const url = raw.trim()
    if (!url) return
    setLoading(true)
    setError('')
    try {
      const full   = await resolveUrl(url)
      const coords = extractCoords(full)
      if (!coords) {
        setError('Could not read coordinates from this link. Try opening in Google Maps and copying the full URL from the browser address bar.')
        return
      }
      const { streetAddress, pincode } = await reverseGeocode(coords.lat, coords.lng)
      onChange(coords.lat, coords.lng, streetAddress, pincode)
    } catch {
      setError('Failed to process the link. Please try again.')
    } finally {
      setLoading(false)
    }
  }, [onChange])

  const iframeSrc = lat != null && lng != null
    ? `https://maps.google.com/maps?q=${lat},${lng}&z=15&output=embed`
    : null

  if (!editing && !iframeSrc) return null

  return (
    <div className="cmap-wrap">
      {editing && (
        <>
          <div className="cmap-url-wrap">
            <i className="fa-brands fa-google cmap-url-icon" />
            <input
              className="cmap-url-input"
              type="url"
              value={urlInput}
              placeholder="Paste Google Maps link (full URL or maps.app.goo.gl/…)"
              onChange={e => setUrlInput(e.target.value)}
              onPaste={e => {
                const pasted = e.clipboardData.getData('text')
                setTimeout(() => handleParse(pasted), 0)
              }}
            />
            {loading
              ? <i className="fa-solid fa-spinner fa-spin cmap-url-spinner" />
              : urlInput && (
                  <button className="cmap-url-btn" onClick={() => handleParse(urlInput)}>Go</button>
                )
            }
          </div>
          {error && <p className="cmap-url-error">{error}</p>}
          <p className="cmap-hint">Paste any Google Maps link to auto-fill your clinic address and show the map.</p>
        </>
      )}
      {iframeSrc && (
        <iframe
          className="cmap-iframe"
          src={iframeSrc}
          frameBorder="0"
          allowFullScreen
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          title="Clinic location"
        />
      )}
    </div>
  )
}
