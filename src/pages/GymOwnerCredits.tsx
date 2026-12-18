import { useState, useEffect } from 'react'
import { useOutletContext } from 'react-router-dom'
import type { GymOwnerOutletContext } from '../components/GymOwnerLayout'
import { gymOwnerCreditsRechargeApi, type CreditsTransaction } from '../api/gymOwner'
import { loadRazorpay } from '../utils/loadRazorpay'

function formatINR(amount: number) {
  return '₹' + amount.toLocaleString('en-IN')
}

function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleString('en-IN', {
      day: 'numeric', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit', hour12: true,
    })
  } catch { return iso }
}

function sourceLabel(source: CreditsTransaction['source']) {
  switch (source) {
    case 'recharge':        return 'Recharge'
    case 'admin_credit':    return 'Admin Credit'
    case 'plan_generation': return 'Plan Generated'
    case 'signup_bonus':    return 'Signup Bonus'
    default:                return source
  }
}

const QUICK_AMOUNTS = [100, 200, 500, 1000, 2000, 5000]

export default function GymOwnerCredits() {
  const { profile, profileLoading, refreshProfile } = useOutletContext<GymOwnerOutletContext>()

  const [customAmt, setCustomAmt]     = useState('')
  const [selectedAmt, setSelectedAmt] = useState<number | null>(null)
  const [loading, setLoading]         = useState(false)
  const [err, setErr]                 = useState<string | null>(null)
  const [successMsg, setSuccessMsg]   = useState<string | null>(null)

  const [transactions, setTransactions]   = useState<CreditsTransaction[]>([])
  const [txLoading, setTxLoading]         = useState(true)
  const [txPage, setTxPage]               = useState(1)
  const [txTotal, setTxTotal]             = useState(0)
  const [txPages, setTxPages]             = useState(1)
  const [txLoadingMore, setTxLoadingMore] = useState(false)
  const [txTick, setTxTick]               = useState(0)

  useEffect(() => {
    if (txPage === 1) setTxLoading(true)
    else setTxLoadingMore(true)
    gymOwnerCreditsRechargeApi.getTransactions(txPage, 20)
      .then(res => {
        setTxTotal(res.total)
        setTxPages(res.pages)
        setTransactions(prev => txPage === 1 ? res.transactions : [...prev, ...res.transactions])
      })
      .catch(() => {})
      .finally(() => { setTxLoading(false); setTxLoadingMore(false) })
  }, [txPage, txTick])

  const finalAmt = selectedAmt ?? (customAmt ? Number(customAmt) : null)

  async function handleRecharge() {
    setErr(null)
    setSuccessMsg(null)
    if (!finalAmt || isNaN(finalAmt))  { setErr('Please select or enter an amount'); return }
    if (!Number.isInteger(finalAmt))   { setErr('Amount must be a whole number'); return }
    if (finalAmt < 100)                { setErr('Minimum recharge is ₹100'); return }
    if (finalAmt > 50000)              { setErr('Maximum recharge is ₹50,000'); return }

    setLoading(true)
    try {
      const orderData = await gymOwnerCreditsRechargeApi.createOrder(finalAmt)
      const { order_id, amount, currency, key_id } = orderData
      await loadRazorpay()
      setLoading(false)

      let succeeded = false
      const rzp = new window.Razorpay({
        key:         key_id,
        order_id,
        amount:      amount * 100,
        currency:    currency ?? 'INR',
        name:        'MeriDiet',
        description: 'Gym Plan Credits Recharge',
        image:       '/logo.png',
        theme: { color: '#16a34a' },
        handler: async (rzpRes: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
          succeeded = true
          try {
            const result = await gymOwnerCreditsRechargeApi.verify({
              razorpay_order_id:   rzpRes.razorpay_order_id,
              razorpay_payment_id: rzpRes.razorpay_payment_id,
              razorpay_signature:  rzpRes.razorpay_signature,
            })
            setSuccessMsg(`${formatINR(result.amount_added)} added! New balance: ${formatINR(result.plan_credits)}`)
            setSelectedAmt(null)
            setCustomAmt('')
            refreshProfile()
            setTxPage(1)
            setTxTick(t => t + 1)
          } catch (e: any) {
            setErr(e?.message ?? 'Payment verification failed. Contact support.')
          }
        },
        modal: {
          ondismiss: async () => {
            if (succeeded) return
            try { await gymOwnerCreditsRechargeApi.failed(order_id) } catch {}
          },
        },
      })
      rzp.open()
    } catch (e: any) {
      setLoading(false)
      setErr(e?.message ?? 'Could not initiate payment. Please try again.')
    }
  }

  const credits              = profile?.plan_credits ?? 0
  const plansAvailableWeek   = Math.floor(credits / 50)
  const plansAvailableMonth  = Math.floor(credits / 100)

  return (
    <div className="dd-page">

      {/* Header */}
      <div>
        <h1 style={{ fontSize: 22, fontWeight: 800, color: '#111827', margin: 0 }}>Plan Credits</h1>
        <p style={{ color: '#6b7280', fontSize: 14, margin: '4px 0 0' }}>
          Recharge credits to generate AI diet plans for your gym members
        </p>
      </div>

      {/* Top row: balance card + recharge form */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>

        {/* Balance card */}
        <div style={{
          background: 'linear-gradient(135deg, #16a34a 0%, #15803d 100%)',
          borderRadius: 18, padding: '28px 24px', color: '#fff',
          display: 'flex', flexDirection: 'column', gap: 20,
        }}>
          <div>
            <p style={{ fontSize: 13, opacity: 0.85, margin: 0 }}>Available Balance</p>
            <p style={{ fontSize: 42, fontWeight: 900, margin: '4px 0 2px', letterSpacing: -1 }}>
              {profileLoading
                ? <span style={{ display: 'inline-block', width: 130, height: 38, background: 'rgba(255,255,255,0.2)', borderRadius: 8 }} />
                : formatINR(credits)}
            </p>
            <p style={{ fontSize: 12, opacity: 0.75, margin: 0 }}>Plan Credits</p>
          </div>
          <div style={{ display: 'flex', gap: 16 }}>
            <div style={{ background: 'rgba(255,255,255,0.15)', borderRadius: 12, padding: '12px 16px', flex: 1, textAlign: 'center' }}>
              <p style={{ fontSize: 24, fontWeight: 800, margin: 0 }}>{profileLoading ? '—' : plansAvailableWeek}</p>
              <p style={{ fontSize: 11, opacity: 0.8, margin: '3px 0 0' }}>1-Week Plans<br />@ ₹50 each</p>
            </div>
            <div style={{ background: 'rgba(255,255,255,0.15)', borderRadius: 12, padding: '12px 16px', flex: 1, textAlign: 'center' }}>
              <p style={{ fontSize: 24, fontWeight: 800, margin: 0 }}>{profileLoading ? '—' : plansAvailableMonth}</p>
              <p style={{ fontSize: 11, opacity: 0.8, margin: '3px 0 0' }}>1-Month Plans<br />@ ₹100 each</p>
            </div>
          </div>
          {/* Pricing chips */}
          <div style={{ display: 'flex', gap: 10 }}>
            {[
              { icon: 'fa-calendar-week', label: '1-Week Plan', cost: '₹50' },
              { icon: 'fa-calendar-days', label: '1-Month Plan', cost: '₹100' },
            ].map(item => (
              <div key={item.label} style={{
                background: 'rgba(255,255,255,0.12)', borderRadius: 10,
                padding: '8px 12px', flex: 1,
                display: 'flex', alignItems: 'center', gap: 8,
              }}>
                <i className={`fa-solid ${item.icon}`} style={{ fontSize: 14 }} />
                <div>
                  <p style={{ fontSize: 11, opacity: 0.8, margin: 0 }}>{item.label}</p>
                  <p style={{ fontSize: 15, fontWeight: 800, margin: 0 }}>{item.cost}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recharge form */}
        <div style={{ background: '#fff', border: '1.5px solid #e5e7eb', borderRadius: 18, padding: '24px' }}>
          <h2 style={{ fontSize: 15, fontWeight: 700, color: '#111827', margin: '0 0 16px', display: 'flex', alignItems: 'center', gap: 8 }}>
            <i className="fa-solid fa-bolt" style={{ color: '#f59e0b' }} /> Recharge Credits
          </h2>

          <p style={{ fontSize: 11, color: '#9ca3af', margin: '0 0 8px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5 }}>
            Quick Select
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 18 }}>
            {QUICK_AMOUNTS.map(amt => (
              <button
                key={amt}
                type="button"
                onClick={() => { setSelectedAmt(amt); setCustomAmt(''); setErr(null); setSuccessMsg(null) }}
                style={{
                  padding: '7px 14px', borderRadius: 8,
                  border: `2px solid ${selectedAmt === amt ? '#16a34a' : '#e5e7eb'}`,
                  background: selectedAmt === amt ? '#f0fdf4' : '#fff',
                  color: selectedAmt === amt ? '#15803d' : '#374151',
                  fontWeight: 700, fontSize: 13, cursor: 'pointer',
                }}
              >{formatINR(amt)}</button>
            ))}
          </div>

          <p style={{ fontSize: 11, color: '#9ca3af', margin: '0 0 8px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5 }}>
            Custom Amount
          </p>
          <div style={{
            display: 'flex', alignItems: 'center',
            border: `2px solid ${customAmt && !selectedAmt ? '#16a34a' : '#e5e7eb'}`,
            borderRadius: 8, background: '#fff', overflow: 'hidden', marginBottom: 14,
          }}>
            <span style={{ padding: '0 12px', color: '#374151', fontWeight: 700, fontSize: 15 }}>₹</span>
            <input
              type="number"
              placeholder="Enter amount (min ₹100)"
              value={customAmt}
              min={100}
              max={50000}
              onChange={e => { setCustomAmt(e.target.value); setSelectedAmt(null); setErr(null); setSuccessMsg(null) }}
              style={{ border: 'none', outline: 'none', padding: '10px 12px 10px 0', fontSize: 14, flex: 1, background: 'transparent', color: '#111827' }}
            />
          </div>

          {finalAmt && finalAmt >= 100 && (
            <div style={{
              background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8,
              padding: '10px 14px', marginBottom: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            }}>
              <span style={{ fontSize: 13, color: '#15803d', fontWeight: 600 }}>You will get</span>
              <span style={{ fontSize: 17, fontWeight: 800, color: '#15803d' }}>{formatINR(finalAmt)} Credits</span>
            </div>
          )}

          {err && <p style={{ color: '#ef4444', fontSize: 13, margin: '0 0 10px', display: 'flex', alignItems: 'center', gap: 6 }}><i className="fa-solid fa-circle-exclamation" />{err}</p>}
          {successMsg && <p style={{ color: '#16a34a', fontSize: 13, margin: '0 0 10px', display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600 }}><i className="fa-solid fa-circle-check" />{successMsg}</p>}

          <button
            onClick={handleRecharge}
            disabled={loading || !finalAmt}
            style={{
              width: '100%', padding: '12px', borderRadius: 10, border: 'none',
              background: loading || !finalAmt ? '#d1fae5' : '#16a34a',
              color: loading || !finalAmt ? '#6b7280' : '#fff',
              fontWeight: 700, fontSize: 15, cursor: loading || !finalAmt ? 'not-allowed' : 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            }}
          >
            {loading
              ? <><i className="fa-solid fa-spinner fa-spin" /> Creating order…</>
              : <><i className="fa-solid fa-bolt" /> {finalAmt ? `Pay ${formatINR(finalAmt)} & Recharge` : 'Select an Amount'}</>
            }
          </button>
          <p style={{ fontSize: 11, color: '#9ca3af', textAlign: 'center', marginTop: 8 }}>
            Secure · Razorpay · UPI · Card · Net Banking · Min ₹100 · Max ₹50,000
          </p>
        </div>
      </div>

      {/* Transaction history */}
      <div style={{ background: '#fff', border: '1.5px solid #e5e7eb', borderRadius: 18, padding: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <div>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: '#111827', margin: 0 }}>Credits History</h2>
            <p style={{ fontSize: 13, color: '#6b7280', margin: '2px 0 0' }}>{txLoading ? '—' : `${txTotal} transactions`}</p>
          </div>
        </div>

        {txLoading && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {[1,2,3].map(i => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 0', borderBottom: '1px solid #f3f4f6' }}>
                <span style={{ width: 40, height: 40, borderRadius: 10, background: '#f3f4f6', display: 'inline-block', flexShrink: 0 }} />
                <div style={{ flex: 1 }}>
                  <span style={{ display: 'block', width: 200, height: 13, background: '#f3f4f6', borderRadius: 4, marginBottom: 6 }} />
                  <span style={{ display: 'block', width: 120, height: 11, background: '#f3f4f6', borderRadius: 4 }} />
                </div>
                <span style={{ width: 80, height: 16, background: '#f3f4f6', borderRadius: 4 }} />
              </div>
            ))}
          </div>
        )}

        {!txLoading && transactions.length === 0 && (
          <div style={{ textAlign: 'center', padding: '32px 0', color: '#9ca3af' }}>
            <i className="fa-solid fa-receipt" style={{ fontSize: 32, marginBottom: 10, display: 'block' }} />
            <p style={{ margin: 0, fontSize: 14 }}>No transactions yet</p>
            <p style={{ margin: '4px 0 0', fontSize: 12 }}>Recharge credits or generate a plan to see history here</p>
          </div>
        )}

        {!txLoading && transactions.map((tx, i) => (
          <div key={tx.id} style={{
            display: 'flex', alignItems: 'center', gap: 14,
            padding: '14px 0',
            borderBottom: i < transactions.length - 1 ? '1px solid #f3f4f6' : 'none',
          }}>
            <div style={{
              width: 40, height: 40, borderRadius: 10, flexShrink: 0,
              background: tx.type === 'credit' ? '#f0fdf4' : '#fef2f2',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <i
                className={tx.type === 'credit' ? 'fa-solid fa-arrow-down' : 'fa-solid fa-arrow-up'}
                style={{ color: tx.type === 'credit' ? '#16a34a' : '#dc2626', fontSize: 14 }}
              />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={{ margin: 0, fontSize: 14, fontWeight: 600, color: '#111827', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {tx.description}
              </p>
              <p style={{ margin: '2px 0 0', fontSize: 12, color: '#9ca3af', display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{
                  background: tx.type === 'credit' ? '#f0fdf4' : '#fef2f2',
                  color: tx.type === 'credit' ? '#15803d' : '#dc2626',
                  border: `1px solid ${tx.type === 'credit' ? '#bbf7d0' : '#fecaca'}`,
                  borderRadius: 20, padding: '1px 7px', fontSize: 10, fontWeight: 700,
                }}>
                  {sourceLabel(tx.source)}
                </span>
                {formatDate(tx.created_at)}
              </p>
            </div>
            <div style={{ textAlign: 'right', flexShrink: 0 }}>
              <p style={{
                margin: 0, fontSize: 16, fontWeight: 800,
                color: tx.type === 'credit' ? '#16a34a' : '#dc2626',
              }}>
                {tx.type === 'credit' ? '+' : '−'}{formatINR(tx.amount)}
              </p>
              <p style={{ margin: '2px 0 0', fontSize: 11, color: '#9ca3af' }}>
                Bal: {formatINR(tx.balance_after)}
              </p>
            </div>
          </div>
        ))}

        {!txLoading && txPage < txPages && (
          <div style={{ textAlign: 'center', paddingTop: 16 }}>
            <button
              onClick={() => setTxPage(p => p + 1)}
              disabled={txLoadingMore}
              style={{ background: 'none', border: '1.5px solid #e5e7eb', borderRadius: 8, padding: '8px 20px', fontSize: 13, fontWeight: 600, color: '#374151', cursor: 'pointer' }}
            >
              {txLoadingMore ? 'Loading…' : 'Load more'}
            </button>
          </div>
        )}
      </div>

    </div>
  )
}
