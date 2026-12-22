// Edit a single set of formatting instructions.
import { useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import type { Style } from '../../../shared/types';
import { Button } from '../ui/button';
import { Textarea } from '../ui/input';

interface Props {
  style: Style;
  onSave: (appContext: string, instructions: string) => Promise<void>;
  onDelete: (appContext: string) => Promise<void>;
}

export default function StyleRow({ style, onSave, onDelete }: Props) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(style.instructions);

  async function save() {
    await onSave(style.appContext, draft);
    setEditing(false);
  }

  return (
    <li className="border-b border-border py-5">
      <div className="flex items-start justify-between gap-5">
        <div className="min-w-0 flex-1">
          <p className="text-sm text-accent">{style.appContext}</p>
          {editing ? (
            <Textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={3} autoFocus className="mt-3" />
          ) : (
            <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-ink-dim">{style.instructions}</p>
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
              <Button onClick={() => { setDraft(style.instructions); setEditing(true); }} variant="quiet" size="sm"><Pencil aria-hidden="true" size={13} /> edit</Button>
              <Button onClick={() => onDelete(style.appContext)} variant="danger" size="sm"><Trash2 aria-hidden="true" size={13} /> delete</Button>
            </>
          )}
        </div>
      </div>
    </li>
  );
}
