// Filter the memory view by category.
import type { MemoryType } from '../../../shared/types';
import * as Tabs from '@radix-ui/react-tabs';

export interface MemoryTab {
  key: string;
  label: string;
  /** absent for tabs that aren't a plain memory-type filter, e.g. "pending" */
  type?: MemoryType;
  /** shown as a small unobtrusive badge next to the label when > 0 */
  count?: number;
}

interface Props {
  tabs: MemoryTab[];
  active: string;
  onChange: (key: string) => void;
}

export default function TabBar({ tabs, active, onChange }: Props) {
  return (
    <Tabs.Root value={active} onValueChange={onChange} className="mb-7">
      <Tabs.List aria-label="memory types" className="flex gap-5 border-b border-border">
      {tabs.map((t) => (
        <Tabs.Trigger
          key={t.key}
          value={t.key}
          className="group relative flex items-center gap-1.5 pb-3 text-sm lowercase text-ink-faint transition-colors hover:text-ink-dim data-[state=active]:text-ink"
        >
          {t.label}
          {typeof t.count === 'number' && t.count > 0 && (
            <span className="text-[10px] text-trace">{t.count}</span>
          )}
          <span aria-hidden="true" className="absolute inset-x-0 -bottom-px hidden h-0.5 bg-accent group-data-[state=active]:block" />
        </Tabs.Trigger>
      ))}
      </Tabs.List>
    </Tabs.Root>
  );
}
