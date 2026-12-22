import { useState } from 'react';
import { ArrowRight, Plus } from 'lucide-react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';

interface Props {
  onAdd: (word: string, transformedWord: string) => Promise<void>;
}

export default function AddEntryForm({ onAdd }: Props) {
  const [word, setWord] = useState('');
  const [transformed, setTransformed] = useState('');
  const [saving, setSaving] = useState(false);

  async function submit() {
    if (!word.trim() || !transformed.trim()) return;
    setSaving(true);
    try {
      await onAdd(word.trim(), transformed.trim());
      setWord('');
      setTransformed('');
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="mb-7 flex flex-wrap items-end gap-x-4 gap-y-3 border-y border-border bg-surface px-5 py-4">
      <label className="min-w-[170px] flex-1 text-xs text-ink-faint">
        heard as
        <Input value={word} onChange={(e) => setWord(e.target.value)} placeholder="word" aria-label="word the assistant hears" className="mt-1 text-sm" />
      </label>
      <ArrowRight aria-hidden="true" size={16} className="mb-2 text-trace" />
      <label className="min-w-[170px] flex-1 text-xs text-ink-faint">
        arrives as
        <Input value={transformed} onChange={(e) => setTransformed(e.target.value)} placeholder="becomes" aria-label="word the assistant writes" className="mt-1 text-sm" />
      </label>
      <Button onClick={submit} disabled={saving || !word.trim() || !transformed.trim()} size="sm">
        <Plus aria-hidden="true" size={13} />
        {saving ? 'adding…' : 'add word'}
      </Button>
    </section>
  );
}
