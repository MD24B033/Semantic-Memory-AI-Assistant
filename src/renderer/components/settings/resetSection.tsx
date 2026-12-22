import { useState } from 'react';
import { Button } from '../ui/button';

interface ConfirmRowProps {
  title: string;
  description: string;
  consequence: string;
  confirmLabel: string;
  onConfirm: () => Promise<void>;
}

function ConfirmRow({ title, description, consequence, confirmLabel, onConfirm }: ConfirmRowProps) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  async function confirm() {
    setBusy(true);
    try {
      await onConfirm();
      setOpen(false);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="border-t border-border py-5 first:border-t-0 first:pt-0">
      <p className="text-sm text-ink">{title}</p>
      <p className="mt-1 text-xs text-ink-faint">{description}</p>

      {!open ? (
        <Button onClick={() => setOpen(true)} variant="destructive" size="sm" className="mt-3">
          {title}
        </Button>
      ) : (
        <div className="mt-3 border-l-2 border-danger pl-4">
          <p className="text-xs text-ink-dim">{consequence}</p>
          <div className="mt-3 flex gap-3 text-xs">
            <Button onClick={confirm} disabled={busy} variant="destructive" size="sm">
              {busy ? 'working…' : confirmLabel}
            </Button>
            <Button onClick={() => setOpen(false)} variant="quiet" size="sm" disabled={busy}>
              cancel
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

interface Props {
  onResetMemories: () => Promise<void>;
  onResetMemoriesAndInteractions: () => Promise<void>;
  onResetDatabase: () => Promise<void>;
}

export default function ResetSection({
  onResetMemories,
  onResetMemoriesAndInteractions,
  onResetDatabase,
}: Props) {
  return (
    <div>
      <ConfirmRow
        title="clear memories"
        description="removes everything the assistant has learned — preferences, facts, skills, and episodes."
        consequence="your dictations, ask memory exchanges, styles, dictionary, and shortcuts all stay. only what the assistant remembered about you is gone."
        confirmLabel="yes, clear memories"
        onConfirm={onResetMemories}
      />
      <ConfirmRow
        title="clear memories and history"
        description="removes everything the assistant has learned, plus every dictation and ask memory exchange."
        consequence="styles, dictionary, and shortcuts stay. everything the assistant remembers and everything you've said to it is gone."
        confirmLabel="yes, clear memories and history"
        onConfirm={onResetMemoriesAndInteractions}
      />
      <ConfirmRow
        title="reset everything"
        description="deletes the database file outright and starts fresh."
        consequence="memories, dictations, styles, dictionary, shortcuts — all of it. the assistant will restart once this is done."
        confirmLabel="yes, reset everything"
        onConfirm={onResetDatabase}
      />
    </div>
  );
}
