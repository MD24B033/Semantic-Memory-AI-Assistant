import type { AppContext } from '../../../shared/types';
import { Sparkles } from 'lucide-react';
import { Button } from '../ui/button';

interface Props {
  appContext: AppContext;
  request: string;
  onRequestChange: (value: string) => void;
  onAsk: () => void;
  pending: boolean;
}

export default function AskInput({ appContext, request, onRequestChange, onAsk, pending }: Props) {
  return (
    <section className="mt-10 border-y border-border bg-surface px-5 py-5">
      <p className="mb-4 text-sm text-ink">what’s on your mind?</p>

      <textarea
        value={request}
        onChange={(e) => onRequestChange(e.target.value)}
        placeholder="ask memorydraft something…"
        rows={3}
        className="w-full resize-none border-b border-border bg-transparent px-0 py-2 text-[16px] leading-7 text-ink outline-none placeholder:text-ink-faint focus:border-accent"
      />

      <div className="mt-4 flex items-center justify-between">
        <p className="text-xs text-ink-faint">looking through what you’ve said in {appContext}</p>
        <Button
          onClick={onAsk}
          disabled={pending || !request.trim()}
          size="sm"
          className="px-3 py-2"
        >
          <Sparkles aria-hidden="true" size={13} />
          {pending ? 'asking…' : 'ask memorydraft'}
        </Button>
      </div>
    </section>
  );
}
