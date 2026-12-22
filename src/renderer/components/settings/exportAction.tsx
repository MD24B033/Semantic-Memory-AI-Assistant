import { useState } from 'react';
import { Download } from 'lucide-react';
import type { ExportResult } from '../../../shared/types';
import { Button } from '../ui/button';

interface Props {
  onExport: () => Promise<ExportResult>;
}

export default function ExportAction({ onExport }: Props) {
  const [exporting, setExporting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function handleExport() {
    setExporting(true);
    setMessage(null);
    try {
      const result = await onExport();
      setMessage(result.saved ? `saved to ${result.path}` : 'export cancelled');
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'could not export');
    } finally {
      setExporting(false);
    }
  }

  return (
    <div>
      <p className="text-sm text-ink">everything the assistant has</p>
      <p className="mt-1 text-xs text-ink-faint">
        dictations, memories, styles, dictionary, and shortcuts, as one file you keep.
      </p>
      <div className="mt-3">
        <Button onClick={handleExport} disabled={exporting} variant="outline" size="sm">
          <Download aria-hidden="true" size={13} />
          {exporting ? 'exporting…' : 'export everything'}
        </Button>
      </div>
      {message && <p className="mt-2 break-all text-xs text-ink-faint">{message}</p>}
    </div>
  );
}
