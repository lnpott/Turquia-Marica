import { useState } from 'react'
import { Link } from 'react-router-dom'
import { User, LogOut } from 'lucide-react'
import { useCustomer } from '../contexts/CustomerContext'
import SectionHeading from '../components/ui/SectionHeading'

export default function AccountPage() {
  const { customer, saveCustomer, clearCustomer } = useCustomer()
  const [phone, setPhone] = useState(customer?.phone || '')
  const [name, setName] = useState(customer?.name || '')
  const [message, setMessage] = useState('')

  const handleSave = (e) => {
    e.preventDefault()
    const ok = saveCustomer({ phone, name })
    setMessage(ok ? 'Telefone salvo neste aparelho.' : 'Informe um telefone válido (mínimo 8 dígitos).')
  }

  return (
    <div className="mx-auto max-w-[640px] px-5 py-12 md:py-16">
      <SectionHeading
        eyebrow="Minha conta"
        title={customer ? 'Seus dados' : 'Entrar com telefone'}
        description="Usamos o telefone só neste aparelho para preencher o checkout e identificar seus pedidos. Sem senha e sem SMS."
      />

      {customer ? (
        <div className="mt-8 rounded-lg border border-outline-variant bg-surface-container-low p-6">
          <p className="font-bold text-on-surface">{customer.name || 'Cliente'}</p>
          <p className="mt-1 text-sm text-on-surface-variant">{customer.phone}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/checkout" className="rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary">
              Fazer pedido
            </Link>
            <button
              type="button"
              onClick={clearCustomer}
              className="inline-flex items-center gap-2 rounded-lg border border-outline-variant px-4 py-2.5 text-sm font-semibold text-on-surface-variant hover:text-error"
            >
              <LogOut className="h-4 w-4" />
              Sair
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSave} className="mt-8 space-y-4 rounded-lg border border-outline-variant bg-surface-container-low p-6">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-on-surface-variant">Nome (opcional)</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-outline-variant bg-surface px-4 py-2.5 text-sm"
              placeholder="Como podemos te chamar"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-on-surface-variant">WhatsApp / Telefone *</label>
            <input
              required
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-outline-variant bg-surface px-4 py-2.5 text-sm"
              placeholder="(21) 99999-9999"
            />
          </div>
          <button type="submit" className="w-full rounded-lg bg-primary py-3 text-sm font-semibold text-on-primary">
            Salvar telefone
          </button>
          {message && <p className="text-sm text-on-surface-variant">{message}</p>}
        </form>
      )}

      <p className="mt-6 text-xs text-on-surface-variant">
        Seus pedidos anteriores podem ser consultados no Admin da loja. Aqui o telefone só facilita o preenchimento.
      </p>
    </div>
  )
}
