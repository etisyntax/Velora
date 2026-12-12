// Shared store rules and helpers

export const FREE_DELIVERY_OVER = 100000
export const STANDARD_DELIVERY_FEE = 3500
export const EXPRESS_DELIVERY_FEE = 5000

export function naira(amount) {
  return '₦' + Number(amount || 0).toLocaleString('en-NG', { maximumFractionDigits: 0 })
}

const SIZE_ORDER = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL']

export function sortSizes(sizes) {
  return [...sizes].sort((a, b) => {
    const ia = SIZE_ORDER.indexOf(a)
    const ib = SIZE_ORDER.indexOf(b)
    if (ia !== -1 && ib !== -1) return ia - ib
    const na = parseFloat(a)
    const nb = parseFloat(b)
    if (!isNaN(na) && !isNaN(nb)) return na - nb
    return String(a).localeCompare(String(b))
  })
}

// Unique colours of a product, in the order they first appear
export function colourList(variants = []) {
  const seen = new Map()
  for (const v of variants) {
    if (!seen.has(v.colour)) seen.set(v.colour, { name: v.colour, hex: v.colour_hex || '#CFCAC2' })
  }
  return [...seen.values()]
}

export function totalStock(variants = []) {
  return variants.reduce((sum, v) => sum + (v.stock || 0), 0)
}

export function coverImage(product) {
  const imgs = [...(product?.images || [])].sort((a, b) => a.sort_order - b.sort_order)
  return imgs[0]?.url || null
}

export function deliveryFee(subtotal, method = 'standard', freeShippingCode = false) {
  if (method === 'express') return EXPRESS_DELIVERY_FEE
  if (freeShippingCode || subtotal >= FREE_DELIVERY_OVER) return 0
  return STANDARD_DELIVERY_FEE
}
