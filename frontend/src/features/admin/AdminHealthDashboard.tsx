import { useCallback, useEffect, useState } from 'react'
import { adminRequest } from '../../services/adminApi'

interface HealthResponse {
  status: 'healthy' | 'degraded'
  checks: {
    api: string
    database: string
    adminSchema: string
  }
  phpVersion: string
  checkedAt: string
}

function AdminHealthDashboard() {
  const [health, setHealth] = useState<HealthResponse | null>(null)
  const [latencyMs, setLatencyMs] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const checkHealth = useCallback(async () => {
    const startedAt = performance.now()
    try {
      const result = await adminRequest<HealthResponse>('/admin/health.php')
      setHealth(result)
      setLatencyMs(Math.round(performance.now() - startedAt))
      setError('')
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Health check failed.')
      setHealth(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void Promise.resolve().then(checkHealth)
    const intervalId = window.setInterval(() => void checkHealth(), 30000)
    return () => window.clearInterval(intervalId)
  }, [checkHealth])

  const checks = health
    ? [
        ['Admin API', health.checks.api],
        ['Database', health.checks.database],
        ['Admin schema', health.checks.adminSchema],
        ['PHP runtime', `PHP ${health.phpVersion}`],
        ['Browser-to-API round trip', latencyMs === null ? '—' : `${latencyMs} ms`],
      ]
    : []

  return (
    <section className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">System health</h2>
          <p className="mt-1 text-sm text-slate-600">Admin API, database connectivity, schema readiness, and browser request latency.</p>
        </div>
        <button
          type="button"
          disabled={loading}
          onClick={() => {
            setLoading(true)
            void checkHealth()
          }}
          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold disabled:opacity-60"
        >
          Check now
        </button>
      </header>

      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</p>}
      {loading && <p role="status" className="rounded-xl bg-white p-5 text-sm">Checking services…</p>}

      {health && (
        <>
          <p role="status" className={`rounded-xl p-4 text-sm font-semibold ${health.status === 'healthy' ? 'bg-emerald-50 text-emerald-900' : 'bg-amber-50 text-amber-950'}`}>
            Overall status: {health.status}. Auto-checks every 30 seconds; last checked {new Date(health.checkedAt).toLocaleString()}.
          </p>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {checks.map(([label, value]) => (
              <article key={label} className="rounded-2xl border border-slate-200 bg-white p-5">
                <p className="text-sm text-slate-500">{label}</p>
                <p className="mt-2 text-xl font-bold capitalize">{value}</p>
              </article>
            ))}
          </div>
          <p className="text-xs leading-5 text-slate-500">
            This checks only this storefront backend and its database. Payment gateways, shipping providers, seller services, and social-app servers need their own integrations before they can be health-checked here.
          </p>
        </>
      )}
    </section>
  )
}

export default AdminHealthDashboard
