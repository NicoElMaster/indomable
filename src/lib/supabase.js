import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_KEY

export const hasCloud = Boolean(url && key)
export const supabase = hasCloud
  ? createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'indomable-auth' } })
  : null
export const VAPID_PUBLIC_KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY || ''
