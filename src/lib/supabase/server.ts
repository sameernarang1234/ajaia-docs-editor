import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

// Used in Server Components, Route Handlers, and Server Actions — reads/writes
// the auth session via cookies so SSR pages know who's logged in.
export async function createClient() {
  const cookieStore = await cookies();

  // SUPABASE_URL (server-only, not inlined into the client bundle) lets this
  // run in a Docker container and reach Supabase at a different address than
  // the browser does (e.g. host.docker.internal vs. localhost), while still
  // falling back to the public URL for normal (non-containerized) dev.
  return createServerClient(
    process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookieOptions: { name: 'sb-auth-token' },
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // Called from a Server Component with no response to attach cookies
            // to — safe to ignore as long as middleware also refreshes the
            // session (it does, see src/middleware.ts).
          }
        },
      },
    },
  );
}
