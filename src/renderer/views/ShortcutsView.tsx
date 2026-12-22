import { useCallback, useEffect, useState } from 'react';
import { semanticMemory } from '../lib/ipc';
import type { Shortcut } from '../../shared/types';
import AddShortcutForm from '../components/shortcuts/addShortcutForm';
import ShortcutList from '../components/shortcuts/shortcutList';

export default function ShortcutsView() {
  const [shortcuts, setShortcuts] = useState<Shortcut[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setShortcuts(await semanticMemory.listShortcuts());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'could not load shortcuts');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function saveShortcut(phrase: string, expansion: string) {
    try {
      await semanticMemory.upsertShortcut(phrase, expansion);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'could not save');
    }
  }

  async function removeShortcut(phrase: string) {
    try {
      await semanticMemory.deleteShortcut(phrase);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'could not delete');
    }
  }

  return (
    <div className="mx-auto min-h-full w-full max-w-4xl px-8 py-8 lg:px-12">
      <header className="mb-8 max-w-xl">
        <p className="text-xs text-ink-faint">shortcuts</p>
        <h1 className="mt-2 text-[28px] font-normal leading-tight tracking-[-0.035em] text-ink">a little phrase, a longer thought.</h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-dim">
          say the small thing. the assistant fills in the rest before it checks your dictionary.
        </p>
      </header>

      <AddShortcutForm onAdd={saveShortcut} />

      {error && <p role="alert" className="mb-4 border-l-2 border-danger pl-3 text-sm text-danger">the assistant couldn’t save that shortcut. {error}</p>}
      {loading && <p className="min-h-5 text-sm text-ink-faint">opening your shortcuts…</p>}

      <ShortcutList shortcuts={shortcuts} onSave={saveShortcut} onDelete={removeShortcut} />
    </div>
  );
}
