import { useCallback, useEffect, useState } from 'react'
import { adminRequest } from '../../services/adminApi'

interface PlatformControls {
  escrowPolicy: {
    releaseTrigger: 'delivery_confirmed'
    releaseDelayHours: number
  }
  payoutPolicy: {
    manualReviewThresholds: { ETB: number; USD: number }
    dailyCaps: { ETB: number; USD: number }
  }
  featureFlags: {
    pinterestBoards: boolean
    liveSnaps: boolean
    voiceCalls: boolean
    videoCalls: boolean
  }
  moderationPolicy: {
    sensitivity: number
    blockUnsafeImages: boolean
    blockNudity: boolean
    blockSpam: boolean
  }
}

interface PaymentGateway {
  code: string
  name: string
  enabled: boolean
  environment: 'sandbox' | 'live'
  currencies: string[]
  apiKeyConfigured: boolean
  publicKeyConfigured: boolean
}

interface GatewayResponse {
  gateways: PaymentGateway[]
  secretEncryptionConfigured: boolean
}

interface GatewayCredentialDraft {
  apiKey: string
  publicKey: string
  clearCredentials: boolean
}

function AdminPlatformFinance() {
  const [controls, setControls] = useState<PlatformControls | null>(null)
  const [gateways, setGateways] = useState<PaymentGateway[]>([])
  const [secretEncryptionConfigured, setSecretEncryptionConfigured] = useState(false)
  const [credentialDrafts, setCredentialDrafts] = useState<Record<string, GatewayCredentialDraft>>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const loadData = useCallback(async () => {
    try {
      const [controlsResult, gatewaysResult] = await Promise.all([
        adminRequest<PlatformControls>('/admin/platform-controls.php'),
        adminRequest<GatewayResponse>('/admin/payment-gateways.php'),
      ])
      setControls(controlsResult)
      setGateways(gatewaysResult.gateways)
      setSecretEncryptionConfigured(gatewaysResult.secretEncryptionConfigured)
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Could not load platform controls.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void Promise.resolve().then(loadData)
  }, [loadData])

  function updateControls(update: (current: PlatformControls) => PlatformControls) {
    setControls((current) => current ? update(current) : current)
  }

  function updateGateway(code: string, update: Partial<PaymentGateway>) {
    setGateways((current) => current.map((gateway) =>
      gateway.code === code ? { ...gateway, ...update } : gateway,
    ))
  }

  function updateCredentialDraft(code: string, update: Partial<GatewayCredentialDraft>) {
    setCredentialDrafts((current) => ({
      ...current,
      [code]: {
        ...(current[code] ?? { apiKey: '', publicKey: '', clearCredentials: false }),
        ...update,
      },
    }))
  }

  async function saveControls() {
    if (!controls) return

    setSaving(true)
    setError('')
    setNotice('')
    try {
      const result = await adminRequest<PlatformControls>('/admin/platform-controls.php', {
        method: 'PUT',
        body: JSON.stringify(controls),
      })
      setControls(result)
      setNotice('Super-app and finance controls saved and audited.')
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Could not save platform controls.')
    } finally {
      setSaving(false)
    }
  }

  async function saveGateway(gateway: PaymentGateway) {
    const draft = credentialDrafts[gateway.code] ?? {
      apiKey: '',
      publicKey: '',
      clearCredentials: false,
    }
    setSaving(true)
    setError('')
    setNotice('')
    try {
      const result = await adminRequest<{ gateway: PaymentGateway }>(
        '/admin/payment-gateways.php',
        {
          method: 'PUT',
          body: JSON.stringify({
            gatewayCode: gateway.code,
            enabled: gateway.enabled,
            environment: gateway.environment,
            ...(draft.apiKey.trim() ? { apiKey: draft.apiKey.trim() } : {}),
            ...(draft.publicKey.trim() ? { publicKey: draft.publicKey.trim() } : {}),
            clearCredentials: draft.clearCredentials,
          }),
        },
      )
      updateGateway(gateway.code, result.gateway)
      setCredentialDrafts((current) => ({
        ...current,
        [gateway.code]: { apiKey: '', publicKey: '', clearCredentials: false },
      }))
      setNotice(`${gateway.name} settings saved. Credentials are never returned by the API.`)
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Could not save gateway settings.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <p role="status" className="rounded-2xl bg-white p-8">Loading super-app and finance controls…</p>
  }

  if (!controls) {
    return (
      <section className="rounded-2xl border border-red-200 bg-white p-5">
        <p role="alert" className="text-sm text-red-800">{error || 'Platform controls could not be loaded.'}</p>
        <button type="button" onClick={() => { setLoading(true); setError(''); void loadData() }} className="mt-3 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white">
          Retry
        </button>
      </section>
    )
  }

  return (
    <div className="space-y-5">
      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</p>}
      {notice && <p role="status" className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">{notice}</p>}
      <p className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
        These settings persist and are audited. This project does not yet include escrow/payout execution, payment-provider checkout adapters, Pinterest/live/call services, or an AI moderation pipeline, so the controls do not move funds or enforce social rules until those services are connected.
      </p>

      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="text-lg font-bold">Escrow release rule</h2>
        <p className="mt-1 text-sm leading-6 text-slate-600">
          Funds may be released only after delivery is confirmed. Configure the hold period after confirmation.
        </p>
        <div className="mt-4 flex flex-wrap items-end gap-3">
          <label className="text-sm font-semibold">
            Hold after delivery confirmation (hours)
            <input
              aria-label="Escrow hold hours after delivery"
              type="number"
              min="0"
              max="720"
              step="1"
              value={controls.escrowPolicy.releaseDelayHours}
              onChange={(event) => updateControls((current) => ({
                ...current,
                escrowPolicy: { ...current.escrowPolicy, releaseDelayHours: Number(event.target.value) },
              }))}
              className="mt-1 block w-56 rounded-lg border border-slate-300 px-3 py-2"
            />
          </label>
          <span className="rounded-lg bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-700">
            Release gate: delivery confirmed
          </span>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="text-lg font-bold">Bank and wallet payout policy</h2>
        <p className="mt-1 text-sm leading-6 text-slate-600">
          Withdrawals at or above the review threshold require manual approval. Daily caps apply per seller or wallet once the payout service enforces them.
        </p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[620px] text-left text-sm">
            <thead className="border-b text-xs uppercase text-slate-500">
              <tr><th className="py-3">Currency</th><th>Review at or above</th><th>Daily payout cap</th></tr>
            </thead>
            <tbody>
              {(['ETB', 'USD'] as const).map((currency) => (
                <tr key={currency} className="border-b last:border-0">
                  <th scope="row" className="py-3 font-semibold">{currency}</th>
                  <td className="py-2 pr-3">
                    <input
                      aria-label={`${currency} manual approval threshold`}
                      type="number"
                      min="0"
                      step="1"
                      value={controls.payoutPolicy.manualReviewThresholds[currency]}
                      onChange={(event) => updateControls((current) => ({
                        ...current,
                        payoutPolicy: {
                          ...current.payoutPolicy,
                          manualReviewThresholds: {
                            ...current.payoutPolicy.manualReviewThresholds,
                            [currency]: Number(event.target.value),
                          },
                        },
                      }))}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2"
                    />
                  </td>
                  <td className="py-2">
                    <input
                      aria-label={`${currency} daily payout cap`}
                      type="number"
                      min="1"
                      step="1"
                      value={controls.payoutPolicy.dailyCaps[currency]}
                      onChange={(event) => updateControls((current) => ({
                        ...current,
                        payoutPolicy: {
                          ...current.payoutPolicy,
                          dailyCaps: {
                            ...current.payoutPolicy.dailyCaps,
                            [currency]: Number(event.target.value),
                          },
                        },
                      }))}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="text-lg font-bold">Super-app feature kill switches</h2>
        <p className="mt-1 text-sm leading-6 text-slate-600">
          Disable a feature here when its social-app service is connected. Unconnected features default to off.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {([
            ['pinterestBoards', 'Pinterest boards'],
            ['liveSnaps', 'Live Snaps'],
            ['voiceCalls', 'Voice calls'],
            ['videoCalls', 'Video calls'],
          ] as const).map(([key, label]) => (
            <label key={key} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-4">
              <span className="font-semibold">{label}</span>
              <input
                type="checkbox"
                checked={controls.featureFlags[key]}
                onChange={(event) => updateControls((current) => ({
                  ...current,
                  featureFlags: { ...current.featureFlags, [key]: event.target.checked },
                }))}
                aria-label={`Enable ${label}`}
                className="h-5 w-5 accent-slate-900"
              />
            </label>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="text-lg font-bold">AI moderation rules</h2>
        <p className="mt-1 text-sm leading-6 text-slate-600">
          Sensitivity is a policy value from 0 (less sensitive) to 100 (more sensitive). Rules are stored here; automatic detection is not active until a moderation service consumes them.
        </p>
        <label className="mt-4 block max-w-xl text-sm font-semibold">
          Moderation sensitivity: {controls.moderationPolicy.sensitivity}
          <input
            type="range"
            min="0"
            max="100"
            step="1"
            value={controls.moderationPolicy.sensitivity}
            onChange={(event) => updateControls((current) => ({
              ...current,
              moderationPolicy: { ...current.moderationPolicy, sensitivity: Number(event.target.value) },
            }))}
            aria-label="AI moderation sensitivity"
            className="mt-2 block w-full accent-slate-900"
          />
        </label>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {([
            ['blockUnsafeImages', 'Block unsafe images'],
            ['blockNudity', 'Block nudity'],
            ['blockSpam', 'Block spam'],
          ] as const).map(([key, label]) => (
            <label key={key} className="flex items-center gap-2 rounded-xl border border-slate-200 p-3 text-sm font-semibold">
              <input
                type="checkbox"
                checked={controls.moderationPolicy[key]}
                onChange={(event) => updateControls((current) => ({
                  ...current,
                  moderationPolicy: { ...current.moderationPolicy, [key]: event.target.checked },
                }))}
                aria-label={label}
                className="h-4 w-4 accent-slate-900"
              />
              {label}
            </label>
          ))}
        </div>
      </section>

      <div className="flex justify-end">
        <button type="button" disabled={saving} onClick={() => void saveControls()} className="rounded-lg bg-slate-900 px-5 py-3 text-sm font-semibold text-white disabled:opacity-60">
          Save finance and super-app controls
        </button>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold">Payment gateways and credentials</h2>
            <p className="mt-1 text-sm leading-6 text-slate-600">
              Configure Telebirr, Chapa, CBE Birr, AfriPay, SantimPay, PayPal, and an international gateway.
            </p>
          </div>
          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${secretEncryptionConfigured ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-900'}`}>
            {secretEncryptionConfigured ? 'Encrypted secret storage ready' : 'Secret storage not configured'}
          </span>
        </div>
        <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm leading-6 text-amber-950">
          Gateway settings do not activate checkout: provider adapters, webhooks, and settlement handlers are not present in this project. Configure PAYMENT_SECRET_ENCRYPTION_KEY on the PHP server before saving credentials. Secrets are encrypted at rest and never displayed again.
        </p>
        <div className="mt-4 grid gap-4 xl:grid-cols-2">
          {gateways.map((gateway) => {
            const draft = credentialDrafts[gateway.code] ?? {
              apiKey: '',
              publicKey: '',
              clearCredentials: false,
            }
            return (
              <article key={gateway.code} className="rounded-xl border border-slate-200 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-bold">{gateway.name}</h3>
                    <p className="text-xs text-slate-500">Currencies: {gateway.currencies.join(', ')}</p>
                  </div>
                  <label className="flex items-center gap-2 text-sm font-semibold">
                    <input
                      type="checkbox"
                      checked={gateway.enabled}
                      onChange={(event) => updateGateway(gateway.code, { enabled: event.target.checked })}
                      aria-label={`Enable ${gateway.name}`}
                      className="h-4 w-4 accent-slate-900"
                    />
                    Enabled
                  </label>
                </div>
                <label className="mt-3 block text-sm font-semibold">
                  Environment
                  <select
                    value={gateway.environment}
                    onChange={(event) => updateGateway(gateway.code, { environment: event.target.value as PaymentGateway['environment'] })}
                    className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2"
                  >
                    <option value="sandbox">Sandbox</option>
                    <option value="live">Live</option>
                  </select>
                </label>
                <p className="mt-3 text-xs text-slate-500">
                  API key: {gateway.apiKeyConfigured ? 'Configured' : 'Not configured'} · Client/public key: {gateway.publicKeyConfigured ? 'Configured' : 'Not configured'}
                </p>
                <div className="mt-3 grid gap-3">
                  <input
                    type="password"
                    autoComplete="new-password"
                    value={draft.apiKey}
                    onChange={(event) => updateCredentialDraft(gateway.code, { apiKey: event.target.value, clearCredentials: false })}
                    placeholder="Add or replace API secret key"
                    aria-label={`${gateway.name} API secret key`}
                    disabled={!secretEncryptionConfigured}
                    maxLength={4096}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 disabled:bg-slate-100"
                  />
                  <input
                    type="password"
                    autoComplete="new-password"
                    value={draft.publicKey}
                    onChange={(event) => updateCredentialDraft(gateway.code, { publicKey: event.target.value, clearCredentials: false })}
                    placeholder="Add or replace client/public key (optional)"
                    aria-label={`${gateway.name} client or public key`}
                    disabled={!secretEncryptionConfigured}
                    maxLength={4096}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 disabled:bg-slate-100"
                  />
                </div>
                {(gateway.apiKeyConfigured || gateway.publicKeyConfigured) && (
                  <label className="mt-3 flex items-center gap-2 text-sm text-red-800">
                    <input
                      type="checkbox"
                      checked={draft.clearCredentials}
                      onChange={(event) => updateCredentialDraft(gateway.code, {
                        clearCredentials: event.target.checked,
                        apiKey: '',
                        publicKey: '',
                      })}
                    />
                    Clear saved credentials when saving
                  </label>
                )}
                <button type="button" disabled={saving} onClick={() => void saveGateway(gateway)} className="mt-4 rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold hover:bg-slate-50 disabled:opacity-60">
                  Save {gateway.name}
                </button>
              </article>
            )
          })}
          {gateways.length === 0 && <p className="text-sm text-slate-500">No gateway records were returned. Apply the platform-finance migration and retry.</p>}
        </div>
      </section>
    </div>
  )
}

export default AdminPlatformFinance
