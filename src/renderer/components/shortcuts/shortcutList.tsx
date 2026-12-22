import type { Shortcut } from '../../../shared/types';
import ShortcutRow from './shortcutRow';

interface Props {
  shortcuts: Shortcut[];
  onSave: (phrase: string, expansion: string) => Promise<void>;
  onDelete: (phrase: string) => Promise<void>;
}

export default function ShortcutList({ shortcuts, onSave, onDelete }: Props) {
  if (shortcuts.length === 0) {
    return <p className="border-l border-trace-dim py-2 pl-5 text-sm text-ink-dim">a phrase can be as short as you need it to be.</p>;
  }

  return (
    <section>
      <div className="mb-3 flex items-baseline justify-between">
        <p className="text-sm text-ink">the phrases the assistant expands</p>
        <p className="text-xs text-ink-faint">{shortcuts.length} saved</p>
      </div>
      <ul>{shortcuts.map((shortcut) => <ShortcutRow key={shortcut.phrase} shortcut={shortcut} onSave={onSave} onDelete={onDelete} />)}</ul>
    </section>
  );
}
