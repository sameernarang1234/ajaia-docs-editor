'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

export function CreateDocumentButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function handleClick() {
    setBusy(true);
    const res = await fetch('/api/documents', { method: 'POST' });
    const data = await res.json();
    if (res.ok) {
      // Leave busy=true: the component unmounts on navigation, so resetting
      // it here would just flash the button back to its idle label for one
      // frame before the route change takes effect.
      router.push(`/documents/${data.id}`);
    } else {
      setBusy(false);
    }
  }

  return (
    <button
      onClick={handleClick}
      disabled={busy}
      className="btn-primary px-4 py-2 text-sm disabled:opacity-50"
    >
      {busy ? 'Creating…' : '+ New document'}
    </button>
  );
}
