import { createContext, useContext, useEffect, useMemo, useState } from 'react'

// The bag lives in the browser (localStorage) so guests can shop too.
// Prices and stock are always checked again by the database at checkout.
const CartContext = createContext(null)
const KEY = 'velora-bag'

function load() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || { items: [], code: null }
  } catch {
    return { items: [], code: null }
  }
}

export function CartProvider({ children }) {
  const [state, setState] = useState(load)
  const [drawerOpen, setDrawerOpen] = useState(false)

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state))
    } catch {
      /* storage can be blocked, the bag still works for this visit */
    }
  }, [state])

  const api = useMemo(() => {
    const items = state.items
    const count = items.reduce((n, i) => n + i.quantity, 0)
    const subtotal = items.reduce((n, i) => n + i.price * i.quantity, 0)

    return {
      items,
      count,
      subtotal,
      code: state.code,
      drawerOpen,
      openDrawer: () => setDrawerOpen(true),
      closeDrawer: () => setDrawerOpen(false),
      add(item, quantity = 1) {
        setState((s) => {
          const found = s.items.find((i) => i.variantId === item.variantId)
          const next = found
            ? s.items.map((i) =>
                i.variantId === item.variantId
                  ? { ...i, quantity: Math.min(i.quantity + quantity, item.stock) }
                  : i
              )
            : [...s.items, { ...item, quantity: Math.min(quantity, item.stock) }]
          return { ...s, items: next }
        })
      },
      setQuantity(variantId, quantity) {
        setState((s) => ({
          ...s,
          items: s.items
            .map((i) => (i.variantId === variantId ? { ...i, quantity: Math.min(quantity, i.stock) } : i))
            .filter((i) => i.quantity > 0),
        }))
      },
      remove(variantId) {
        setState((s) => ({ ...s, items: s.items.filter((i) => i.variantId !== variantId) }))
      },
      // Refresh stock numbers from the database and clamp quantities
      syncStock(rows) {
        const map = new Map(rows.map((r) => [r.id, r.stock]))
        setState((s) => ({
          ...s,
          items: s.items.map((i) => {
            if (!map.has(i.variantId)) return { ...i, stock: 0 }
            const stock = map.get(i.variantId)
            return { ...i, stock, quantity: Math.min(i.quantity, Math.max(stock, 0)) || i.quantity }
          }),
        }))
      },
      setCode(code) {
        setState((s) => ({ ...s, code }))
      },
      clear() {
        setState({ items: [], code: null })
      },
    }
  }, [state, drawerOpen])

  return <CartContext.Provider value={api}>{children}</CartContext.Provider>
}

export const useCart = () => useContext(CartContext)
