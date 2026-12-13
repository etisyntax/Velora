// VELORA: verify-payment
// Runs on Supabase's servers. It asks Paystack directly whether a payment
// really succeeded (using the secret key, which never reaches the browser),
// then marks the order as paid.
import { createClient } from 'npm:@supabase/supabase-js@2'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })

  try {
    const { reference } = await req.json()
    if (!reference || typeof reference !== 'string') return json({ ok: false, message: 'Missing payment reference' }, 400)

    const secret = Deno.env.get('PAYSTACK_SECRET_KEY')
    if (!secret) return json({ ok: false, message: 'Payments are not configured yet' }, 500)

    const res = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
      headers: { Authorization: `Bearer ${secret}` },
    })
    const paystack = await res.json()

    if (!paystack.status || paystack.data?.status !== 'success' || paystack.data?.currency !== 'NGN') {
      return json({ ok: false, message: 'Payment was not successful' }, 400)
    }

    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
    const { data, error } = await admin.rpc('mark_order_paid', {
      p_reference: reference,
      p_amount_kobo: paystack.data.amount,
    })
    if (error) throw error

    return json(data, data?.ok ? 200 : 400)
  } catch (err) {
    return json({ ok: false, message: err instanceof Error ? err.message : 'Something went wrong' }, 500)
  }
})
