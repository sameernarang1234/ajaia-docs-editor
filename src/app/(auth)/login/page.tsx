'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

import { createClient } from '@/lib/supabase/client';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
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
          <h1 className="font-serif text-2xl font-semibold text-foreground">Welcome back</h1>
          <p className="text-sm text-foreground/60">Sign in to keep writing.</p>
        </div>
        {error && <p className="rounded-lg bg-red-50 p-2.5 text-sm text-red-700">{error}</p>}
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
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-lg border border-foreground/15 px-3 py-2 outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/20"
          />
        </div>
        <button type="submit" disabled={busy} className="btn-primary w-full py-2.5 disabled:opacity-50">
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
        <p className="text-center text-sm text-foreground/60">
          No account? <Link href="/signup" className="link-accent">Sign up</Link>
        </p>
      </form>
    </div>
  );
}
