import { useState } from 'react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';

interface Props {
  value: number;
  onSave: (value: number) => Promise<void>;
}

export default function PatternThresholdControl({ value, onSave }: Props) {
  const [draft, setDraft] = useState(String(value));
  const [saving, setSaving] = useState(false);

  const parsed = Number(draft);
  const dirty = Number.isFinite(parsed) && parsed > 0 && Math.round(parsed) !== value;

  async function save() {
    if (!dirty) return;
    setSaving(true);
    try {
      await onSave(Math.round(parsed));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <p className="text-sm text-ink">how many times before it sticks</p>
      <p className="mt-1 text-xs text-ink-faint">
        a preference needs to come up this many times before the assistant treats it as real, not a
        one-off.
      </p>
      <div className="mt-3 flex items-center gap-3">
        <Input
          type="number"
          min={1}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          className="w-16"
          aria-label="pattern threshold"
        />
        <Button onClick={save} disabled={!dirty || saving} size="sm">
          {saving ? 'saving…' : 'save'}
        </Button>
      </div>
    </div>
  );
}
