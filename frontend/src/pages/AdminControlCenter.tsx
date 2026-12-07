import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useAdminAuth } from '../features/admin/adminAuth'
import { adminRequest } from '../services/adminApi'
import AdminMarketplaceManagement from '../features/admin/AdminMarketplaceManagement'
import AdminSocialManagement from '../features/admin/AdminSocialManagement'
import AdminHealthDashboard from '../features/admin/AdminHealthDashboard'
import AdminPlatformFinance from '../features/admin/AdminPlatformFinance'

export type AdminTab = 'overview' | 'health' | 'shopping' | 'commerce' | 'social' | 'finance' | 'staff' | 'audit' | 'keys' | 'settings'

type CurrencyMetrics = {
  ETB: number | null
  USD: number | null
}

interface ShoppingMetrics {
  status: 'not_connected'
  dailySales: CurrencyMetrics
  monthlySales: CurrencyMetrics
  orderCompletionRate: number | null
  activeSellers: number | null
}

interface SocialAppMetrics {
  status: 'not_connected'
  walletVolume24h: CurrencyMetrics
  activeVoiceServers: number | null
  activeVideoServers: number | null
  apiP95LatencyMs: number | null
}

interface ActivityEvent {
  id: number
  action: string
  subject_type: string | null
  subject_id: string | null
  created_at: string
  actor_name: string | null
}

interface OverviewResponse {
  stats: {
    staff: number
    activeStaff: number
    activeApiKeys: number
    auditEvents: number
  }
  defaultCommissionPercent: number
  recentActivity: ActivityEvent[]
  shoppingMetrics: ShoppingMetrics
  socialAppMetrics: SocialAppMetrics
}

interface StaffMember {
  id: number
  display_name: string
  email: string
  permissions: string[]
  is_active: boolean
  created_at: string
  last_login_at: string | null
}

interface StaffResponse {
  staff: StaffMember[]
}

interface AuditResponse {
  events: ActivityEvent[]
  total: number
}

interface ApiKey {
  id: number
  name: string
  key_prefix: string
  created_at: string
  last_used_at: string | null
  revoked_at: string | null
}

interface ApiKeysResponse {
  apiKeys: ApiKey[]
}

const staffPermissions = [
  { value: 'growth:view', label: 'Growth dashboard' },
  { value: 'seller:view', label: 'Seller portal' },
  { value: 'shipping:view', label: 'Shipping dashboard' },
  { value: 'inventory:view', label: 'Inventory & orders' },
]

const dashboardLinks = [
  { href: '/marketing', label: 'Growth dashboard', permission: 'growth:view' },
  { href: '/seller', label: 'Sell with us', permission: 'seller:view' },
  { href: '/shipping', label: 'Shipping dashboard', permission: 'shipping:view' },
  { href: '/inventory', label: 'Inventory & orders', permission: 'inventory:view' },
]

