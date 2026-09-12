import { useState } from 'react';
import { kivi } from '../lib/ipc';
import type { AppContext, HeyKiviResponse } from '../../shared/types';
import AskInput from '../components/heykivi/askInput';
import ResponseCard from '../components/heykivi/responseCard';

interface HeyKiviViewProps {
  appContext: AppContext;
}

export default function HeyKiviView({ appContext }: HeyKiviViewProps) {
  const [request, setRequest] = useState('');
  const [response, setResponse] = useState<HeyKiviResponse | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleAsk() {
    if (!request.trim()) return;
    setPending(true);
    setError(null);
    try {
      const result = await kivi.askHeyKivi(request, appContext);
      setResponse(result);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'something got in the way');
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-full w-full max-w-4xl flex-col px-8 py-10 lg:px-12">
      <header className="max-w-2xl">
        <p className="text-xs text-ink-faint">hey kivi</p>
        <h1 className="mt-2 text-[28px] font-normal leading-tight tracking-[-0.035em] text-ink">ask what you’ve already said.</h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-dim">
          kivi will answer from the trail you’ve left, then show you the memories behind it.
        </p>
      </header>
      <AskInput
        appContext={appContext}
        request={request}
        onRequestChange={setRequest}
        onAsk={handleAsk}
        pending={pending}
      />
      {error && (
        <p role="alert" className="border-l-2 border-danger pl-3 text-sm text-danger">
          kivi couldn’t look through your history just now. {error}
        </p>
      )}
      <div className="min-h-[180px]">
        <ResponseCard response={response} pending={pending} />
      </div>
    </div>
  );
}
