import { useState } from 'react';

interface Props {
  enabled: boolean;
  onChange: (enabled: boolean) => Promise<void>;
}

export default function ExtractionToggle({ enabled, onChange }: Props) {
  const [busy, setBusy] = useState(false);

  async function toggle() {
    setBusy(true);
    try {
      await onChange(!enabled);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex items-center justify-between gap-6">
      <div>
        <p className="text-sm text-ink">remembering</p>
        <p className="mt-1 text-xs text-ink-faint">
          when this is off, the assistant still shapes what you say, but stops deciding what to keep.
        </p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={enabled}
        aria-label="remembering"
        disabled={busy}
        onClick={toggle}
        className={`relative h-6 w-11 shrink-0 rounded-full border transition-colors disabled:opacity-50 ${
          enabled ? 'border-accent bg-accent' : 'border-border-strong bg-well'
        }`}
      >
        <span
          aria-hidden="true"
          className={`absolute top-0.5 h-4 w-4 rounded-full transition-transform ${
            enabled
              ? 'translate-x-[22px] bg-[var(--semantic-memory-accent-foreground)]'
              : 'translate-x-0.5 bg-ink-faint'
          }`}
        />
      </button>
    </div>
  );
}
