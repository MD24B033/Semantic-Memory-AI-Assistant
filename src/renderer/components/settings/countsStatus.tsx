import type { MemoryType, SettingsStatus } from '../../../shared/types';
import { formatCount } from '../../lib/utils';

const TYPE_LABELS: Record<MemoryType, string> = {
  episode: 'episodes',
  preference: 'preferences',
  skill: 'skills',
  fact: 'facts',
};

const TYPES = Object.keys(TYPE_LABELS) as MemoryType[];

interface Props {
  counts: SettingsStatus['counts'];
}

export default function CountsStatus({ counts }: Props) {
  return (
    <div>
      <p className="text-sm text-ink">
        {formatCount(counts.interactions)} dictations and ask memory exchanges kept
      </p>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-ink-dim">
        {TYPES.map((type) => (
          <li key={type}>
            {formatCount(counts.memoriesByType[type])} {TYPE_LABELS[type]}
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-ink-faint">
        {formatCount(counts.superseded)} replaced, {formatCount(counts.deleted)} forgotten
      </p>
      {counts.pendingResolutions > 0 && (
        <p className="mt-2 text-xs text-trace">
          {formatCount(counts.pendingResolutions)} waiting on a decision — see the pending tab in memory
        </p>
      )}
    </div>
  );
}
