import { createBrowserClient } from '@supabase/ssr';

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    // @supabase/ssr derives the session cookie's name from the Supabase URL's
    // host by default. The server (inside Docker) and the browser (on the
    // host) reach Supabase through different hostnames, which would give the
    // auth cookie two different names and break session lookup — fixing the
    // name here and in server.ts/middleware.ts keeps them in sync.
    { cookieOptions: { name: 'sb-auth-token' } },
  );
}
