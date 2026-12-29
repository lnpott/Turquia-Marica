import { createContext, useContext, useEffect, useState } from 'react'

const STORAGE_KEY = 'turquia:customer'

const CustomerContext = createContext(null)

export function CustomerProvider({ children }) {
  const [customer, setCustomer] = useState(null)

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) setCustomer(JSON.parse(raw))
    } catch {
      // ignore
    }
  }, [])

  const saveCustomer = (data) => {
    const next = {
      phone: (data.phone || '').replace(/\D/g, ''),
      name: (data.name || '').trim(),
    }
    if (next.phone.length < 8) return false
    setCustomer(next)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    } catch {
      // ignore
    }
    return true
  }

  const clearCustomer = () => {
    setCustomer(null)
    try {
      localStorage.removeItem(STORAGE_KEY)
    } catch {
      // ignore
    }
  }

  return (
    <CustomerContext.Provider value={{ customer, saveCustomer, clearCustomer }}>
      {children}
    </CustomerContext.Provider>
  )
}

export function useCustomer() {
  const ctx = useContext(CustomerContext)
  if (!ctx) throw new Error('useCustomer must be used inside CustomerProvider')
  return ctx
}
