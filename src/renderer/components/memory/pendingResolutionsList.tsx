import type { PendingResolutionWithContext } from '../../../shared/types';
import PendingResolutionCard from './pendingResolutionCard';

interface Props {
  items: PendingResolutionWithContext[];
  onKeep: (id: string) => Promise<void>;
  onReplace: (id: string) => Promise<void>;
  onDismiss: (id: string) => Promise<void>;
}

export default function PendingResolutionsList({ items, onKeep, onReplace, onDismiss }: Props) {
  if (items.length === 0) {
    return (
      <div className="border-l border-trace-dim py-2 pl-5">
        <p className="text-sm text-ink-dim">nothing&apos;s waiting on a decision right now.</p>
        <p className="mt-1 text-xs text-ink-faint">
          when something you say doesn&apos;t match what the assistant already has, it&apos;ll show up here.
        </p>
      </div>
    );
  }

  return (
    <div>
      <p className="mb-1 text-sm text-ink-dim">
        sometimes what you say doesn&apos;t match what the assistant already has. you decide which one&apos;s right.
      </p>
      <ul className="mt-5">
        {items.map((item) => (
          <PendingResolutionCard
            key={item.id}
            item={item}
            onKeep={onKeep}
            onReplace={onReplace}
            onDismiss={onDismiss}
          />
        ))}
      </ul>
    </div>
  );
}
