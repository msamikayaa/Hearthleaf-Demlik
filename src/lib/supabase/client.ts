import { createClient, type SupabaseClient } from '@supabase/supabase-js';

import { storage } from '@/lib/storage/mmkv';

let client: SupabaseClient | null = null;

/**
 * Lazily creates the Supabase client. Returns null when the backend is not
 * configured, so the game keeps working fully offline.
 */
export function getSupabase(): SupabaseClient | null {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;
  if (!client) {
    client = createClient(url, anonKey, {
      auth: {
        storage: {
          getItem: (k) => storage.getString(`sb:${k}`) ?? null,
          setItem: (k, v) => storage.set(`sb:${k}`, v),
          removeItem: (k) => {
            storage.remove(`sb:${k}`);
          },
        },
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    });
  }
  return client;
}
