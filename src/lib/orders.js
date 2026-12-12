// Order stages, labels and chip colours shared by the shop and the admin

export const STAGES = ['processing', 'confirmed', 'shipped', 'out_for_delivery', 'delivered']

export const STAGE_LABEL = {
  processing: 'Processing',
  confirmed: 'Confirmed',
  shipped: 'Shipped',
  out_for_delivery: 'Out for delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
}

export const CHIP = {
  processing: 'bg-[#FFF1D6] text-[#7A4B00]',
  confirmed: 'bg-[#EEE8F6] text-[#4B2E7A]',
  shipped: 'bg-[#E6EEF8] text-[#1F3F6B]',
  out_for_delivery: 'bg-[#F3E6DC] text-[#7A3A14]',
  delivered: 'bg-[#E5F0E7] text-ok',
  cancelled: 'bg-[#F1EFEB] text-[#4A453F]',
}

export const when = (d) =>
  new Date(d).toLocaleString('en-NG', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

export const day = (d) => new Date(d).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })
