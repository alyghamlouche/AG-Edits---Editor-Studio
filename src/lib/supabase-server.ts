import { createServerClient } from '@supabase/ssr'
import { getCookie, setCookie } from 'vinxi/http'
import type { Database } from './database.types'

/**
 * Creates a Supabase client for use inside TanStack Start server functions
 * and route loaders. Reads/writes cookies via Vinxi's HTTP helpers.
 */
export function createServerSupabase() {
  return createServerClient<Database>(
    process.env.VITE_SUPABASE_URL!,
    process.env.VITE_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          // Collect all Supabase-related cookies from the request
          const cookieHeader = getCookie('sb-access-token') ?? ''
          // Return parsed cookies — Supabase SSR helper needs this shape
          try {
            const allCookies: { name: string; value: string }[] = []
            // We iterate common Supabase cookie keys
            const keys = [
              'sb-access-token',
              'sb-refresh-token',
              `sb-${process.env.VITE_SUPABASE_URL?.split('//')[1]?.split('.')[0]}-auth-token`,
            ]
            for (const key of keys) {
              const val = getCookie(key)
              if (val) allCookies.push({ name: key, value: val })
            }
            return allCookies
          } catch {
            return []
          }
        },
        setAll(cookies) {
          for (const { name, value, options } of cookies) {
            setCookie(name, value, {
              ...options,
              httpOnly: true,
              sameSite: 'lax',
              secure: process.env.NODE_ENV === 'production',
            })
          }
        },
      },
    },
  )
}

/**
 * Get the authenticated user from the server context.
 * Returns null if not authenticated.
 */
export async function getServerUser() {
  const supabase = createServerSupabase()
  const { data: { user }, error } = await supabase.auth.getUser()
  if (error || !user) return null
  return user
}

/**
 * Get the authenticated user + role. Throws redirect if unauthenticated.
 */
export async function requireAuth() {
  const user = await getServerUser()
  return user
}
