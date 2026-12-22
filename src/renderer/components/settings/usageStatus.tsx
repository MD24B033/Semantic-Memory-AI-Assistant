// Display cumulative model usage in Settings.
import type { SettingsStatus } from '../../../shared/types';
import { formatCount } from '../../lib/utils';

interface Props {
  usage: SettingsStatus['usage'];
}

export default function UsageStatus({ usage }: Props) {
  const totalTokens = usage.totalInputTokens + usage.totalOutputTokens;

  return (
    <div>
      <p className="text-sm text-ink">{formatCount(usage.totalCalls)} model calls since this database began</p>
      <p className="mt-2 text-xs text-ink-faint">about {formatCount(totalTokens)} tokens moved through them</p>
    </div>
  );
}
