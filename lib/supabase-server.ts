import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';

// Server-side Supabase client with service role key for admin operations
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || "https://ddhdxnkgxxdnpkdcekbi.supabase.co";
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

if (!supabaseServiceKey) {
  console.warn('SUPABASE_SERVICE_ROLE_KEY not found. Using anon key for server operations.');
}

// Use service role key if available, otherwise fall back to anon key
const supabaseKey = supabaseServiceKey || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRkaGR4bmtneHhkbnBrZGNla2JpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTIxMzU2NTUsImV4cCI6MjA2NzcxMTY1NX0.BOQeJEXlnnONeJv9SeZxgB3vUaGHuroF_e0FxLcv8_I";

export const supabaseServer = createClient<Database>(
  supabaseUrl,
  supabaseKey,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }
);

// Helper function to create an admin client with bypass RLS
export const supabaseAdmin = createClient<Database>(
  supabaseUrl,
  supabaseKey,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
    // When using service role key, we can bypass RLS
    db: {
      schema: 'public',
    },
  }
);