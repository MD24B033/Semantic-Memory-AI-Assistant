import type { MutableRefObject } from 'react';
import type { MemoryWithProvenance } from '../../../shared/types';
import MemoryRow from './memoryRow';

interface Props {
  items: MemoryWithProvenance[];
  selectedId: string | null;
  onSave: (id: string, content: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  rowRefs: MutableRefObject<Record<string, HTMLLIElement | null>>;
  typeLabel: string;
}

export default function MemoryList({ items, selectedId, onSave, onDelete, rowRefs, typeLabel }: Props) {
  if (items.length === 0) {
    return (
      <div className="mt-8 border-l border-trace-dim py-2 pl-5">
        <p className="text-sm text-ink-dim">nothing to hold onto yet.</p>
        <p className="mt-1 text-xs text-ink-faint">
          {typeLabel === 'episodes' ? 'dictations that become a moment will show up here.' : `add a ${typeLabel.slice(0, -1)} whenever you want the assistant to keep it.`}
        </p>
      </div>
    );
  }

  return (
    <section className="mt-8">
      <div className="mb-3 flex items-baseline justify-between">
        <p className="text-sm text-ink">the notes</p>
        <p className="text-xs text-ink-faint">{items.length} in view</p>
      </div>
    <ul className="border-l border-trace-dim">
      {items.map((m) => (
        <MemoryRow
          key={m.id}
          memory={m}
          selected={selectedId === m.id}
          rowRef={(el) => {
            rowRefs.current[m.id] = el;
          }}
          onSave={onSave}
          onDelete={onDelete}
        />
      ))}
    </ul>
    </section>
  );
}
