import { useEffect, useState } from 'react';
import type { MemoryWithProvenance } from '../../../shared/types';
import * as Collapsible from '@radix-ui/react-collapsible';
import { ChevronDown, Pencil, Repeat2, Trash2 } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { Button } from '../ui/button';
import { Textarea } from '../ui/input';

interface Props {
  memory: MemoryWithProvenance;
  selected: boolean;
  rowRef: (el: HTMLLIElement | null) => void;
  onSave: (id: string, content: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export default function MemoryRow({ memory, selected, rowRef, onSave, onDelete }: Props) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(memory.content);
  const [sourcesOpen, setSourcesOpen] = useState(selected);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (selected) setSourcesOpen(true);
  }, [selected]);

  async function save() {
    await onSave(memory.id, draft);
    setEditing(false);
  }

  return (
    <motion.li
      ref={rowRef}
      layout={!reduceMotion}
      transition={{ duration: 0.18 }}
      className={`relative border-b border-border py-5 pl-6 pr-2 last:border-b-0 ${
        selected ? 'bg-surface shadow-[inset_2px_0_0_var(--semantic-memory-accent)]' : ''
      } ${memory.status !== 'active' ? 'opacity-65' : ''}`}
    >
      <span
        aria-hidden="true"
        className={`absolute -left-1 top-7 h-[7px] w-[7px] rounded-full ${selected ? 'bg-accent' : 'bg-trace-dim'}`}
      />
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          {editing ? (
            <Textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              rows={2}
              autoFocus
              className="border-border-strong px-3 py-2"
            />
          ) : (
            <p className={`text-[15px] leading-6 ${memory.status === 'superseded' ? 'text-ink-dim line-through decoration-trace-dim' : 'text-ink'}`}>
              {memory.content}
            </p>
          )}

          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-faint">
            {memory.occurredAt && <span>said {new Date(memory.occurredAt).toLocaleString()}</span>}
            {memory.subject && <span>about {memory.subject}</span>}
            {memory.useCase !== 'global' && <span>for {memory.useCase}</span>}
            {memory.origin === 'user' && <span>kept by you</span>}
            {memory.status !== 'active' && <span className="text-trace">{memory.status}</span>}
          </div>
          {memory.occurrences > 1 && (
            <div className="mt-3 flex items-center gap-2 text-xs text-ink-dim" aria-label={`appeared ${memory.occurrences} times`}>
              <Repeat2 aria-hidden="true" size={13} className="text-trace" />
              <span className="flex gap-1" aria-hidden="true">
                {Array.from({ length: Math.min(memory.occurrences, 5) }).map((_, i) => (
                  <span key={i} className="h-1.5 w-1.5 rounded-full bg-trace" />
                ))}
              </span>
              <span>came up {memory.occurrences} times</span>
            </div>
          )}
        </div>

        <div className="flex shrink-0 gap-3 text-xs">
          {editing ? (
            <>
              <Button onClick={save} variant="quiet" size="sm">
                save
              </Button>
              <Button onClick={() => setEditing(false)} variant="quiet" size="sm">
                cancel
              </Button>
            </>
          ) : (
            <>
              <Button
                onClick={() => {
                  setDraft(memory.content);
                  setEditing(true);
                }}
                variant="quiet"
                size="sm"
              >
                <Pencil aria-hidden="true" size={13} />
                edit
              </Button>
              <Button onClick={() => onDelete(memory.id)} variant="danger" size="sm">
                <Trash2 aria-hidden="true" size={13} />
                forget
              </Button>
            </>
          )}
        </div>
      </div>

      {memory.sources.length > 0 && (
        <Collapsible.Root open={sourcesOpen} onOpenChange={setSourcesOpen} className="mt-5 border-t border-border pt-3">
          <Collapsible.Trigger className="group flex items-center gap-2 text-xs text-ink-dim hover:text-ink">
            <ChevronDown aria-hidden="true" size={14} className="transition-transform group-data-[state=open]:rotate-180" />
            {sourcesOpen ? 'hide' : 'show'} the {memory.sources.length} dictation{memory.sources.length === 1 ? '' : 's'} behind this
          </Collapsible.Trigger>
          <Collapsible.Content className="overflow-hidden data-[state=open]:animate-accordion-down data-[state=closed]:animate-accordion-up">
            <ul className="mt-4 border-l border-trace-dim">
              {memory.sources.map((s) => (
                <li key={s.id} className="relative py-3 pl-5 text-sm leading-6 text-ink-dim">
                  <span aria-hidden="true" className="absolute -left-1 top-5 h-[7px] w-[7px] rounded-full bg-trace" />
                  <div className="mb-1 flex flex-wrap gap-x-3 text-xs text-ink-faint">
                    <span>{new Date(s.occurredAt).toLocaleString()}</span>
                    {s.appContext && <span>said in {s.appContext}</span>}
                  </div>
                  <p>{s.rawAsr}</p>
                </li>
              ))}
            </ul>
          </Collapsible.Content>
        </Collapsible.Root>
      )}
    </motion.li>
  );
}
