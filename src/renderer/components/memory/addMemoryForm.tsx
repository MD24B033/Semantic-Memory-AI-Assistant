// Capture a memory explicitly supplied by the user.
import { useState } from 'react';
import { Plus } from 'lucide-react';
import type { MemoryUseCase } from '../../../shared/types';
import { Button } from '../ui/button';
import { Input, Textarea } from '../ui/input';

const USE_CASES: MemoryUseCase[] = ['global', 'dictation', 'mail', 'personal_chat', 'code'];

interface Props {
  /** singular label, e.g. "preference" */
  typeLabel: string;
  onAdd: (input: { content: string; subject: string | null; useCase: MemoryUseCase }) => Promise<void>;
}

export default function AddMemoryForm({ typeLabel, onAdd }: Props) {
  const [show, setShow] = useState(false);
  const [content, setContent] = useState('');
  const [subject, setSubject] = useState('');
  const [useCase, setUseCase] = useState<MemoryUseCase>('global');
  const [saving, setSaving] = useState(false);

  async function submit() {
    if (!content.trim()) return;
    setSaving(true);
    try {
      await onAdd({ content: content.trim(), subject: subject.trim() || null, useCase });
      setContent('');
      setSubject('');
      setUseCase('global');
      setShow(false);
    } finally {
      setSaving(false);
    }
  }

  if (!show) {
    return (
      <Button
        onClick={() => setShow(true)}
        variant="outline"
        size="sm"
        className="mb-6"
      >
        <Plus aria-hidden="true" size={13} /> add {typeLabel}
      </Button>
    );
  }

  return (
    <section className="mb-7 border-l-2 border-accent bg-surface px-5 py-4">
      <p className="mb-4 text-sm text-ink">a new {typeLabel} to keep</p>
      <Textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder={`describe the ${typeLabel}…`}
        rows={2}
        autoFocus
        className="border-border-strong px-3 py-2"
      />
      <div className="flex flex-wrap items-center gap-2">
        <Input
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="subject (optional)"
          className="w-auto min-w-40 text-xs"
        />
        <select
          value={useCase}
          onChange={(e) => setUseCase(e.target.value as MemoryUseCase)}
          className="border-b border-border bg-transparent px-0 py-2 text-xs text-ink outline-none focus:border-accent"
        >
          {USE_CASES.map((uc) => (
            <option key={uc} value={uc}>
              {uc}
            </option>
          ))}
        </select>
        <div className="ml-auto flex gap-2 text-xs">
          <Button
            onClick={submit}
            disabled={saving || !content.trim()}
            size="sm"
          >
            {saving ? 'adding…' : 'add'}
          </Button>
          <Button onClick={() => setShow(false)} variant="quiet" size="sm">
            cancel
          </Button>
        </div>
      </div>
    </section>
  );
}
