import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Collegamento a Supabase. L'indirizzo e la chiave pubblica (publishable) stanno nelle
 * variabili d'ambiente di Vercel: NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.
 * La chiave pubblica può stare nel browser: chi può scrivere lo decidono le regole del database.
 * Se le variabili mancano, il sito funziona lo stesso con il file public/data/artworks.json.
 */
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

let client: SupabaseClient | null = null;

export function supabase(): SupabaseClient | null {
  if (!url || !key) return null;
  if (!client) client = createClient(url, key);
  return client;
}

export const FILE_LIMITS = {
  /** Foto: fino a 5 MB (lo Studio le rimpicciolisce prima di caricarle). */
  images: 5 * 1024 * 1024,
  /** Modelli 3D .glb: fino a 20 MB. Per il telefono conviene restare sotto i 5 MB. */
  models: 20 * 1024 * 1024,
};
