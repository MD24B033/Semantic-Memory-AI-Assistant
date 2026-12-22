// Present competing memories for a user decision.
import { useState } from 'react';
import type { PendingResolutionWithContext } from '../../../shared/types';
import { Button } from '../ui/button';

interface Props {
  item: PendingResolutionWithContext;
  onKeep: (id: string) => Promise<void>;
  onReplace: (id: string) => Promise<void>;
  onDismiss: (id: string) => Promise<void>;
}

type Action = 'keep' | 'replace' | 'dismiss';

export default function PendingResolutionCard({ item, onKeep, onReplace, onDismiss }: Props) {
  const [busy, setBusy] = useState<Action | null>(null);

  async function act(action: Action, fn: (id: string) => Promise<void>) {
    setBusy(action);
    try {
      await fn(item.id);
    } finally {
      setBusy(null);
    }
  }

  const disabled = busy !== null;
  const { existingMemory, candidate, sourceInteraction } = item;

  return (
    <li className="border-b border-border py-6 last:border-b-0">
      <p className="text-xs text-ink-faint">
        said {new Date(sourceInteraction.occurredAt).toLocaleString()}
        {sourceInteraction.appContext && ` in ${sourceInteraction.appContext}`}
      </p>

      <div className="mt-3 grid gap-5 sm:grid-cols-2">
        <div className="border-l-2 border-border-strong pl-4">
          <p className="text-xs text-ink-faint">what&apos;s stored</p>
          <p className="mt-1 text-sm text-ink">{existingMemory.content}</p>
          <div className="mt-2 flex flex-wrap gap-x-3 text-xs text-ink-faint">
            {existingMemory.origin === 'user' && <span>you edited this yourself</span>}
            <span>
              seen {existingMemory.occurrences} time{existingMemory.occurrences === 1 ? '' : 's'}
            </span>
          </div>
          {existingMemory.sources.length > 0 && (
            <ul className="mt-3 border-l border-trace-dim pl-3">
              {existingMemory.sources.slice(0, 3).map((s) => (
                <li key={s.id} className="py-1 text-xs leading-5 text-ink-dim">
                  {s.rawAsr}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="border-l-2 border-accent pl-4">
          <p className="text-xs text-ink-faint">the new candidate</p>
          <p className="mt-1 text-sm text-ink">{candidate.content}</p>
          <p className="mt-2 text-xs leading-5 text-ink-faint">
            from: &quot;{sourceInteraction.formattedText ?? sourceInteraction.rawAsr}&quot;
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-3">
        <Button onClick={() => act('keep', onKeep)} disabled={disabled} variant="outline" size="sm">
          {busy === 'keep' ? 'keeping…' : "keep what's stored"}
        </Button>
        <Button onClick={() => act('replace', onReplace)} disabled={disabled} size="sm">
          {busy === 'replace' ? 'replacing…' : 'replace it'}
        </Button>
        <Button onClick={() => act('dismiss', onDismiss)} disabled={disabled} variant="quiet" size="sm">
          {busy === 'dismiss' ? 'dismissing…' : 'dismiss'}
        </Button>
      </div>
    </li>
  );
}
