/// <reference types="vite/client" />
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

function readEnv(viteValue: string | undefined, key: string): string {
  if (typeof viteValue === 'string' && viteValue.trim().length > 0) {
    return viteValue.trim();
  }
  const nodeEnv = (
    globalThis as unknown as { process?: { env?: Record<string, string | undefined> } }
  )?.process?.env;
  return (nodeEnv?.[key] ?? '').trim();
}

export function getSupabaseEnv(): { url: string; anonKey: string } {
  // Akses import.meta.env.VITE_* secara statis agar Vite melakukan static replacement saat build.
  return {
    url: readEnv(import.meta.env?.VITE_SUPABASE_URL, 'VITE_SUPABASE_URL'),
    anonKey: readEnv(
      import.meta.env?.VITE_SUPABASE_ANON_KEY,
      'VITE_SUPABASE_ANON_KEY',
    ),
  };
}

export function isSupabaseConfigured(): boolean {
  const { url, anonKey } = getSupabaseEnv();
  return Boolean(url && anonKey);
}

export function getTurnstileSiteKey(): string {
  return readEnv(
    import.meta.env?.VITE_TURNSTILE_SITE_KEY,
    'VITE_TURNSTILE_SITE_KEY',
  );
}

let cachedClient: SupabaseClient<Database> | null = null;

export function getSupabaseClient(): SupabaseClient<Database> | null {
  if (cachedClient) return cachedClient;
  const { url, anonKey } = getSupabaseEnv();
  if (!url || !anonKey) return null;

  cachedClient = createClient<Database>(url, anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
    },
  });
  return cachedClient;
}

export const STORAGE_BUCKETS = {
  PRODUCT_IMAGES: 'product-images',
  PAYMENT_PROOFS: 'payment-proofs',
} as const;
