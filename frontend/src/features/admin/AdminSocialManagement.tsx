import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { adminRequest } from '../../services/adminApi'

interface CategoryCommission {
  category_key: string
  category_label: string
  commission_percent: number | null
}

interface MarketplaceSettings {
  categoryCommissions: CategoryCommission[]
  maxShoppableTagsPerPost: number
}

interface BusinessPage {
  id: number
  platform_page_id: string
  business_name: string
  page_handle: string | null
  status: 'pending' | 'verified' | 'rejected'
  review_note: string | null
  created_at: string
  reviewed_at: string | null
}

function AdminSocialManagement() {
  const [settings, setSettings] = useState<MarketplaceSettings | null>(null)
  const [pages, setPages] = useState<BusinessPage[]>([])
  const [tagLimit, setTagLimit] = useState('5')
  const [platformPageId, setPlatformPageId] = useState('')
  const [businessName, setBusinessName] = useState('')
  const [pageHandle, setPageHandle] = useState('')
  const [pageNotes, setPageNotes] = useState<Record<number, string>>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const loadData = useCallback(async () => {
    try {
      const [settingsResult, pagesResult] = await Promise.all([
        adminRequest<MarketplaceSettings>('/admin/marketplace-controls.php'),
        adminRequest<{ pages: BusinessPage[] }>('/admin/social-business.php'),
      ])
      setSettings(settingsResult)
      setTagLimit(String(settingsResult.maxShoppableTagsPerPost))
      setPages(pagesResult.pages)
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Could not load social controls.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void Promise.resolve().then(loadData)
  }, [loadData])

  async function saveTagLimit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!settings) return

    setSaving(true)
    setError('')
    setNotice('')
    try {
      await adminRequest('/admin/marketplace-controls.php', {
        method: 'PUT',
        body: JSON.stringify({
          categoryCommissions: settings.categoryCommissions.map((entry) => ({
            categoryKey: entry.category_key,
            categoryLabel: entry.category_label,
            commissionPercent: entry.commission_percent,
          })),
          maxShoppableTagsPerPost: Number(tagLimit),
        }),
      })
      setNotice('Shoppable product tag limit saved.')
      await loadData()
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Could not save the tag limit.')
    } finally {
      setSaving(false)
    }
  }

  async function addBusinessPage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setNotice('')
    try {
      await adminRequest('/admin/social-business.php', {
        method: 'POST',
        body: JSON.stringify({ platformPageId, businessName, pageHandle }),
      })
      setPlatformPageId('')
      setBusinessName('')
      setPageHandle('')
      setNotice('Business page added to the verification review list.')
      await loadData()
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Could not add business page.')
    } finally {
      setSaving(false)
    }
  }

  async function updateBusinessPage(page: BusinessPage, status: BusinessPage['status']) {
    const note = (pageNotes[page.id] ?? '').trim()
    if (note.length < 10) {
      setError('Add a review note of at least 10 characters before changing badge status.')
      return
    }

    setSaving(true)
    setError('')
    setNotice('')
    try {
      await adminRequest('/admin/social-business.php', {
        method: 'PATCH',
        body: JSON.stringify({ id: page.id, status, note }),
      })
      setNotice(`Business page marked ${status}.`)
      await loadData()
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Could not update business verification.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <p role="status" className="rounded-2xl bg-white p-8">Loading business-page controls…</p>
  }

  if (!settings) {
    return (
      <section className="mt-6 rounded-2xl border border-red-200 bg-white p-5">
        <p role="alert" className="text-sm text-red-800">{error || 'Business-page controls could not be loaded.'}</p>
        <button type="button" onClick={() => { setLoading(true); setError(''); void loadData() }} className="mt-3 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white">
          Retry
        </button>
      </section>
    )
  }

  return (
    <div className="mt-6 space-y-5">
      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</p>}
      {notice && <p role="status" className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">{notice}</p>}

      <form onSubmit={saveTagLimit} className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="text-lg font-bold">Shoppable product tags</h2>
        <p className="mt-1 text-sm leading-6 text-slate-600">
          Set the maximum products a seller can tag in one social post. Use 0 to disable shoppable tags. This value is saved for the social app to enforce when connected.
        </p>
        <div className="mt-4 flex flex-wrap items-end gap-3">
          <label className="text-sm font-semibold">
            Maximum products per post
            <input type="number" min="0" max="1000" step="1" value={tagLimit} onChange={(event) => setTagLimit(event.target.value)} required className="mt-1 block w-56 rounded-lg border border-slate-300 px-3 py-2" />
          </label>
          <button type="submit" disabled={saving} className="rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">Save tag limit</button>
        </div>
      </form>

      <form onSubmit={addBusinessPage} className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="text-lg font-bold">Official business-page verification</h2>
        <p className="mt-1 text-sm leading-6 text-slate-600">
          Add trusted brands for manual review and blue-badge approval. The verified state is stored in this admin database; connecting the social app is required to display badges to users.
        </p>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          <input aria-label="Platform page ID" value={platformPageId} onChange={(event) => setPlatformPageId(event.target.value)} placeholder="Platform page ID" required maxLength={120} className="rounded-lg border border-slate-300 px-3 py-2.5" />
          <input aria-label="Business name" value={businessName} onChange={(event) => setBusinessName(event.target.value)} placeholder="Business or brand name" required maxLength={180} className="rounded-lg border border-slate-300 px-3 py-2.5" />
          <input aria-label="Page handle" value={pageHandle} onChange={(event) => setPageHandle(event.target.value)} placeholder="Page handle (optional)" maxLength={120} className="rounded-lg border border-slate-300 px-3 py-2.5" />
        </div>
        <button type="submit" disabled={saving} className="mt-4 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">Add page for review</button>
      </form>

      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="text-lg font-bold">Business pages and badges</h2>
        <p className="mt-1 text-sm text-slate-600">Every badge change requires an audit note and records the super-admin reviewer.</p>
        <div className="mt-4 space-y-3">
          {pages.map((page) => (
            <article key={page.id} className="rounded-xl border border-slate-200 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-bold">{page.business_name}</h3>
                  <p className="text-sm text-slate-500">Page {page.platform_page_id}{page.page_handle ? ` · @${page.page_handle}` : ''}</p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${page.status === 'verified' ? 'bg-blue-100 text-blue-800' : page.status === 'rejected' ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-900'}`}>
                  {page.status === 'verified' ? 'Blue badge · verified' : page.status}
                </span>
              </div>
              <textarea value={pageNotes[page.id] ?? ''} onChange={(event) => setPageNotes((current) => ({ ...current, [page.id]: event.target.value }))} placeholder="Required review note (10+ characters)" rows={2} maxLength={2000} aria-label={`Review note for ${page.business_name}`} className="mt-3 w-full rounded-lg border border-slate-300 px-3 py-2" />
              <div className="mt-3 flex flex-wrap gap-2">
                {page.status !== 'verified' && <button type="button" disabled={saving} onClick={() => void updateBusinessPage(page, 'verified')} className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-60">Grant blue badge</button>}
                {page.status !== 'rejected' && <button type="button" disabled={saving} onClick={() => void updateBusinessPage(page, 'rejected')} className="rounded-lg border border-red-300 px-3 py-2 text-sm font-semibold text-red-800 disabled:opacity-60">Reject / revoke</button>}
                {page.status !== 'pending' && <button type="button" disabled={saving} onClick={() => void updateBusinessPage(page, 'pending')} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold disabled:opacity-60">Return to review</button>}
              </div>
            </article>
          ))}
          {pages.length === 0 && <p className="py-5 text-center text-sm text-slate-500">No business pages are in the review list.</p>}
        </div>
      </section>
    </div>
  )
}

export default AdminSocialManagement
