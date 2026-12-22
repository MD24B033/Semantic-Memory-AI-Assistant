import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '../ui/button';
import { Input, Textarea } from '../ui/input';

interface Props {
  onAdd: (phrase: string, expansion: string) => Promise<void>;
}

export default function AddShortcutForm({ onAdd }: Props) {
  const [phrase, setPhrase] = useState('');
  const [expansion, setExpansion] = useState('');
  const [saving, setSaving] = useState(false);

  async function submit() {
    if (!phrase.trim() || !expansion.trim()) return;
    setSaving(true);
    try {
      await onAdd(phrase.trim(), expansion.trim());
      setPhrase('');
      setExpansion('');
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="mb-7 border-y border-border bg-surface px-5 py-4">
      <div className="flex flex-wrap items-end gap-4">
        <label className="min-w-[180px] flex-1 text-xs text-ink-faint">
          when you say
          <Input value={phrase} onChange={(e) => setPhrase(e.target.value)} placeholder="my address" className="mt-1" />
        </label>
        <label className="min-w-[180px] flex-1 text-xs text-ink-faint">
          the assistant writes
          <Textarea value={expansion} onChange={(e) => setExpansion(e.target.value)} placeholder="the longer thought…" rows={2} className="mt-1" />
        </label>
        <Button onClick={submit} disabled={saving || !phrase.trim() || !expansion.trim()} size="sm">
          <Plus aria-hidden="true" size={13} /> {saving ? 'adding…' : 'add shortcut'}
        </Button>
      </div>
    </section>
  );
}
