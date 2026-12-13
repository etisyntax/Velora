// Paystack inline checkout. The public key is meant to be in frontend code;
// the secret key lives only in the Supabase server function.
export const PAYSTACK_PUBLIC_KEY =
  import.meta.env.VITE_PAYSTACK_PUBLIC_KEY || 'pk_test_52fd9b41dbe0be7298420e198c4d71c3afe2ff79'

export const IS_TEST_MODE = PAYSTACK_PUBLIC_KEY.startsWith('pk_test_')

let loading = null

function loadScript() {
  if (window.PaystackPop) return Promise.resolve()
  if (!loading) {
    loading = new Promise((resolve, reject) => {
      const s = document.createElement('script')
      s.src = 'https://js.paystack.co/v2/inline.js'
      s.onload = resolve
      s.onerror = () => {
        loading = null
        reject(new Error('Could not load Paystack. Check your connection and try again.'))
      }
      document.head.appendChild(s)
    })
  }
  return loading
}

// Opens the Paystack payment window and resolves with what happened
export async function payWithPaystack({ email, amount, reference, orderNumber }) {
  await loadScript()
  return new Promise((resolve) => {
    const popup = new window.PaystackPop()
    popup.newTransaction({
      key: PAYSTACK_PUBLIC_KEY,
      email,
      amount: Math.round(amount * 100), // Paystack counts in kobo
      currency: 'NGN',
      reference,
      metadata: { order_number: orderNumber },
      onSuccess: (tx) => resolve({ status: 'success', reference: tx?.reference || reference }),
      onCancel: () => resolve({ status: 'cancelled' }),
      onError: (err) => resolve({ status: 'error', message: err?.message || 'Payment could not start' }),
    })
  })
}
