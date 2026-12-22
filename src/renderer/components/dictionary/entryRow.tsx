// Edit a spoken term and its preferred written form.
import { useState } from 'react';
import { ArrowRight, Pencil, Trash2 } from 'lucide-react';
import type { DictionaryEntry } from '../../../shared/types';
import { Button } from '../ui/button';
import { Input } from '../ui/input';

interface Props {
  entry: DictionaryEntry;
  onSave: (word: string, transformedWord: string) => Promise<void>;
  onDelete: (word: string) => Promise<void>;
}

export default function EntryRow({ entry, onSave, onDelete }: Props) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(entry.transformedWord);

  async function save() {
    await onSave(entry.word, draft);
    setEditing(false);
  }

  return (
    <li className="flex items-center justify-between gap-5 border-b border-border py-4">
      <div className="flex min-w-0 items-center gap-3 text-sm">
        <span className="text-ink-dim">{entry.word}</span>
        <ArrowRight aria-hidden="true" size={15} className="shrink-0 text-trace" />
        {editing ? (
          <Input value={draft} onChange={(e) => setDraft(e.target.value)} autoFocus className="min-w-[120px] py-1 text-sm" />
        ) : (
          <span className="text-ink">{entry.transformedWord}</span>
        )}
      </div>
      <div className="flex shrink-0 gap-3 text-xs">
        {editing ? (
          <>
            <Button onClick={save} variant="quiet" size="sm">save</Button>
            <Button onClick={() => setEditing(false)} variant="quiet" size="sm">cancel</Button>
          </>
        ) : (
          <>
            <Button onClick={() => { setDraft(entry.transformedWord); setEditing(true); }} variant="quiet" size="sm">
              <Pencil aria-hidden="true" size={13} /> edit
            </Button>
            <Button onClick={() => onDelete(entry.word)} variant="danger" size="sm">
              <Trash2 aria-hidden="true" size={13} /> delete
            </Button>
          </>
        )}
      </div>
    </li>
  );
}