function AdminControlCenter({ initialTab = 'overview' }: { initialTab?: AdminTab }) {
  const { user, signOut } = useAdminAuth()
  const [tab, setTab] = useState<AdminTab>(initialTab)
  const [overview, setOverview] = useState<OverviewResponse | null>(null)
  const [staff, setStaff] = useState<StaffMember[]>([])
  const [permissionDrafts, setPermissionDrafts] = useState<Record<number, string[]>>({})
  const [audit, setAudit] = useState<AuditResponse | null>(null)
  const [apiKeys, setApiKeys] = useState<ApiKey[]>([])
  const [commission, setCommission] = useState('10')
  const [staffName, setStaffName] = useState('')
  const [staffEmail, setStaffEmail] = useState('')
  const [staffPassword, setStaffPassword] = useState('')
  const [permissions, setPermissions] = useState<string[]>(['growth:view'])
  const [keyName, setKeyName] = useState('')
  const [oneTimeKey, setOneTimeKey] = useState('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const loadData = useCallback(async () => {
    try {
      const [overviewResult, staffResult, auditResult, keyResult] =
        await Promise.all([
          adminRequest<OverviewResponse>('/admin/overview.php'),
          adminRequest<StaffResponse>('/admin/staff.php'),
          adminRequest<AuditResponse>('/admin/audit.php'),
          adminRequest<ApiKeysResponse>('/admin/api-keys.php'),
        ])
      setOverview(overviewResult)
      setStaff(staffResult.staff)
      const drafts: Record<number, string[]> = {}
      staffResult.staff.forEach((member) => {
        drafts[member.id] = member.permissions
      })
      setPermissionDrafts(drafts)
      setAudit(auditResult)
      setApiKeys(keyResult.apiKeys)
      setCommission(String(overviewResult.defaultCommissionPercent))
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : 'Could not load admin data.',
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void Promise.resolve().then(loadData)
  }, [loadData])

  function togglePermission(permission: string) {
    setPermissions((current) =>
      current.includes(permission)
        ? current.filter((entry) => entry !== permission)
        : [...current, permission],
    )
  }

  function toggleStaffPermission(memberId: number, permission: string) {
    setPermissionDrafts((current) => {
      const currentPermissions = current[memberId] ?? []
      return {
        ...current,
        [memberId]: currentPermissions.includes(permission)
          ? currentPermissions.filter((entry) => entry !== permission)
          : [...currentPermissions, permission],
      }
    })
  }

  async function createStaff(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitting(true)
    setError('')
    setNotice('')

    try {
      await adminRequest('/admin/staff.php', {
        method: 'POST',
        body: JSON.stringify({
          displayName: staffName,
          email: staffEmail,
          password: staffPassword,
          permissions,
        }),
      })
      setStaffName('')
      setStaffEmail('')
      setStaffPassword('')
      setPermissions(['growth:view'])
      setNotice('Staff account created.')
      await loadData()
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Could not create staff.')
    } finally {
      setSubmitting(false)
    }
  }

  async function toggleStaff(member: StaffMember) {
    setError('')
    setNotice('')

    try {
      await adminRequest('/admin/staff.php', {
        method: 'PATCH',
        body: JSON.stringify({ id: member.id, isActive: !member.is_active }),
      })
      setNotice(`Staff account ${member.is_active ? 'deactivated' : 'activated'}.`)
      await loadData()
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Could not update staff.')
    }
  }

  async function saveStaffPermissions(member: StaffMember) {
    setError('')
    setNotice('')

    try {
      await adminRequest('/admin/staff.php', {
        method: 'PATCH',
        body: JSON.stringify({
          id: member.id,
          permissions: permissionDrafts[member.id] ?? [],
        }),
      })
      setNotice(`Permissions updated for ${member.display_name}.`)
      await loadData()
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Could not update staff permissions.')
    }
  }

  async function saveCommission(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitting(true)
    setError('')
    setNotice('')

    try {
      const result = await adminRequest<{ defaultCommissionPercent: number }>(
        '/admin/settings.php',
        {
          method: 'PUT',
          body: JSON.stringify({ defaultCommissionPercent: Number(commission) }),
        },
      )
      setCommission(String(result.defaultCommissionPercent))
      setNotice('Default commission rate saved.')
      await loadData()
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Could not save settings.')
    } finally {
      setSubmitting(false)
    }
  }

  async function createApiKey(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitting(true)
    setError('')
    setNotice('')
    setOneTimeKey('')

    try {
      const result = await adminRequest<{ apiKey: string }>(
        '/admin/api-keys.php',
        {
          method: 'POST',
          body: JSON.stringify({ name: keyName }),
        },
      )
      setOneTimeKey(result.apiKey)
      setKeyName('')
      setNotice('API key created. Copy it now; it will not be shown again.')
      await loadData()
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Could not create API key.')
    } finally {
      setSubmitting(false)
    }
  }

  async function revokeApiKey(id: number) {
    setError('')
    setNotice('')

    try {
      await adminRequest('/admin/api-keys.php', {
        method: 'DELETE',
        body: JSON.stringify({ id }),
      })
      setNotice('API key revoked.')
      await loadData()
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Could not revoke API key.')
    }
  }

  async function handleSignOut() {
    setError('')
    try {
      await signOut()
    } catch (signOutError) {
      setError(signOutError instanceof Error ? signOutError.message : 'Could not sign out.')
    }
  }

  const tabs: Array<{ id: AdminTab; label: string }> = [
    { id: 'overview', label: 'Admin overview' },
    { id: 'health', label: 'System health' },
    { id: 'shopping', label: 'Shopping website' },
    { id: 'commerce', label: 'Commerce & sellers' },
    { id: 'social', label: 'WeChat-style app' },
    { id: 'finance', label: 'Super app & finance' },
    { id: 'staff', label: 'Staff' },
    { id: 'audit', label: 'Audit logs' },
    { id: 'keys', label: 'API keys' },
    { id: 'settings', label: 'Commission settings' },
  ]

  return (
    <main className="min-h-screen bg-slate-100 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-700">
              Owner / CTO
            </p>
            <h1 className="mt-1 text-2xl font-bold sm:text-3xl">Admin Control Center</h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="font-semibold">{user?.displayName}</p>
              <p className="text-xs text-slate-500">{user?.email}</p>
            </div>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold hover:bg-slate-50"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-6 px-5 py-8 lg:grid-cols-[230px_1fr]">
        <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-3">
          <nav aria-label="Admin control center">
            {tabs.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-current={tab === item.id ? 'page' : undefined}
                onClick={() => setTab(item.id)}
                className={`mb-1 w-full rounded-lg px-3 py-2.5 text-left text-sm font-semibold ${
                  tab === item.id
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {item.label}
              </button>
            ))}
            <div className="my-3 border-t border-slate-200" />
            {dashboardLinks.map((item) => (
              <Link
                key={item.href}
                to={item.href}
                className="mb-1 block rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-amber-50 hover:text-amber-900"
              >
                {item.label}
              </Link>
            ))}
            <Link
              to="/admin/storefront-requests"
              className="mb-1 block rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-amber-50 hover:text-amber-900"
            >
              Booking &amp; review queue
            </Link>
          </nav>
          <p className="mt-3 rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-900">
            Shopping and app metrics stay blank until their live data sources are connected. Linked operations dashboards still contain preview data.
          </p>
        </aside>

        <section className="min-w-0 space-y-5">
          {error && (
            <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
              {error}
            </p>
          )}
          {notice && (
            <p role="status" className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">
              {notice}
            </p>
          )}

          {loading ? (
            <p role="status" className="rounded-2xl bg-white p-8">Loading admin data…</p>
          ) : (
            <>
              {tab === 'overview' && overview && (
                <>
                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {[
                      ['Staff accounts', overview.stats.staff],
                      ['Active staff', overview.stats.activeStaff],
                      ['Active API keys', overview.stats.activeApiKeys],
                      ['Audit events', overview.stats.auditEvents],
                    ].map(([label, value]) => (
                      <article key={label} className="rounded-2xl border border-slate-200 bg-white p-5">
                        <p className="text-sm text-slate-500">{label}</p>
                        <p className="mt-2 text-3xl font-bold">{value}</p>
                      </article>
                    ))}
                  </div>
                  <section className="rounded-2xl border border-slate-200 bg-white p-5">
                    <h2 className="text-lg font-bold">Recent admin activity</h2>
                    <AuditTable events={overview.recentActivity} />
                  </section>
                  <p className="rounded-xl bg-amber-50 p-4 text-sm leading-6 text-amber-950">
                    Only super administrators can manage staff, secrets, audit records, and global commission settings. Super administrators bypass staff permissions.
                  </p>
                </>
              )}

              {tab === 'health' && <AdminHealthDashboard />}

              {tab === 'shopping' && overview && (
                <MetricsPanel
                  title="Shopping website"
                  description="Marketplace performance in each transaction's native currency. Order completion is delivered orders divided by placed orders."
                  cards={[
                    {
                      label: 'Sales today · ETB',
                      value: formatCurrency(overview.shoppingMetrics.dailySales.ETB, 'ETB'),
                    },
                    {
                      label: 'Sales today · USD',
                      value: formatCurrency(overview.shoppingMetrics.dailySales.USD, 'USD'),
                    },
                    {
                      label: 'Sales this month · ETB',
                      value: formatCurrency(overview.shoppingMetrics.monthlySales.ETB, 'ETB'),
                    },
                    {
                      label: 'Sales this month · USD',
                      value: formatCurrency(overview.shoppingMetrics.monthlySales.USD, 'USD'),
                    },
                    {
                      label: 'Order completion rate',
                      value: formatPercent(overview.shoppingMetrics.orderCompletionRate),
                    },
                    {
                      label: 'Active sellers',
                      value: formatCount(overview.shoppingMetrics.activeSellers),
                    },
                  ]}
                />
              )}

              {tab === 'commerce' && <AdminMarketplaceManagement />}

              {tab === 'social' && overview && (
                <>
                  <MetricsPanel
                    title="WeChat-style app"
                    description="Live wallet activity, healthy voice/video call servers, and API response performance."
                    cards={[
                      {
                        label: 'Wallet volume · 24 hours',
                        value: formatCurrencyBreakdown(overview.socialAppMetrics.walletVolume24h),
                      },
                      {
                        label: 'Active voice servers',
                        value: formatCount(overview.socialAppMetrics.activeVoiceServers),
                      },
                      {
                        label: 'Active video servers',
                        value: formatCount(overview.socialAppMetrics.activeVideoServers),
                      },
                      {
                        label: 'API p95 response time',
                        value: formatLatency(overview.socialAppMetrics.apiP95LatencyMs),
                      },
                    ]}
                  />
                  <AdminSocialManagement />
                </>
              )}

              {tab === 'finance' && <AdminPlatformFinance />}

              {tab === 'staff' && (
                <section className="space-y-5">
                  <form onSubmit={createStaff} className="rounded-2xl border border-slate-200 bg-white p-5">
                    <h2 className="text-lg font-bold">Create staff account</h2>
                    <p className="mt-1 text-sm text-slate-500">
                      Staff cannot grant themselves access or become super administrators.
                    </p>
                    <div className="mt-4 grid gap-3 md:grid-cols-3">
                      <input
                        aria-label="Staff name"
                        value={staffName}
                        onChange={(event) => setStaffName(event.target.value)}
                        placeholder="Full name"
                        required
                        maxLength={120}
                        className="rounded-lg border border-slate-300 px-3 py-2.5"
                      />
                      <input
                        aria-label="Staff email"
                        type="email"
                        value={staffEmail}
                        onChange={(event) => setStaffEmail(event.target.value)}
                        placeholder="Email"
                        required
                        className="rounded-lg border border-slate-300 px-3 py-2.5"
                      />
                      <input
                        aria-label="Temporary password"
                        type="password"
                        value={staffPassword}
                        onChange={(event) => setStaffPassword(event.target.value)}
                        placeholder="Initial password (12+ characters)"
                        required
                        minLength={12}
                        className="rounded-lg border border-slate-300 px-3 py-2.5"
                      />
                    </div>
                    <fieldset className="mt-4">
                      <legend className="text-sm font-semibold">Dashboard permissions</legend>
                      <div className="mt-2 flex flex-wrap gap-4">
                        {staffPermissions.map((permission) => (
                          <label key={permission.value} className="flex items-center gap-2 text-sm">
                            <input
                              type="checkbox"
                              checked={permissions.includes(permission.value)}
                              onChange={() => togglePermission(permission.value)}
                            />
                            {permission.label}
                          </label>
                        ))}
                      </div>
                    </fieldset>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="mt-5 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
                    >
                      Create staff account
                    </button>
                  </form>

                  <section className="overflow-x-auto rounded-2xl border border-slate-200 bg-white p-5">
                    <h2 className="text-lg font-bold">Staff accounts</h2>
                    <table className="mt-4 w-full min-w-[900px] text-left text-sm">
                      <thead className="border-b text-xs uppercase text-slate-500">
                        <tr><th className="py-3">Staff member</th><th>Email</th><th>Permissions</th><th>Status</th><th /></tr>
                      </thead>
                      <tbody>
                        {staff.map((member) => (
                          <tr key={member.id} className="border-b last:border-0">
                            <td className="py-3 font-semibold">{member.display_name}</td>
                            <td>{member.email}</td>
                            <td>
                              <div className="flex flex-wrap gap-x-3 gap-y-2">
                                {staffPermissions.map((permission) => (
                                  <label key={permission.value} className="flex items-center gap-1.5 text-xs">
                                    <input
                                      type="checkbox"
                                      checked={(permissionDrafts[member.id] ?? []).includes(permission.value)}
                                      onChange={() => toggleStaffPermission(member.id, permission.value)}
                                    />
                                    {permission.label}
                                  </label>
                                ))}
                              </div>
                              <button
                                type="button"
                                onClick={() => void saveStaffPermissions(member)}
                                className="mt-2 text-xs font-semibold text-amber-800 hover:underline"
                              >
                                Save access
                              </button>
                            </td>
                            <td>{member.is_active ? 'Active' : 'Inactive'}</td>
                            <td className="text-right">
                              <button
                                type="button"
                                onClick={() => void toggleStaff(member)}
                                className="font-semibold text-amber-800 hover:underline"
                              >
                                {member.is_active ? 'Deactivate' : 'Activate'}
                              </button>
                            </td>
                          </tr>
                        ))}
                        {staff.length === 0 && (
                          <tr><td colSpan={5} className="py-6 text-center text-slate-500">No staff accounts yet.</td></tr>
                        )}
                      </tbody>
                    </table>
                  </section>
                </section>
              )}

              {tab === 'audit' && audit && (
                <section className="rounded-2xl border border-slate-200 bg-white p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-bold">Audit log</h2>
                      <p className="mt-1 text-sm text-slate-500">
                        Administrative sign-ins and control changes · {audit.total} recorded events
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setError('')
                        setLoading(true)
                        void loadData()
                      }}
                      className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold"
                    >
                      Refresh
                    </button>
                  </div>
                  <AuditTable events={audit.events} />
                </section>
              )}

              {tab === 'keys' && (
                <section className="space-y-5">
                  <form onSubmit={createApiKey} className="rounded-2xl border border-slate-200 bg-white p-5">
                    <h2 className="text-lg font-bold">Create API key</h2>
                    <p className="mt-1 text-sm text-slate-500">
                      Keys are hashed at rest and shown only once. Revoke a key immediately if it is exposed.
                    </p>
                    <div className="mt-4 flex flex-wrap gap-3">
                      <input
                        aria-label="API key name"
                        value={keyName}
                        onChange={(event) => setKeyName(event.target.value)}
                        placeholder="Integration name"
                        required
                        maxLength={120}
                        className="min-w-64 flex-1 rounded-lg border border-slate-300 px-3 py-2.5"
                      />
                      <button
                        type="submit"
                        disabled={submitting}
                        className="rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
                      >
                        Create key
                      </button>
                    </div>
                    {oneTimeKey && (
                      <p role="status" className="mt-4 break-all rounded-lg border border-amber-300 bg-amber-50 p-4 font-mono text-sm">
                        {oneTimeKey}
                      </p>
                    )}
                  </form>
                  <section className="overflow-x-auto rounded-2xl border border-slate-200 bg-white p-5">
                    <h2 className="text-lg font-bold">API keys</h2>
                    <table className="mt-4 w-full min-w-[600px] text-left text-sm">
                      <thead className="border-b text-xs uppercase text-slate-500">
                        <tr><th className="py-3">Name</th><th>Prefix</th><th>Created</th><th>Status</th><th /></tr>
                      </thead>
                      <tbody>
                        {apiKeys.map((key) => (
                          <tr key={key.id} className="border-b last:border-0">
                            <td className="py-3 font-semibold">{key.name}</td>
                            <td className="font-mono">{key.key_prefix}…</td>
                            <td>{key.created_at}</td>
                            <td>{key.revoked_at ? 'Revoked' : 'Active'}</td>
                            <td className="text-right">
                              {!key.revoked_at && (
                                <button
                                  type="button"
                                  onClick={() => void revokeApiKey(key.id)}
                                  className="font-semibold text-red-700 hover:underline"
                                >
                                  Revoke
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                        {apiKeys.length === 0 && (
                          <tr><td colSpan={5} className="py-6 text-center text-slate-500">No API keys created.</td></tr>
                        )}
                      </tbody>
                    </table>
                    <p className="mt-4 text-xs leading-5 text-amber-900">
                      These keys are stored securely for future integrations; existing product, shipping, and payment APIs do not yet authenticate with them.
                    </p>
                  </section>
                </section>
              )}

              {tab === 'settings' && (
                <form onSubmit={saveCommission} className="max-w-2xl rounded-2xl border border-slate-200 bg-white p-5">
                  <h2 className="text-lg font-bold">Default seller commission</h2>
                  <p className="mt-1 text-sm leading-6 text-slate-500">
                    This stores a platform default. It does not update the preview commission calculator or seller payouts until those systems are connected to the setting.
                  </p>
                  <label htmlFor="commission-percent" className="mt-5 block text-sm font-semibold">
                    Commission percentage
                  </label>
                  <div className="mt-2 flex max-w-sm items-center gap-3">
                    <input
                      id="commission-percent"
                      type="number"
                      min="0"
                      max="100"
                      step="0.01"
                      value={commission}
                      onChange={(event) => setCommission(event.target.value)}
                      required
                      className="w-full rounded-lg border border-slate-300 px-3 py-2.5"
                    />
                    <span className="font-bold">%</span>
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="mt-5 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
                  >
                    Save commission
                  </button>
                </form>
              )}
            </>
          )}
        </section>
      </div>
    </main>
  )
}

function MetricsPanel({
  title,
  description,
  cards,
}: {
  title: string
  description: string
  cards: Array<{ label: string; value: string }>
}) {
  return (
    <section className="space-y-5">
      <header>
        <h2 className="text-xl font-bold">{title}</h2>
        <p className="mt-1 text-sm text-slate-600">{description}</p>
      </header>
      <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
        Live source not connected. These metrics are intentionally blank; connect the relevant commerce or app services to display real data.
      </p>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((card) => (
          <article key={card.label} className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-sm text-slate-500">{card.label}</p>
            <p className="mt-2 text-2xl font-bold">{card.value}</p>
            <p className="mt-1 text-xs text-slate-500">Unavailable until data source is connected</p>
          </article>
        ))}
      </div>
    </section>
  )
}

function formatCurrency(amount: number | null, currency: 'ETB' | 'USD'): string {
  if (amount === null) return '—'
  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(amount)
}

function formatCurrencyBreakdown(amounts: CurrencyMetrics): string {
  const etb = formatCurrency(amounts.ETB, 'ETB')
  const usd = formatCurrency(amounts.USD, 'USD')
  return etb === '—' && usd === '—' ? '—' : `${etb} · ${usd}`
}

function formatPercent(value: number | null): string {
  return value === null ? '—' : `${value.toFixed(1)}%`
}

function formatCount(value: number | null): string {
  return value === null ? '—' : new Intl.NumberFormat().format(value)
}

function formatLatency(value: number | null): string {
  return value === null ? '—' : `${value.toFixed(0)} ms`
}

function AuditTable({ events }: { events: ActivityEvent[] }) {
  return (
    <div className="mt-4 overflow-x-auto">
      <table className="w-full min-w-[600px] text-left text-sm">
        <thead className="border-b text-xs uppercase text-slate-500">
          <tr><th className="py-3">Action</th><th>Actor</th><th>Subject</th><th>Time (UTC)</th></tr>
        </thead>
        <tbody>
          {events.map((event) => (
            <tr key={event.id} className="border-b last:border-0">
              <td className="py-3 font-semibold">{event.action}</td>
              <td>{event.actor_name ?? 'System'}</td>
              <td>{[event.subject_type, event.subject_id].filter(Boolean).join(' · ') || '—'}</td>
              <td>{event.created_at}</td>
            </tr>
          ))}
          {events.length === 0 && (
            <tr><td colSpan={4} className="py-6 text-center text-slate-500">No audit events recorded.</td></tr>
          )}
        </tbody>
      </table>
    </div>
  )
}

export default AdminControlCenter
