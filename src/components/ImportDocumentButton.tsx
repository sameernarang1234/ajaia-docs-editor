'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

export function ImportDocumentButton() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setError(null);

    const form = new FormData();
    form.append('file', file);

    const res = await fetch('/api/documents/import', { method: 'POST', body: form });
    const data = await res.json();
    if (!res.ok) {
      setBusy(false);
      setError(data.error ?? 'Import failed');
      return;
    }
    // Leave busy=true here too — see CreateDocumentButton for why.
    router.push(`/documents/${data.id}`);
  }

  return (
    <div className="inline-flex flex-col items-end">
      <button
        onClick={() => inputRef.current?.click()}
        disabled={busy}
        className="btn-secondary px-4 py-2 text-sm disabled:opacity-50"
        title="Supported: .txt, .md"
      >
        {busy ? 'Importing…' : 'Import .txt/.md'}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept=".txt,.md,text/plain,text/markdown"
        className="hidden"
        onChange={handleChange}
      />
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}
