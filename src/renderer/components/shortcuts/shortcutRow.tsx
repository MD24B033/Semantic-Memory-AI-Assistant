// Manage a trigger phrase and its expansion.
import { useState } from 'react';
import { Pencil, Quote, Trash2 } from 'lucide-react';
import type { Shortcut } from '../../../shared/types';
import { Button } from '../ui/button';
import { Textarea } from '../ui/input';

interface Props {
  shortcut: Shortcut;
  onSave: (phrase: string, expansion: string) => Promise<void>;
  onDelete: (phrase: string) => Promise<void>;
}

export default function ShortcutRow({ shortcut, onSave, onDelete }: Props) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(shortcut.expansion);

  async function save() {
    await onSave(shortcut.phrase, draft);
    setEditing(false);
  }

  return (
    <li className="border-b border-border py-5">
      <div className="flex items-start justify-between gap-5">
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 text-sm text-ink"><Quote aria-hidden="true" size={14} className="text-trace" />{shortcut.phrase}</p>
          {editing ? (
            <Textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={2} autoFocus className="mt-3" />
          ) : (
            <p className="mt-2 text-sm leading-6 text-ink-dim">{shortcut.expansion}</p>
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
              <Button onClick={() => { setDraft(shortcut.expansion); setEditing(true); }} variant="quiet" size="sm"><Pencil aria-hidden="true" size={13} /> edit</Button>
              <Button onClick={() => onDelete(shortcut.phrase)} variant="danger" size="sm"><Trash2 aria-hidden="true" size={13} /> delete</Button>
            </>
          )}
        </div>
      </div>
    </li>
  );
}
