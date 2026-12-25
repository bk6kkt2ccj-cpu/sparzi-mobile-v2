import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export const SUPABASE_PROJECT_URL = (
  process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://xmgtvxfbkjvwvbkvlhch.supabase.co'
).replace(/\/+$/, '');

const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';

let cachedClient: SupabaseClient | null = null;

/**
 * Returns true only when both the Supabase Project URL and anon public key
 * have been provided at build time.
 * Never place a Supabase `service_role` key in client code.
 */
export function isSupabaseConfigured(): boolean {
  return Boolean(SUPABASE_PROJECT_URL && SUPABASE_ANON_KEY);
}

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (!cachedClient) {
    cachedClient = createClient(SUPABASE_PROJECT_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }
  return cachedClient;
}
