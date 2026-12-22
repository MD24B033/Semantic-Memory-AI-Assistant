import { Check, CircleAlert } from 'lucide-react';

interface Props {
  name: string;
  apiKeyPresent: boolean;
}

export default function ModelStatus({ name, apiKeyPresent }: Props) {
  return (
    <div>
      <p className="text-sm text-ink">
        answering with <span className="font-mono text-ink-dim">{name}</span>
      </p>
      <p className="mt-2 flex items-center gap-2 text-xs text-ink-faint">
        {apiKeyPresent ? (
          <>
            <Check aria-hidden="true" size={13} className="text-accent" />
            the api key is set
          </>
        ) : (
          <>
            <CircleAlert aria-hidden="true" size={13} className="text-danger" />
            no api key is set — the assistant can&apos;t format, extract, or answer until one is
          </>
        )}
      </p>
    </div>
  );
}
