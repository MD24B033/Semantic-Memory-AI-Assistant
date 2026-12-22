// Summarize the most recent memory extraction run.
import type { SettingsStatus } from '../../../shared/types';

interface Props {
  lastExtraction: SettingsStatus['lastExtraction'];
}

export default function LastExtractionStatus({ lastExtraction }: Props) {
  if (!lastExtraction) {
    return (
      <p className="text-sm text-ink-dim">extraction hasn&apos;t run yet — dictate something and it will.</p>
    );
  }

  const { ranAt, created, reinforced, pending, rejected } = lastExtraction;

  return (
    <div>
      <p className="text-sm text-ink">{new Date(ranAt).toLocaleString()}</p>
      <p className="mt-2 text-xs text-ink-dim">
        kept {created}, reinforced {reinforced}, left {pending} for you to decide, let go of {rejected}
      </p>
    </div>
  );
}
