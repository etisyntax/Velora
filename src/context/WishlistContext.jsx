import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from './AuthContext'

// The wishlist is saved in the database, so it follows the customer
// across devices. Row Level Security keeps each list private.
const WishlistContext = createContext(null)

export function WishlistProvider({ children }) {
  const { user } = useAuth()
  const [ids, setIds] = useState(new Set())
  const pending = useRef(new Set())

  useEffect(() => {
    if (!user) {
      setIds(new Set())
      return
    }
    supabase
      .from('wishlist_items')
      .select('product_id')
      .then(({ data }) => setIds(new Set((data || []).map((r) => r.product_id))))
  }, [user])

  // Returns false when the visitor needs to sign in first
  const toggle = useCallback(
    async (productId) => {
      if (!user) return false
      if (pending.current.has(productId)) return true // a change is already on its way
      pending.current.add(productId)
      try {
        if (ids.has(productId)) {
          setIds((s) => {
            const n = new Set(s)
            n.delete(productId)
            return n
          })
          await supabase.from('wishlist_items').delete().eq('product_id', productId)
        } else {
          setIds((s) => new Set(s).add(productId))
          await supabase.from('wishlist_items').insert({ user_id: user.id, product_id: productId })
        }
      } finally {
        pending.current.delete(productId)
      }
      return true
    },
    [user, ids]
  )

  return (
    <WishlistContext.Provider value={{ ids, count: ids.size, has: (id) => ids.has(id), toggle }}>
      {children}
    </WishlistContext.Provider>
  )
}

export const useWishlist = () => useContext(WishlistContext)
