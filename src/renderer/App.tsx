import { useEffect, useRef, useState } from 'react';
import MockAppsPanel from './components/MockAppsPanel';
import DictationView from './views/DictationView';
import AssistantView from './views/AssistantView';
import MemoryView from './views/MemoryView';
import StylesView from './views/StylesView';
import DictionaryView from './views/DictionaryView';
import ShortcutsView from './views/ShortcutsView';
import SettingsView from './views/SettingsView';
import { semanticMemory } from './lib/ipc';
import type { AppContext } from '../shared/types';

type Tab = 'dictation' | 'ask memory' | 'memory' | 'styles' | 'dictionary' | 'shortcuts' | 'settings';
const TABS: Tab[] = ['dictation', 'ask memory', 'memory', 'styles', 'dictionary', 'shortcuts', 'settings'];

const NAVIGATION: Array<{ id: Tab; hint: string }> = [
  { id: 'dictation', hint: 'shape what you say' },
  { id: 'ask memory', hint: 'ask from your history' },
  { id: 'memory', hint: 'see what stays' },
  { id: 'styles', hint: 'sound right everywhere' },
  { id: 'dictionary', hint: 'keep words exact' },
  { id: 'shortcuts', hint: 'say less, mean more' },
  { id: 'settings', hint: "what's running, what's kept" },
];

export default function App() {
  const [tab, setTab] = useState<Tab>('dictation');
  const [appContext, setAppContext] = useState<AppContext>('messages');
  const [mockAppsRefresh, setMockAppsRefresh] = useState(0);
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => {
    semanticMemory.getActiveApp().then(setAppContext);
  }, []);

  async function handleSelectApp(app: AppContext) {
    setAppContext(app);
    await semanticMemory.setActiveApp(app);
  }

  function handleSelectTab(nextTab: Tab) {
    setTab(nextTab);
    mainRef.current?.scrollTo({ top: 0, behavior: 'auto' });
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-bg text-ink">
      <aside className="flex w-[358px] shrink-0 flex-col border-r border-border bg-well">
        <div className="border-b border-border px-5 py-4">
          <p className="text-[15px] tracking-[-0.02em] text-ink">Semantic Memory AI Assistant</p>
          <p className="mt-1 text-xs text-ink-faint">your words, where they need to go</p>
        </div>
        <MockAppsPanel
          activeAppId={appContext}
          onSelect={handleSelectApp}
          refreshToken={mockAppsRefresh}
        />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <nav aria-label="Semantic Memory AI Assistant workspace" className="flex shrink-0 items-center gap-1 overflow-x-auto border-b border-border px-5">
          {NAVIGATION.map(({ id, hint }) => (
            <button
              key={id}
              onClick={() => handleSelectTab(id)}
              title={hint}
              className={`relative shrink-0 px-3 py-4 text-sm lowercase transition-colors ${
                id === tab
                  ? 'text-ink'
                  : 'text-ink-faint hover:text-ink-dim'
              }`}
            >
              {id}
              {id === tab && <span aria-hidden="true" className="absolute inset-x-3 bottom-0 h-0.5 bg-accent" />}
            </button>
          ))}
          <span className="ml-auto hidden text-xs text-ink-faint xl:block">kept close, shown clearly</span>
        </nav>

        <main ref={mainRef} className="min-h-0 flex-1 overflow-auto">
          {tab === 'dictation' && (
            <DictationView
              appContext={appContext}
              onSubmitted={() => setMockAppsRefresh((n) => n + 1)}
            />
          )}
          {tab === 'ask memory' && <AssistantView appContext={appContext} />}
          {tab === 'memory' && <MemoryView />}
          {tab === 'styles' && <StylesView />}
          {tab === 'dictionary' && <DictionaryView />}
          {tab === 'shortcuts' && <ShortcutsView />}
          {tab === 'settings' && <SettingsView />}
        </main>
      </div>
    </div>
  );
}
