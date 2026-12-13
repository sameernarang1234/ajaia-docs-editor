'use client';

import { useRouter } from 'next/navigation';

import { createClient } from '@/lib/supabase/client';

export function SignOutButton() {
  const router = useRouter();

  return (
    <button
      onClick={async () => {
        const supabase = createClient();
        await supabase.auth.signOut();
        router.refresh();
        router.push('/login');
      }}
      className="text-sm font-medium text-foreground/50 transition hover:text-foreground"
    >
      Sign out
    </button>
  );
}
