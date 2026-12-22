// Show where the local database lives and how much space it uses.
import { formatBytes } from '../../lib/utils';

interface Props {
  path: string;
  sizeBytes: number;
}

export default function DatabaseStatus({ path, sizeBytes }: Props) {
  return (
    <div>
      <p className="text-sm text-ink">kept at</p>
      <p className="mt-1 break-all font-mono text-xs text-ink-dim">{path}</p>
      <p className="mt-2 text-xs text-ink-faint">{formatBytes(sizeBytes)} on disk</p>
    </div>
  );
}
