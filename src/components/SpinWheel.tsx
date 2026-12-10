import { useState, useRef, useEffect, useCallback } from 'react'

const SEGMENTS = [
  { label: '₹50 OFF',   bg: '#1a7a35', light: '#27a34d' },
  { label: '10% OFF',   bg: '#0f5c28', light: '#1E8E3E' },
  { label: '₹100 OFF',  bg: '#92400e', light: '#d97706' },
  { label: 'Try Again', bg: '#374151', light: '#6b7280' },
  { label: 'Recipe',    bg: '#166C31', light: '#22c55e' },
  { label: '₹50 OFF',   bg: '#1a7a35', light: '#27a34d' },
  { label: '10% OFF',   bg: '#c44d00', light: '#f4842c' },
  { label: 'Try Again', bg: '#4b5563', light: '#9ca3af' },
]

const N          = SEGMENTS.length
const SEG_ANGLE  = (2 * Math.PI) / N
const easeOut    = (t: number) => 1 - Math.pow(1 - t, 4)

function lighten(hex: string, amt: number) {
  const n = parseInt(hex.replace('#', ''), 16)
  const r = Math.min(255, (n >> 16) + Math.round(255 * amt))
  const g = Math.min(255, ((n >> 8) & 0xff) + Math.round(255 * amt))
  const b = Math.min(255, (n & 0xff) + Math.round(255 * amt))
  return `rgb(${r},${g},${b})`
}

