import type { DictionaryEntry } from '../../../shared/types';
import EntryRow from './entryRow';

interface Props {
  entries: DictionaryEntry[];
  onSave: (word: string, transformedWord: string) => Promise<void>;
  onDelete: (word: string) => Promise<void>;
}

export default function EntryList({ entries, onSave, onDelete }: Props) {
  if (entries.length === 0) {
    return <p className="border-l border-trace-dim py-2 pl-5 text-sm text-ink-dim">nothing needs correcting yet.</p>;
  }

  return (
    <section>
      <div className="mb-3 flex items-baseline justify-between">
        <p className="text-sm text-ink">the words the assistant checks</p>
        <p className="text-xs text-ink-faint">{entries.length} saved</p>
      </div>
      <ul>
        {entries.map((entry) => (
          <EntryRow key={entry.word} entry={entry} onSave={onSave} onDelete={onDelete} />
        ))}
      </ul>
    </section>
  );
}
