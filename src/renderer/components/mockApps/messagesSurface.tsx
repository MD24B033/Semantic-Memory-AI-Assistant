// Preview conversational dictation in a simulated chat.
interface Props {
  content: string | null;
}

export default function MessagesSurface({ content }: Props) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 space-y-3 text-sm text-ink-dim">
        <div className="max-w-[235px] border-l-2 border-border-strong pl-3 leading-relaxed">hey, are we still on for later?</div>
      </div>
      <div className="mt-3 border-b border-border-strong px-0 py-2 text-right text-sm">
        {content ? (
          <span className="text-ink">{content}</span>
        ) : (
          <span className="text-ink-faint">your words will land here</span>
        )}
      </div>
    </div>
  );
}
