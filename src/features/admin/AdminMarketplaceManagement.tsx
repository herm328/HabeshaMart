import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { categories as productCategories } from '../../data/products'
import { adminRequest } from '../../services/adminApi'

interface CategoryCommission {
  category_key: string
  category_label: string
  commission_percent: number | null
}

interface MarketplaceSettings {
  defaultCommissionPercent: number
  categoryCommissions: CategoryCommission[]
  maxShoppableTagsPerPost: number
}

interface KycCase {
  id: number
  seller_reference: string
  business_name: string
  country_code: string
  has_registration_document: boolean
  has_tax_document: boolean
  status: 'pending' | 'approved' | 'rejected'
  submitted_at: string
  reviewed_at: string | null
  review_note: string | null
}

interface Dispute {
  id: number
  order_reference: string
  buyer_reference: string
  seller_reference: string
  dispute_summary: string
  disputed_amount: number
  currency: string
  status: 'open' | 'resolved'
  resolution: string | null
  resolution_amount: number | null
  resolution_note: string | null
  created_at: string
  resolved_at: string | null
}

interface SellerGovernanceResponse {
  kycCases: KycCase[]
  disputes: Dispute[]
}

function categoryKey(label: string): string {
  return label
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

function AdminMarketplaceManagement() {
  const [settings, setSettings] = useState<MarketplaceSettings | null>(null)
  const [categoryRates, setCategoryRates] = useState<Record<string, string>>({})
  const [kycCases, setKycCases] = useState<KycCase[]>([])
  const [disputes, setDisputes] = useState<Dispute[]>([])
  const [kycNotes, setKycNotes] = useState<Record<number, string>>({})
  const [disputeDrafts, setDisputeDrafts] = useState<
    Record<number, { resolution: string; amount: string; note: string }>
  >({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const loadData = useCallback(async () => {
    try {
      const [settingsResult, governanceResult] = await Promise.all([
        adminRequest<MarketplaceSettings>('/admin/marketplace-controls.php'),
        adminRequest<SellerGovernanceResponse>('/admin/seller-governance.php'),
      ])
      setSettings(settingsResult)
      setCategoryRates(
        Object.fromEntries(
          settingsResult.categoryCommissions.map((entry) => [
            entry.category_key,
            entry.commission_percent === null ? '' : String(entry.commission_percent),
          ]),
        ),
      )
      setKycCases(governanceResult.kycCases)
      setDisputes(governanceResult.disputes)
      setDisputeDrafts((current) => {
        const drafts = { ...current }
        governanceResult.disputes.forEach((dispute) => {
          drafts[dispute.id] ??= {
            resolution: 'refund_approved',
            amount: dispute.disputed_amount.toFixed(2),
            note: '',
          }
        })
        return drafts
      })
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Could not load commerce controls.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void Promise.resolve().then(loadData)
  }, [loadData])

  async function saveCategoryFees(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!settings) return

    setSaving(true)
    setError('')
    setNotice('')
    try {
      const configured = new Map(
        settings.categoryCommissions.map((entry) => [entry.category_key, entry]),
      )
      const labels = Array.from(
        new Set([
          ...productCategories,
          ...settings.categoryCommissions.map((entry) => entry.category_label),
        ]),
      )
      const categoryCommissions = labels.map((label) => {
        const key = categoryKey(label)
        const current = configured.get(key)
        const value = categoryRates[key] ?? (
          current?.commission_percent === null || current?.commission_percent === undefined
            ? ''
            : String(current.commission_percent)
        )
        return {
          categoryKey: key,
          categoryLabel: label,
          commissionPercent: value.trim() === '' ? null : Number(value),
        }
      })

      await adminRequest('/admin/marketplace-controls.php', {
        method: 'PUT',
        body: JSON.stringify({
          categoryCommissions,
          maxShoppableTagsPerPost: settings.maxShoppableTagsPerPost,
        }),
      })
      setNotice('Category commission settings saved.')
      await loadData()
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Could not save category commissions.')
    } finally {
      setSaving(false)
    }
  }

  async function reviewKyc(item: KycCase, decision: 'approved' | 'rejected') {
    const note = (kycNotes[item.id] ?? '').trim()
    if (note.length < 10) {
      setError('Add a review note of at least 10 characters before recording the decision.')
      return
    }

    setSaving(true)
    setError('')
    setNotice('')
    try {
      await adminRequest('/admin/seller-governance.php', {
        method: 'PATCH',
        body: JSON.stringify({ kind: 'kyc', id: item.id, decision, note }),
      })
      setNotice(`KYC case ${decision}.`)
      await loadData()
    } catch (reviewError) {
      setError(reviewError instanceof Error ? reviewError.message : 'Could not record KYC decision.')
    } finally {
      setSaving(false)
    }
  }

  async function resolveDispute(item: Dispute) {
    const draft = disputeDrafts[item.id]
    if (!draft || draft.note.trim().length < 10) {
      setError('Add a resolution note of at least 10 characters.')
      return
    }

    setSaving(true)
    setError('')
    setNotice('')
    try {
      const result = await adminRequest<{ success: boolean; message: string }>(
        '/admin/seller-governance.php',
        {
          method: 'PATCH',
          body: JSON.stringify({
            kind: 'dispute',
            id: item.id,
            resolution: draft.resolution,
            resolutionAmount: draft.resolution === 'refund_denied' ? 0 : Number(draft.amount),
            note: draft.note,
          }),
        },
      )
      setNotice(result.message)
      await loadData()
    } catch (resolveError) {
      setError(resolveError instanceof Error ? resolveError.message : 'Could not resolve dispute.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <p role="status" className="rounded-2xl bg-white p-8">Loading commerce controls…</p>
  }

  if (!settings) {
    return (
      <section className="rounded-2xl border border-red-200 bg-white p-5">
        <p role="alert" className="text-sm text-red-800">{error || 'Commerce controls could not be loaded.'}</p>
        <button type="button" onClick={() => { setLoading(true); setError(''); void loadData() }} className="mt-3 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white">
          Retry
        </button>
      </section>
    )
  }

  return (
    <div className="space-y-6">
      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</p>}
      {notice && <p role="status" className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">{notice}</p>}

      <form onSubmit={saveCategoryFees} className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="text-xl font-bold">Platform fee by product category</h2>
        <p className="mt-1 text-sm leading-6 text-slate-600">
          Set a 0-100% marketplace fee for each category. Leave a field blank to inherit the current global rate ({settings?.defaultCommissionPercent}%).
          These saved settings do not affect payouts until seller settlement is connected.
        </p>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from(new Set([...productCategories, ...settings.categoryCommissions.map((entry) => entry.category_label)])).map((label) => {
            const key = categoryKey(label)
            const existing = settings.categoryCommissions.find((entry) => entry.category_key === key)
            const value = categoryRates[key] ?? (
              existing?.commission_percent === null || existing?.commission_percent === undefined
                ? ''
                : String(existing.commission_percent)
            )
            return (
              <label key={key} className="rounded-xl border border-slate-200 p-3 text-sm font-medium">
                <span>{label}</span>
                <span className="mt-2 flex items-center gap-2">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    value={value}
                    onChange={(event) => setCategoryRates((current) => ({ ...current, [key]: event.target.value }))}
                    placeholder={`Inherit ${settings?.defaultCommissionPercent}%`}
                    aria-label={`${label} commission percent`}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                  <span>%</span>
                </span>
              </label>
            )
          })}
        </div>
        <button type="submit" disabled={saving} className="mt-5 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">
          Save category fees
        </button>
      </form>

      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <div>
          <h2 className="text-xl font-bold">Business KYC final review</h2>
          <p className="mt-1 text-sm leading-6 text-slate-600">
            Review business/trade registration and TIN or local tax-certificate references. Ethiopia and international cases use the same manual final-signoff workflow; no document contents are stored here.
          </p>
        </div>
        <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-950">
          Verify documents in your secure document vault before approving. The seller onboarding and document-viewer integrations are not connected in this project.
        </p>
        <div className="mt-4 space-y-3">
          {kycCases.filter((item) => item.status === 'pending').map((item) => (
            <article key={item.id} className="rounded-xl border border-slate-200 p-4">
              <div className="flex flex-wrap justify-between gap-2">
                <div>
                  <h3 className="font-bold">{item.business_name}</h3>
                  <p className="text-sm text-slate-500">Seller {item.seller_reference} · {item.country_code} · Submitted {item.submitted_at}</p>
                </div>
                <span className="h-fit rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">Pending final review</span>
              </div>
              <p className="mt-3 text-sm">
                Business/trade license: {item.has_registration_document ? 'reference attached' : 'missing'} · TIN/tax certificate: {item.has_tax_document ? 'reference attached' : 'missing'}
              </p>
              <textarea
                value={kycNotes[item.id] ?? ''}
                onChange={(event) => setKycNotes((current) => ({ ...current, [item.id]: event.target.value }))}
                placeholder="Required review note (10+ characters)"
                aria-label={`Review note for ${item.business_name}`}
                rows={2}
                maxLength={4000}
                className="mt-3 w-full rounded-lg border border-slate-300 px-3 py-2"
              />
              <div className="mt-3 flex gap-2">
                <button type="button" disabled={saving || !item.has_registration_document || !item.has_tax_document} onClick={() => void reviewKyc(item, 'approved')} className="rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">Approve</button>
                <button type="button" disabled={saving} onClick={() => void reviewKyc(item, 'rejected')} className="rounded-lg border border-red-300 px-3 py-2 text-sm font-semibold text-red-800 disabled:opacity-50">Reject</button>
              </div>
            </article>
          ))}
          {kycCases.filter((item) => item.status === 'pending').length === 0 && (
            <p className="py-5 text-center text-sm text-slate-500">No KYC cases are connected or awaiting review.</p>
          )}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="text-xl font-bold">Buyer-seller dispute resolution</h2>
        <p className="mt-1 text-sm leading-6 text-slate-600">
          Super-admin decisions require a written reason and are audited. This records a decision only; it does not move money or issue a payment-provider refund.
        </p>
        <div className="mt-4 space-y-4">
          {disputes.filter((item) => item.status === 'open').map((item) => {
            const draft = disputeDrafts[item.id] ?? {
              resolution: 'refund_approved',
              amount: item.disputed_amount.toFixed(2),
              note: '',
            }
            return (
              <article key={item.id} className="rounded-xl border border-slate-200 p-4">
                <div className="flex flex-wrap justify-between gap-2">
                  <div>
                    <h3 className="font-bold">Order {item.order_reference} · {item.currency} {item.disputed_amount.toFixed(2)}</h3>
                    <p className="text-sm text-slate-500">Buyer {item.buyer_reference} · Seller {item.seller_reference} · {item.created_at}</p>
                  </div>
                  <span className="h-fit rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-900">Open dispute</span>
                </div>
                <p className="mt-3 whitespace-pre-wrap text-sm">{item.dispute_summary}</p>
                <div className="mt-3 grid gap-3 md:grid-cols-2">
                  <label className="text-sm font-medium">
                    Decision
                    <select value={draft.resolution} onChange={(event) => setDisputeDrafts((current) => ({ ...current, [item.id]: { ...draft, resolution: event.target.value } }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2">
                      <option value="refund_approved">Approve full refund</option>
                      <option value="partial_refund">Approve partial refund</option>
                      <option value="refund_denied">Deny refund</option>
                    </select>
                  </label>
                  <label className="text-sm font-medium">
                    Decision amount ({item.currency})
                    <input type="number" min="0" max={item.disputed_amount} step="0.01" value={draft.amount} disabled={draft.resolution === 'refund_denied'} onChange={(event) => setDisputeDrafts((current) => ({ ...current, [item.id]: { ...draft, amount: event.target.value } }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 disabled:bg-slate-100" />
                  </label>
                </div>
                <textarea value={draft.note} onChange={(event) => setDisputeDrafts((current) => ({ ...current, [item.id]: { ...draft, note: event.target.value } }))} placeholder="Required resolution reason (10+ characters)" rows={2} maxLength={4000} aria-label={`Resolution note for order ${item.order_reference}`} className="mt-3 w-full rounded-lg border border-slate-300 px-3 py-2" />
                <button type="button" disabled={saving} onClick={() => void resolveDispute(item)} className="mt-3 rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white disabled:opacity-60">Record resolution</button>
              </article>
            )
          })}
          {disputes.filter((item) => item.status === 'open').length === 0 && (
            <p className="py-5 text-center text-sm text-slate-500">No dispute records are connected or awaiting resolution.</p>
          )}
        </div>
      </section>
    </div>
  )
}

export default AdminMarketplaceManagement
