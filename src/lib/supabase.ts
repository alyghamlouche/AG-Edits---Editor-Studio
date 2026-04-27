import { createBrowserClient } from '@supabase/ssr'
import type { Database } from './database.types'

// Singleton browser client (client-side only)
let _client: ReturnType<typeof createBrowserClient<Database>> | null = null

export function getSupabase() {
  if (typeof window === 'undefined') {
    throw new Error('getSupabase() is browser-only. Use createServerSupabase() on the server.')
  }
  if (!_client) {
    _client = createBrowserClient<Database>(
      import.meta.env.VITE_SUPABASE_URL!,
      import.meta.env.VITE_SUPABASE_ANON_KEY!,
    )
  }
  return _client
}
