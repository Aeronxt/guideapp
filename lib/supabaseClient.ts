import { createClient } from '@supabase/supabase-js'
import type { Database } from '@/integrations/supabase/types'

const getRuntimeEnvValue = (...keys: string[]) => {
  for (const key of keys) {
    if (typeof process !== 'undefined' && process.env && process.env[key]) {
      return process.env[key]
    }

    if (typeof import.meta !== 'undefined' && (import.meta as any).env && (import.meta as any).env[key]) {
      return (import.meta as any).env[key]
    }
  }

  return undefined
}

// Function to safely get environment variables with fallbacks
const getSupabaseUrl = () => {
  const envUrl = getRuntimeEnvValue('VITE_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_URL')
  if (envUrl && envUrl.trim() && envUrl !== '') {
    return envUrl.trim()
  }
  return "https://ddhdxnkgxxdnpkdcekbi.supabase.co"
}

const getSupabaseAnonKey = () => {
  const envKey = getRuntimeEnvValue('VITE_SUPABASE_ANON_KEY', 'NEXT_PUBLIC_SUPABASE_ANON_KEY')
  if (envKey && envKey.trim() && envKey !== '') {
    return envKey.trim()
  }
  return "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRkaGR4bmtneHhkbnBrZGNla2JpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTIxMzU2NTUsImV4cCI6MjA2NzcxMTY1NX0.BOQeJEXlnnONeJv9SeZxgB3vUaGHuroF_e0FxLcv8_I"
}

const supabaseUrl = getSupabaseUrl();
const supabaseAnonKey = getSupabaseAnonKey();

// For client-side usage
// NOTE: This file is deprecated. Please use '@/integrations/supabase/client' instead.
// This file is kept for backward compatibility only.
export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
    storageKey: 'spensit-legacy-auth-token', // Different storage key to avoid conflicts
    storage: typeof window !== 'undefined' ? window.localStorage : undefined,
  }
}) 