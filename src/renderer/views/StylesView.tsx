import { useCallback, useEffect, useState } from 'react';
import { semanticMemory } from '../lib/ipc';
import type { Style } from '../../shared/types';
import AddStyleForm from '../components/styles/addStyleForm';
import StyleList from '../components/styles/styleList';

export default function StylesView() {
  const [styles, setStyles] = useState<Style[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setStyles(await semanticMemory.listStyles());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'could not load styles');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function saveStyle(appContext: string, instructions: string) {
    try {
      await semanticMemory.upsertStyle(appContext, instructions);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'could not save');
    }
  }

  async function removeStyle(appContext: string) {
    try {
      await semanticMemory.deleteStyle(appContext);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'could not delete');
    }
  }

  return (
    <div className="mx-auto min-h-full w-full max-w-4xl px-8 py-8 lg:px-12">
      <header className="mb-8 max-w-xl">
        <p className="text-xs text-ink-faint">styles</p>
        <h1 className="mt-2 text-[28px] font-normal leading-tight tracking-[-0.035em] text-ink">how you sound, app by app.</h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-dim">
          leave a small note for the assistant about how each place should read when your words arrive there.
        </p>
      </header>

      <AddStyleForm onAdd={saveStyle} />

      {error && <p role="alert" className="mb-4 border-l-2 border-danger pl-3 text-sm text-danger">the assistant couldn’t save that style. {error}</p>}
      {loading && <p className="min-h-5 text-sm text-ink-faint">opening your styles…</p>}

      <StyleList styles={styles} onSave={saveStyle} onDelete={removeStyle} />
    </div>
  );
}
