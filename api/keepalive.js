// VELORA keep-alive
// Supabase pauses free projects after a week with no activity.
// Vercel runs this once a day (see "crons" in vercel.json) and makes one tiny
// read from the database, which counts as activity and keeps the project awake.
const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://kwlzdibcsbdvpylnbdoy.supabase.co'
const SUPABASE_KEY = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_gmzCpM0LDCBmkGvdRSAYuA_hARhUE0g'

export default async function handler(req, res) {
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/categories?select=id&limit=1`, {
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` },
    })
    res.status(r.ok ? 200 : 502).json({ ok: r.ok, status: r.status, at: new Date().toISOString() })
  } catch (err) {
    res.status(500).json({ ok: false, message: err.message })
  }
}
