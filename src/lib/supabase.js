import { createClient } from '@supabase/supabase-js'

// The publishable key is meant to live in frontend code. Row Level Security
// in the database decides what each visitor can read or change.
// Values in .env (VITE_...) override these defaults.
const url = import.meta.env.VITE_SUPABASE_URL || 'https://kwlzdibcsbdvpylnbdoy.supabase.co'
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_gmzCpM0LDCBmkGvdRSAYuA_hARhUE0g'

export const supabase = createClient(url, key)
