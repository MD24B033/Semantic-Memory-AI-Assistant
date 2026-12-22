import { useCallback, useEffect, useState } from 'react';
import { semanticMemory } from '../lib/ipc';
import type { DictionaryEntry } from '../../shared/types';
import AddEntryForm from '../components/dictionary/addEntryForm';
import EntryList from '../components/dictionary/entryList';

export default function DictionaryView() {
  const [entries, setEntries] = useState<DictionaryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setEntries(await semanticMemory.listDictionary());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'could not load dictionary');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function saveEntry(word: string, transformedWord: string) {
    try {
      await semanticMemory.upsertDictionaryEntry(word, transformedWord);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'could not save');
    }
  }

  async function removeEntry(word: string) {
    try {
      await semanticMemory.deleteDictionaryEntry(word);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'could not delete');
    }
  }

  return (
    <div className="mx-auto min-h-full w-full max-w-4xl px-8 py-8 lg:px-12">
      <header className="mb-8 max-w-xl">
        <p className="text-xs text-ink-faint">dictionary</p>
        <h1 className="mt-2 text-[28px] font-normal leading-tight tracking-[-0.035em] text-ink">keep the names right.</h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-dim">
          tell the assistant how a word should arrive. these substitutions happen before your dictation is shaped.
        </p>
      </header>

      <AddEntryForm onAdd={saveEntry} />

      {error && <p role="alert" className="mb-4 border-l-2 border-danger pl-3 text-sm text-danger">the assistant couldn’t save that word. {error}</p>}
      {loading && <p className="min-h-5 text-sm text-ink-faint">opening your dictionary…</p>}

      <EntryList entries={entries} onSave={saveEntry} onDelete={removeEntry} />
    </div>
  );
}
