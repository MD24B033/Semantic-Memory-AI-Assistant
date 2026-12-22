import { useEffect, useState } from 'react';
import { semanticMemory } from '../../lib/ipc';
import type { AppContext, Interaction } from '../../../shared/types';

interface Props {
  appContext: AppContext;
  /** bump this after a successful submit to refetch */
  refreshToken: number;
}

export default function InteractionHistory({ appContext, refreshToken }: Props) {
  const [interactions, setInteractions] = useState<Interaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    semanticMemory.listInteractions().then((all) => {
      if (cancelled) return;
      setInteractions(all.filter((i) => i.appContext === appContext && i.mode === 'dictation'));
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [appContext, refreshToken]);

  if (loading) return <p className="text-sm text-neutral-500">loading history…</p>;
  if (interactions.length === 0) {
    return (
      <div className="py-4">
        <p className="text-sm text-ink-dim">your first thought here will make a small trail.</p>
        <p className="mt-1 text-xs text-ink-faint">past dictations stay connected to what the assistant remembers.</p>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-auto">
      <div className="mb-4 flex items-baseline justify-between">
        <p className="text-sm text-ink">earlier in {appContext}</p>
        <p className="text-xs text-ink-faint">{interactions.length} kept here</p>
      </div>
      <ul className="border-l border-trace-dim">
        {interactions.map((i) => (
          <li key={i.id} className="relative border-b border-border py-3 pl-5 last:border-b-0">
            <span aria-hidden="true" className="absolute -left-1 top-5 h-[7px] w-[7px] rounded-full bg-trace" />
            <p className="text-xs text-ink-faint">{new Date(i.occurredAt).toLocaleString()}</p>
            <p className="mt-1 text-sm leading-6 text-ink-dim">{i.formattedText ?? i.rawAsr}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
