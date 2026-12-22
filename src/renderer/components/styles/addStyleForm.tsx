import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '../ui/button';
import { Input, Textarea } from '../ui/input';

interface Props {
  onAdd: (appContext: string, instructions: string) => Promise<void>;
}

export default function AddStyleForm({ onAdd }: Props) {
  const [show, setShow] = useState(false);
  const [appContext, setAppContext] = useState('');
  const [instructions, setInstructions] = useState('');
  const [saving, setSaving] = useState(false);

  async function submit() {
    if (!appContext.trim() || !instructions.trim()) return;
    setSaving(true);
    try {
      await onAdd(appContext.trim(), instructions.trim());
      setAppContext('');
      setInstructions('');
      setShow(false);
    } finally {
      setSaving(false);
    }
  }

  if (!show) {
    return (
      <Button onClick={() => setShow(true)} variant="outline" size="sm" className="mb-7">
        <Plus aria-hidden="true" size={13} /> add a style
      </Button>
    );
  }

  return (
    <section className="mb-7 border-l-2 border-accent bg-surface px-5 py-4">
      <p className="mb-4 text-sm text-ink">how should this app sound?</p>
      <div className="space-y-4">
        <label className="block text-xs text-ink-faint">
          app
          <Input value={appContext} onChange={(e) => setAppContext(e.target.value)} placeholder="for example, mail" autoFocus className="mt-1" />
        </label>
        <label className="block text-xs text-ink-faint">
          a small note for the assistant
          <Textarea value={instructions} onChange={(e) => setInstructions(e.target.value)} placeholder="friendly, brief, and clear…" rows={3} className="mt-1" />
        </label>
      </div>
      <div className="mt-4 flex gap-3 text-xs">
        <Button onClick={submit} disabled={saving || !appContext.trim() || !instructions.trim()} size="sm">{saving ? 'saving…' : 'save style'}</Button>
        <Button onClick={() => setShow(false)} variant="quiet" size="sm">cancel</Button>
      </div>
    </section>
  );
}
