import { supabase } from './supabase'

const PRODUCT_FIELDS = `
  id, name, slug, description, price, compare_at_price, gender, is_new, is_featured,
  low_stock_threshold, created_at,
  category:categories ( id, name, slug ),
  images:product_images ( url, sort_order ),
  variants:product_variants ( id, colour, colour_hex, size, stock )
`

// Row Level Security only returns active products to shoppers.
export async function fetchProducts() {
  const { data, error } = await supabase
    .from('products')
    .select(PRODUCT_FIELDS)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

export async function fetchProduct(slug) {
  const { data, error } = await supabase
    .from('products')
    .select(PRODUCT_FIELDS)
    .eq('slug', slug)
    .maybeSingle()
  if (error) throw error
  return data
}

export async function fetchCategories() {
  const { data, error } = await supabase.from('categories').select('id, name, slug').order('sort_order')
  if (error) throw error
  return data
}

export async function fetchReviews(productId) {
  const { data, error } = await supabase
    .from('reviews')
    .select('id, reviewer_name, rating, title, body, variant_label, created_at')
    .eq('product_id', productId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

export async function fetchVariantStock(ids) {
  if (!ids.length) return []
  const { data, error } = await supabase.from('product_variants').select('id, stock').in('id', ids)
  if (error) throw error
  return data
}

export async function fetchSetting(key) {
  const { data } = await supabase.from('site_settings').select('value').eq('key', key).maybeSingle()
  return data?.value ?? null
}

// Discount codes are private, so the database checks them for us.
export async function checkDiscount(code, subtotal) {
  const { data, error } = await supabase.rpc('check_discount', { p_code: code, p_subtotal: subtotal })
  if (error) throw error
  return data
}
