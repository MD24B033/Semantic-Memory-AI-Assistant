// Preview formatted text in a simulated email composer.
interface Props {
  content: string | null;
}

export default function MailSurface({ content }: Props) {
  return (
    <div className="flex h-full flex-col gap-2 text-sm">
      <div className="border-b border-border py-1.5 text-ink-dim">to: —</div>
      <div className="border-b border-border py-1.5 text-ink-dim">subject: —</div>
      <div className="mt-2 flex-1 border-l border-border-strong pl-3 pt-1">
        {content ? (
          <span className="text-ink">{content}</span>
        ) : (
          <span className="text-ink-faint">your words will land here</span>
        )}
      </div>
    </div>
  );
}
