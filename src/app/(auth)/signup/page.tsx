'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

import { createClient } from '@/lib/supabase/client';

export default function SignupPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const supabase = createClient();
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { display_name: displayName || email.split('@')[0] } },
    });
    setBusy(false);
    if (error) {
      setError(error.message);
      return;
    }
    router.refresh();
    router.push('/documents');
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <form onSubmit={handleSubmit} className="ui-card w-full max-w-sm space-y-5 p-8">
        <div className="space-y-1 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-accent-soft text-lg font-serif font-semibold text-accent-dark">
            D
          </div>
          <h1 className="font-serif text-2xl font-semibold text-foreground">Create an account</h1>
          <p className="text-sm text-foreground/60">Start writing in a minute.</p>
        </div>
        {error && <p className="rounded-lg bg-red-50 p-2.5 text-sm text-red-700">{error}</p>}
        <div>
          <label className="block text-sm font-medium text-foreground/80">Name</label>
          <input
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="mt-1 w-full rounded-lg border border-foreground/15 px-3 py-2 outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/20"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-foreground/80">Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full rounded-lg border border-foreground/15 px-3 py-2 outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/20"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-foreground/80">Password</label>
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-lg border border-foreground/15 px-3 py-2 outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/20"
          />
        </div>
        <button type="submit" disabled={busy} className="btn-primary w-full py-2.5 disabled:opacity-50">
          {busy ? 'Creating…' : 'Sign up'}
        </button>
        <p className="text-center text-sm text-foreground/60">
          Already have an account? <Link href="/login" className="link-accent">Sign in</Link>
        </p>
      </form>
    </div>
  );
}
