import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

/** false bila .env belum diisi (atau masih berisi nilai contoh). */
export const isConfigured = Boolean(
  url && key && url.startsWith('http') && !url.includes('xxxxxxxx') && !key.endsWith('...')
)

export const supabase = isConfigured ? createClient(url, key) : null
