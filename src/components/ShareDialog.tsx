'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

interface Share {
  id: string;
  can_edit: boolean;
  shared_with_id: string;
  profiles: { email: string; display_name: string } | null;
}

export function ShareDialog({ documentId, shares }: { documentId: string; shares: Share[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [canEdit, setCanEdit] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleClickOutside(e: MouseEvent) {
      if (dialogRef.current && !dialogRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  async function handleShare(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/documents/${documentId}/share`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, canEdit }),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) {
      setError(data.error);
      return;
    }
    setEmail('');
    setOpen(false);
    router.refresh();
  }

  async function handleRevoke(shareId: string) {
    await fetch(`/api/documents/${documentId}/share`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ shareId }),
    });
    router.refresh();
  }

  return (
    <div className="relative" ref={dialogRef}>
      <button onClick={() => setOpen((v) => !v)} className="btn-secondary px-4 py-2 text-sm">
        Share
      </button>
      {open && (
        <div className="ui-card absolute right-0 z-10 mt-2 w-80 p-4">
          <form onSubmit={handleShare} className="mb-3 space-y-2.5">
            <input
              type="email"
              placeholder="Collaborator's email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-foreground/15 px-3 py-2 text-sm outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/20"
            />
            <label className="flex items-center gap-2 text-sm text-foreground/60">
              <input type="checkbox" checked={canEdit} onChange={(e) => setCanEdit(e.target.checked)} className="accent-accent" />
              Can edit (otherwise view-only)
            </label>
            {error && <p className="text-xs text-red-600">{error}</p>}
            <button type="submit" disabled={busy} className="btn-primary w-full py-2 text-sm disabled:opacity-50">
              {busy ? 'Sharing…' : 'Share'}
            </button>
          </form>

          {shares.length > 0 && (
            <div>
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-foreground/35">Shared with</p>
              <ul className="space-y-1.5">
                {shares.map((s) => (
                  <li key={s.id} className="flex items-center justify-between text-sm">
                    <span>
                      {s.profiles?.display_name ?? s.profiles?.email}{' '}
                      <span className="text-xs text-foreground/40">({s.can_edit ? 'edit' : 'view'})</span>
                    </span>
                    <button onClick={() => handleRevoke(s.id)} className="text-xs text-red-600 hover:underline">
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
