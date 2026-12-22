import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { semanticMemory } from '../lib/ipc';
import type {
  MemoryType,
  MemoryUseCase,
  MemoryWithProvenance,
  PendingResolutionWithContext,
} from '../../shared/types';
import Timeline from '../components/memory/timeline';
import TabBar, { type MemoryTab } from '../components/memory/tabBar';
import AddMemoryForm from '../components/memory/addMemoryForm';
import MemoryList from '../components/memory/memoryList';
import PendingResolutionsList from '../components/memory/pendingResolutionsList';

type Tab = 'episodes' | 'preferences' | 'skills' | 'facts' | 'pending';

const MEMORY_TABS: Array<{ key: Exclude<Tab, 'pending'>; label: string; type: MemoryType }> = [
  { key: 'episodes', label: 'episodes', type: 'episode' },
  { key: 'preferences', label: 'preferences', type: 'preference' },
  { key: 'skills', label: 'skills', type: 'skill' },
  { key: 'facts', label: 'facts', type: 'fact' },
];

export default function MemoryView() {
  const [tab, setTab] = useState<Tab>('episodes');
  const [memories, setMemories] = useState<MemoryWithProvenance[]>([]);
  const [pending, setPending] = useState<PendingResolutionWithContext[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const rowRefs = useRef<Record<string, HTMLLIElement | null>>({});

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [mems, pendingList] = await Promise.all([
        semanticMemory.listMemories(),
        semanticMemory.listPendingResolutions(),
      ]);
      setMemories(mems);
      setPending(pendingList);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'could not load memories');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const tabs: MemoryTab[] = [...MEMORY_TABS, { key: 'pending', label: 'pending', count: pending.length }];

  const activeType = MEMORY_TABS.find((t) => t.key === tab)?.type;

  const items = useMemo(
    () =>
      activeType
        ? memories
            .filter((m) => m.type === activeType)
            .sort((a, b) => (b.occurredAt ?? b.updatedAt).localeCompare(a.occurredAt ?? a.updatedAt))
        : [],
    [memories, activeType]
  );

  function onSelectMemory(m: MemoryWithProvenance) {
    setSelectedId(m.id);
    rowRefs.current[m.id]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  async function addMemory(input: { content: string; subject: string | null; useCase: MemoryUseCase }) {
    if (!activeType || activeType === 'episode') return;
    try {
      await semanticMemory.createMemory({ type: activeType, ...input });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'could not add');
    }
  }

  async function saveMemory(id: string, content: string) {
    try {
      await semanticMemory.updateMemory(id, content);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'could not save');
    }
  }

  async function forgetMemory(id: string) {
    try {
      await semanticMemory.deleteMemory(id);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'could not forget');
    }
  }

  async function keepPending(id: string) {
    try {
      await semanticMemory.keepPendingMemory(id);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'could not save that decision');
    }
  }

  async function replacePending(id: string) {
    try {
      await semanticMemory.replacePendingMemory(id);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'could not save that decision');
    }
  }

  async function dismissPending(id: string) {
    try {
      await semanticMemory.dismissPendingCandidate(id);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'could not save that decision');
    }
  }

  return (
    <div className="mx-auto min-h-full w-full max-w-5xl px-8 py-8 lg:px-12">
      <header className="mb-8 max-w-2xl">
        <p className="text-xs text-ink-faint">memory</p>
        <h1 className="mt-2 text-[28px] font-normal leading-tight tracking-[-0.035em] text-ink">
          what the assistant remembers.
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-dim">
          each memory keeps a route back to the words that made it. follow the thread whenever you
          need to.
        </p>
      </header>

      <TabBar tabs={tabs} active={tab} onChange={(key) => setTab(key as Tab)} />

      {error && (
        <p role="alert" className="mt-5 border-l-2 border-danger pl-3 text-sm text-danger">
          the assistant couldn&apos;t open this part of your memory. {error}
        </p>
      )}
      {loading && <p className="mt-6 min-h-5 text-sm text-ink-faint">finding the thread…</p>}

      {tab === 'pending' ? (
        <PendingResolutionsList
          items={pending}
          onKeep={keepPending}
          onReplace={replacePending}
          onDismiss={dismissPending}
        />
      ) : (
        <>
          {tab === 'episodes' && (
            <Timeline memories={items} selectedId={selectedId} onSelect={onSelectMemory} />
          )}
          {tab !== 'episodes' && <AddMemoryForm typeLabel={tab.slice(0, -1)} onAdd={addMemory} />}
          <MemoryList
            items={items}
            selectedId={selectedId}
            onSave={saveMemory}
            onDelete={forgetMemory}
            rowRefs={rowRefs}
            typeLabel={tab}
          />
        </>
      )}
    </div>
  );
}
