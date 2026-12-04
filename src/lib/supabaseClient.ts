import { createClient } from '@supabase/supabase-js'
import { SSO_STORAGE_KEY, ssoStorage } from './ssoStorage'
import { SUPABASE_ANON_KEY, SUPABASE_SCHEMA, SUPABASE_URL } from './supabaseConfig'

const env = import.meta.env
export const supabase = createClient(
  env.VITE_SUPABASE_URL || SUPABASE_URL,
  env.VITE_SUPABASE_ANON_KEY || SUPABASE_ANON_KEY,
  {
    db: { schema: env.VITE_SUPABASE_SCHEMA || SUPABASE_SCHEMA },
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      storageKey: SSO_STORAGE_KEY,
      storage: ssoStorage,
    },
  },
)
export const esquema = env.VITE_SUPABASE_SCHEMA || SUPABASE_SCHEMA
