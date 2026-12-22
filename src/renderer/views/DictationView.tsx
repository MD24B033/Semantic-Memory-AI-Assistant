import { useState } from 'react';
import { semanticMemory } from '../lib/ipc';
import type { AppContext, Interaction } from '../../shared/types';
import TranscriptBox from '../components/dictation/transcriptInput';
import FormattedResult from '../components/dictation/formattedResult';
import InteractionHistory from '../components/dictation/interactionHistory';

interface DictationViewProps {
  appContext: AppContext;
  /** called after a dictation is successfully submitted */
  onSubmitted?: () => void;
}

export default function DictationView({ appContext, onSubmitted }: DictationViewProps) {
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Interaction | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [historyRefresh, setHistoryRefresh] = useState(0);

  async function submit(text: string) {
    setBusy(true);
    setError(null);
    try {
      const interaction = await semanticMemory.submitTranscript(text, appContext);
      setResult(interaction);
      setDraft('');
      setHistoryRefresh((n) => n + 1);
      onSubmitted?.();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'something went wrong');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-full w-full max-w-4xl flex-col px-8 py-8 lg:px-12">
      <header className="mb-9 max-w-xl">
        <p className="text-xs text-ink-faint">dictation</p>
        <h1 className="mt-2 text-[28px] font-normal leading-tight tracking-[-0.035em] text-ink">say it your way.</h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-dim">
          the assistant will shape the thought for {appContext} while keeping the meaning close.
        </p>
      </header>

      <TranscriptBox
        value={draft}
        onChange={setDraft}
        onSubmit={submit}
        disabled={busy}
        submitLabel={busy ? 'formatting…' : 'send'}
      />

      {error && (
        <p role="alert" className="mt-4 border-l-2 border-danger pl-3 text-sm text-danger">
          the assistant couldn’t format that just now. {error}
        </p>
      )}

      <div className="mt-7 min-h-[92px]">
        <FormattedResult interaction={result} appContext={appContext} />
      </div>

      <section className="mt-10 min-h-[180px] border-t border-border pt-5">
        <InteractionHistory appContext={appContext} refreshToken={historyRefresh} />
      </section>
    </div>
  );
}
