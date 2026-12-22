// List the writing styles available to the formatter.
import type { Style } from '../../../shared/types';
import StyleRow from './styleRow';

interface Props {
  styles: Style[];
  onSave: (appContext: string, instructions: string) => Promise<void>;
  onDelete: (appContext: string) => Promise<void>;
}

export default function StyleList({ styles, onSave, onDelete }: Props) {
  if (styles.length === 0) {
    return <p className="border-l border-trace-dim py-2 pl-5 text-sm text-ink-dim">each app will sound like you by default.</p>;
  }

  return (
    <section>
      <div className="mb-3 flex items-baseline justify-between">
        <p className="text-sm text-ink">the voices you’ve set</p>
        <p className="text-xs text-ink-faint">{styles.length} saved</p>
      </div>
      <ul>
        {styles.map((style) => <StyleRow key={style.appContext} style={style} onSave={onSave} onDelete={onDelete} />)}
      </ul>
    </section>
  );
}
