import { useEffect, useState } from 'react';
import { Code2, Mail, MessageCircle } from 'lucide-react';
import { semanticMemory } from '../lib/ipc';
import type { AppContext, Interaction } from '../../shared/types';
import MessagesSurface from './mockApps/messagesSurface';
import MailSurface from './mockApps/mailSurface';
import EditorSurface from './mockApps/editorSurface';

interface MockApp {
  appId: string;
  label: string;
  description: string;
  icon: typeof MessageCircle;
}

// The tab set is a product decision — change it here without touching layout.
const MOCK_APPS: MockApp[] = [
  { appId: 'messages', label: 'messages', description: 'a chat composer', icon: MessageCircle },
  { appId: 'mail', label: 'mail', description: 'a draft email', icon: Mail },
  { appId: 'editor', label: 'code editor', description: 'a source file', icon: Code2 },
];

interface MockAppsPanelProps {
  activeAppId: string;
  onSelect: (appId: AppContext) => void;
  /** bump this after a dictation is submitted, so the surface picks it up */
  refreshToken: number;
}

export default function MockAppsPanel({ activeAppId, onSelect, refreshToken }: MockAppsPanelProps) {
  const active = MOCK_APPS.find((a) => a.appId === activeAppId) ?? MOCK_APPS[0];
  const [interactions, setInteractions] = useState<Interaction[]>([]);

  useEffect(() => {
    let cancelled = false;
    semanticMemory.listInteractions().then((all) => {
      if (!cancelled) setInteractions(all);
    });
    return () => {
      cancelled = true;
    };
  }, [refreshToken]);

  // listInteractions() is already ordered most-recent-first, so the first
  // dictation-mode match for an app is its latest formatted text.
  function latestContentFor(appId: string): string | null {
    return (
      interactions.find((i) => i.appContext === appId && i.mode === 'dictation')?.formattedText ??
      null
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="px-5 pb-3 pt-5">
        <p className="text-xs text-ink-faint">working in</p>
        <div className="mt-3 flex gap-1" role="tablist" aria-label="destination app">
        {MOCK_APPS.map((app) => (
          <button
            key={app.appId}
            onClick={() => onSelect(app.appId)}
            role="tab"
            aria-selected={app.appId === active.appId}
            className={`flex items-center gap-1.5 border-b px-2 py-2 text-xs lowercase transition-colors ${
              app.appId === active.appId
                ? 'border-accent text-ink'
                : 'border-transparent text-ink-faint hover:text-ink-dim'
            }`}
          >
            <app.icon aria-hidden="true" size={13} strokeWidth={1.7} />
            {app.label}
          </button>
        ))}
        </div>
      </div>

      <div className="mx-4 mb-4 min-h-0 flex-1 border border-border bg-surface p-4">
        <div className="mb-4 flex items-center justify-between border-b border-border pb-3">
          <span className="text-sm text-ink">{active.label}</span>
          <span className="text-xs text-ink-faint">{active.description}</span>
        </div>
        <MockAppSurface
          appId={active.appId}
          description={active.description}
          content={latestContentFor(active.appId)}
        />
      </div>
    </div>
  );
}

function MockAppSurface({
  appId,
  description,
  content,
}: {
  appId: string;
  description: string;
  content: string | null;
}) {
  switch (appId) {
    case 'messages':
      return <MessagesSurface content={content} />;
    case 'mail':
      return <MailSurface content={content} />;
    case 'editor':
      return <EditorSurface content={content} />;
    default:
      return <div className="text-sm text-[var(--semantic-memory-text-dim)]">{description}</div>;
  }
}
