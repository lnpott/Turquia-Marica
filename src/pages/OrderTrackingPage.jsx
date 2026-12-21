import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { PackageSearch, CheckCircle2, Circle, Loader2, AlertCircle, ArrowLeft } from 'lucide-react'
import SectionHeading from '../components/ui/SectionHeading'
import { formatCents } from '../lib/money'

function TimelineStep({ step, isLast }) {
  const isDone = step.state === 'done'
  const isCurrent = step.state === 'current'
  return (
    <li className="relative flex gap-3 pb-6 last:pb-0">
      {!isLast ? (
        <span
          className={`absolute left-[11px] top-6 h-[calc(100%-12px)] w-0.5 ${isDone ? 'bg-primary' : 'bg-outline-variant'}`}
          aria-hidden="true"
        />
      ) : null}
      <span
        className={`relative z-10 mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${
          isDone || isCurrent
            ? 'border-primary bg-primary text-on-primary'
            : 'border-outline-variant bg-surface text-on-surface-variant'
        }`}
      >
        {isDone ? <CheckCircle2 className="h-4 w-4" /> : isCurrent ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Circle className="h-3 w-3" />}
      </span>
      <div className="min-w-0 flex-1">
        <p className={`text-sm font-semibold ${isCurrent ? 'text-primary' : 'text-on-surface'}`}>{step.label}</p>
        {step.at ? (
          <p className="mt-0.5 text-xs text-on-surface-variant">
            {new Date(step.at).toLocaleString('pt-BR')}
          </p>
        ) : isCurrent ? (
          <p className="mt-0.5 text-xs text-on-surface-variant">Status atual</p>
        ) : null}
      </div>
    </li>
  )
}

export default function OrderTrackingPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const initialOrder = searchParams.get('pedido') || searchParams.get('orderNumber') || ''
  const [orderNumber, setOrderNumber] = useState(initialOrder)
  const [phone, setPhone] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)

  const canSubmit = useMemo(() => {
    const n = Number(orderNumber)
    const digits = String(phone).replace(/\D/g, '')
    return Number.isSafeInteger(n) && n >= 1 && digits.length >= 8 && !loading
  }, [orderNumber, phone, loading])

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!canSubmit) return
    setLoading(true)
    setError('')
    setResult(null)
    try {
      const params = new URLSearchParams({
        orderNumber: String(Number(orderNumber)),
        phone: String(phone).replace(/\D/g, ''),
      })
      const response = await fetch(`/api/track?${params.toString()}`, { cache: 'no-store' })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) {
        throw new Error(data.message || data.error || 'Não foi possível consultar o pedido.')
      }
      setResult(data)
      setSearchParams({ pedido: String(data.orderNumber) })
    } catch (err) {
      setError(err.message || 'Falha na consulta.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-[640px] px-5 py-12 md:px-margin-desktop md:py-16">
      <Link to="/" className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
        <ArrowLeft className="h-4 w-4" />
        Voltar ao início
      </Link>

      <SectionHeading
        eyebrow="Acompanhamento"
        title="Rastrear pedido"
        description="Consulte o andamento com o número do pedido e o mesmo telefone/WhatsApp informado no checkout."
      />

      <form onSubmit={handleSubmit} className="mt-8 space-y-4 rounded-lg border border-outline-variant bg-surface-container-low p-6">
        <div>
          <label htmlFor="orderNumber" className="block text-xs font-bold uppercase tracking-wider text-on-surface-variant">
            Número do pedido *
          </label>
          <input
            id="orderNumber"
            inputMode="numeric"
            required
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value.replace(/\D/g, '').slice(0, 10))}
            className="mt-1.5 w-full rounded-lg border border-outline-variant bg-surface px-4 py-2.5 text-sm focus:border-primary focus:outline-none"
            placeholder="Ex.: 42"
          />
        </div>
        <div>
          <label htmlFor="phone" className="block text-xs font-bold uppercase tracking-wider text-on-surface-variant">
            Telefone / WhatsApp do pedido *
          </label>
          <input
            id="phone"
            type="tel"
            required
            minLength={8}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-outline-variant bg-surface px-4 py-2.5 text-sm focus:border-primary focus:outline-none"
            placeholder="DDD + número"
          />
        </div>
        {error ? (
          <div role="alert" className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            {error}
          </div>
        ) : null}
        <button
          type="submit"
          disabled={!canSubmit}
          className="inline-flex w-full min-h-12 items-center justify-center gap-2 rounded-lg bg-primary px-6 py-3 font-label-bold text-on-primary hover:bg-primary-hover disabled:opacity-50"
        >
          <PackageSearch className="h-5 w-5" />
          {loading ? 'Consultando…' : 'Ver status da entrega'}
        </button>
      </form>

      {result ? (
        <section className="mt-8 rounded-lg border border-outline-variant bg-surface p-6 text-left">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-outline-variant pb-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-primary">Pedido #{result.orderNumber}</p>
              <h2 className="mt-1 text-lg font-bold text-on-surface">{result.statusLabel}</h2>
              {result.customerName ? (
                <p className="mt-1 text-sm text-on-surface-variant">{result.customerName}</p>
              ) : null}
            </div>
            {Number.isFinite(result.totalCents) ? (
              <p className="text-sm font-semibold text-on-surface">
                Total {formatCents(result.totalCents)}
              </p>
            ) : null}
          </div>

          <ol className="mt-6">
            {(result.timeline || []).map((step, index, arr) => (
              <TimelineStep key={step.key} step={step} isLast={index === arr.length - 1} />
            ))}
          </ol>

          {result.trackingNote ? (
            <p className="mt-4 text-xs text-on-surface-variant">{result.trackingNote}</p>
          ) : null}
        </section>
      ) : null}
    </div>
  )
}