const SpinWheel = ({ onOpenForm }: { onOpenForm: () => void }) => {
  const canvasRef               = useRef<HTMLCanvasElement>(null)
  const rotRef                  = useRef(-Math.PI / 2 - SEG_ANGLE / 2) // pointer at top initially on seg-0
  const animRef                 = useRef<number>()

  const [spinning,   setSpinning]   = useState(false)
  const [spun,       setSpun]       = useState(false)
  const [result,     setResult]     = useState<string | null>(null)
  const [email,      setEmail]      = useState('')
  const [submitted,  setSubmitted]  = useState(false)

  /* ── Draw ── */
  const draw = useCallback((rotation: number) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')!
    const size = canvas.width
    const cx   = size / 2
    const cy   = size / 2
    const R    = size / 2 - 14   // wheel radius

    ctx.clearRect(0, 0, size, size)

    /* outer drop-shadow */
    ctx.save()
    ctx.shadowColor = 'rgba(0,0,0,0.55)'
    ctx.shadowBlur  = 24
    ctx.shadowOffsetY = 6
    ctx.beginPath()
    ctx.arc(cx, cy, R + 10, 0, 2 * Math.PI)
    ctx.fillStyle = '#000'
    ctx.fill()
    ctx.restore()

    /* gold rim */
    const rimGrad = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R)
    rimGrad.addColorStop(0,   '#fff8dc')
    rimGrad.addColorStop(0.3, '#d4af37')
    rimGrad.addColorStop(0.6, '#f5e06d')
    rimGrad.addColorStop(1,   '#a07820')
    ctx.beginPath()
    ctx.arc(cx, cy, R + 10, 0, 2 * Math.PI)
    ctx.fillStyle = rimGrad
    ctx.fill()

    /* rim studs */
    const studCount = 24
    for (let s = 0; s < studCount; s++) {
      const a    = (s / studCount) * 2 * Math.PI + rotation * 0.1
      const sx   = cx + (R + 5) * Math.cos(a)
      const sy   = cy + (R + 5) * Math.sin(a)
      ctx.beginPath()
      ctx.arc(sx, sy, 3, 0, 2 * Math.PI)
      ctx.fillStyle = s % 2 === 0 ? '#fff8dc' : '#7a5c00'
      ctx.fill()
    }

    /* inner dark ring */
    ctx.beginPath()
    ctx.arc(cx, cy, R + 1, 0, 2 * Math.PI)
    ctx.fillStyle = '#1a1a1a'
    ctx.fill()

    /* segments */
    for (let i = 0; i < N; i++) {
      const startA = rotation + i * SEG_ANGLE
      const endA   = startA + SEG_ANGLE
      const seg    = SEGMENTS[i]

      /* radial gradient fill */
      const grad = ctx.createRadialGradient(cx, cy, R * 0.08, cx, cy, R)
      grad.addColorStop(0,    lighten(seg.bg, 0.5))
      grad.addColorStop(0.4,  seg.light)
      grad.addColorStop(1,    seg.bg)

      ctx.beginPath()
      ctx.moveTo(cx, cy)
      ctx.arc(cx, cy, R, startA, endA)
      ctx.closePath()
      ctx.fillStyle = grad
      ctx.fill()

      /* divider line */
      ctx.beginPath()
      ctx.moveTo(cx, cy)
      ctx.lineTo(cx + R * Math.cos(startA), cy + R * Math.sin(startA))
      ctx.strokeStyle = 'rgba(255,255,255,0.45)'
      ctx.lineWidth   = 1.5
      ctx.stroke()

      /* label */
      const mid  = startA + SEG_ANGLE / 2
      const tDist = R * 0.64
      const tx   = cx + tDist * Math.cos(mid)
      const ty   = cy + tDist * Math.sin(mid)

      ctx.save()
      ctx.translate(tx, ty)
      ctx.rotate(mid + Math.PI / 2)
      ctx.shadowColor  = 'rgba(0,0,0,0.6)'
      ctx.shadowBlur   = 4
      ctx.fillStyle    = '#fff'
      ctx.font         = `bold 22px Poppins, sans-serif`
      ctx.textAlign    = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(seg.label, 0, 0)
      ctx.restore()
    }

    /* glossy half-circle overlay */
    const glossGrad = ctx.createRadialGradient(cx - R * 0.15, cy - R * 0.3, 0, cx, cy, R)
    glossGrad.addColorStop(0,    'rgba(255,255,255,0.22)')
    glossGrad.addColorStop(0.45, 'rgba(255,255,255,0.06)')
    glossGrad.addColorStop(1,    'rgba(0,0,0,0.12)')
    ctx.beginPath()
    ctx.arc(cx, cy, R, 0, 2 * Math.PI)
    ctx.fillStyle = glossGrad
    ctx.fill()

    /* center hub outer */
    const hubR      = R * 0.13
    const hubGrad   = ctx.createRadialGradient(cx - hubR * 0.35, cy - hubR * 0.35, 0, cx, cy, hubR)
    hubGrad.addColorStop(0,   '#fff8dc')
    hubGrad.addColorStop(0.3, '#f5e06d')
    hubGrad.addColorStop(0.7, '#d4af37')
    hubGrad.addColorStop(1,   '#7a5c00')
    ctx.beginPath()
    ctx.arc(cx, cy, hubR, 0, 2 * Math.PI)
    ctx.fillStyle = hubGrad
    ctx.fill()
    ctx.strokeStyle = '#fff'
    ctx.lineWidth   = 2
    ctx.stroke()

    /* hub shine */
    ctx.beginPath()
    ctx.arc(cx - hubR * 0.3, cy - hubR * 0.3, hubR * 0.32, 0, 2 * Math.PI)
    ctx.fillStyle = 'rgba(255,255,255,0.5)'
    ctx.fill()

    /* hub inner dot */
    ctx.beginPath()
    ctx.arc(cx, cy, hubR * 0.22, 0, 2 * Math.PI)
    ctx.fillStyle = '#a07820'
    ctx.fill()
  }, [])

  /* initial draw */
  useEffect(() => { draw(rotRef.current) }, [draw])

  /* resize-aware redraw */
  useEffect(() => {
    const onResize = () => draw(rotRef.current)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [draw])

  /* ── Spin ── */
  const handleSpin = () => {
    if (spinning || spun) return

    const prizeIdx = Math.floor(Math.random() * N)

    /* target rotation: prize segment center lands at top (-π/2) */
    const targetNorm = ((-Math.PI / 2 - (prizeIdx + 0.5) * SEG_ANGLE) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI)
    const startNorm  = ((rotRef.current % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)
    let   delta      = targetNorm - startNorm
    if (delta <= 0) delta += 2 * Math.PI

    const fullSpins    = 8 + Math.floor(Math.random() * 5)
    const totalRot     = delta + fullSpins * 2 * Math.PI
    const startRot     = rotRef.current
    const duration     = 4200
    const startTime    = performance.now()

    setSpinning(true)

    const animate = (now: number) => {
      const t     = Math.min((now - startTime) / duration, 1)
      rotRef.current = startRot + totalRot * easeOut(t)
      draw(rotRef.current)

      if (t < 1) {
        animRef.current = requestAnimationFrame(animate)
      } else {
        setSpinning(false)
        setSpun(true)
        setResult(SEGMENTS[prizeIdx].label)
      }
    }

    animRef.current = requestAnimationFrame(animate)
  }

  useEffect(() => () => { if (animRef.current) cancelAnimationFrame(animRef.current) }, [])

  const handleClaim = (e: React.FormEvent) => {
    e.preventDefault()
    if (!email) return
    setSubmitted(true)
  }

  const isWin = result && result !== 'Try Again'

  return (
    <section className="spin-section">
      <div className="spin-blob spin-blob--tl" aria-hidden="true" />
      <div className="spin-blob spin-blob--br" aria-hidden="true" />

      <div className="container">
        <div className="spin-inner">

          {/* ── Left ── */}
          <div className="spin-left">
            <span className="section-tag" style={{ background: 'rgba(255,255,255,0.18)', color: '#fff' }}>
              Lucky Spin
            </span>
            <h2 className="section-title" style={{ color: '#fff', marginTop: 10 }}>
              Spin &amp; Win a Discount!
            </h2>
            <p className="spin-left-sub">
              Try your luck and win exclusive discounts on your personalized diet plan.
              One spin per visitor!
            </p>
            <ul className="spin-prizes-list">
              {[
                { label: '₹50 OFF on any plan',          emoji: '💸', tag: 'Popular' },
                { label: '₹100 OFF on 3-Month plan',     emoji: '💰', tag: 'Big Save' },
                { label: 'Free Recipe Booklet',           emoji: '📖', tag: 'Bonus'   },
                { label: '10% OFF on 1-Month plan',       emoji: '🏷️', tag: null      },
              ].map((p, i) => (
                <li key={i} className="spin-prize-item">
                  <span className="spin-prize-icon">{p.emoji}</span>
                  <span className="spin-prize-text">{p.label}</span>
                  {p.tag && <span className="spin-prize-tag">{p.tag}</span>}
                </li>
              ))}
            </ul>
          </div>

          {/* ── Right ── */}
          <div className="spin-right">

            {/* Needle + Canvas wrapped together so overlay is relative to canvas */}
            <div className="spin-needle-wrap">
              <svg className="spin-needle" viewBox="0 0 40 54" fill="none" xmlns="http://www.w3.org/2000/svg">
                <defs>
                  <linearGradient id="ndlGrad" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%"   stopColor="#fff8dc"/>
                    <stop offset="40%"  stopColor="#f5e06d"/>
                    <stop offset="100%" stopColor="#a07820"/>
                  </linearGradient>
                  <filter id="ndlShadow">
                    <feDropShadow dx="0" dy="3" stdDeviation="3" floodOpacity="0.5"/>
                  </filter>
                </defs>
                <polygon
                  points="20,52 4,6 20,14 36,6"
                  fill="url(#ndlGrad)"
                  filter="url(#ndlShadow)"
                  stroke="#7a5c00"
                  strokeWidth="1"
                />
                <circle cx="20" cy="10" r="7" fill="url(#ndlGrad)" stroke="#7a5c00" strokeWidth="1"/>
                <circle cx="17" cy="8"  r="2.5" fill="rgba(255,255,255,0.6)"/>
              </svg>
            </div>

            {/* Canvas + result overlay in a fixed-size container */}
            <div className="spin-canvas-wrap">
              <canvas
                ref={canvasRef}
                width={600}
                height={600}
                className="spin-canvas"
              />

              {/* Center hub spin button */}
              {!spun && (
                <button
                  className="spin-hub-btn"
                  onClick={handleSpin}
                  disabled={spinning}
                  aria-label="Spin the wheel"
                >
                  {spinning ? '…' : 'Spin'}
                </button>
              )}

              {/* Result overlaid on wheel — no layout shift */}
              {spun && !submitted && (
                <div className={`spin-result-overlay${isWin ? ' spin-result-overlay--win' : ' spin-result-overlay--lose'}`}>
                  {isWin ? (
                    <>
                      <div className="spin-glass-emoji">🎉</div>
                      <div className="spin-glass-label">You won</div>
                      <div className="spin-glass-prize">{result}</div>
                      <p className="spin-glass-sub">Enter your email to claim</p>
                      <form className="spin-claim-form" onSubmit={handleClaim}>
                        <input
                          type="email"
                          className="spin-email-input"
                          placeholder="your@email.com"
                          value={email}
                          onChange={e => setEmail(e.target.value)}
                          required
                        />
                        <button type="submit" className="spin-claim-btn">Claim Now</button>
                      </form>
                    </>
                  ) : (
                    <>
                      <div className="spin-glass-emoji">😔</div>
                      <div className="spin-glass-prize">Better luck<br/>next time!</div>
                      <p className="spin-glass-sub">Still get a great deal</p>
                      <button className="spin-claim-btn" onClick={onOpenForm}>
                        Get My Diet Plan →
                      </button>
                    </>
                  )}
                </div>
              )}

              {submitted && (
                <div className="spin-result-overlay spin-result-overlay--win">
                  <div className="spin-glass-emoji">✅</div>
                  <div className="spin-glass-prize">Coupon Sent!</div>
                  <p className="spin-glass-sub">
                    Check <strong style={{ color: '#fff' }}>{email}</strong><br/>and use it at checkout
                  </p>
                  <button className="spin-claim-btn" style={{ marginTop: 4 }} onClick={onOpenForm}>
                    Get My Diet Plan →
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export default SpinWheel
