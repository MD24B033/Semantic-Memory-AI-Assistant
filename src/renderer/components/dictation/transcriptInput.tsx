import { useEffect, useRef, useState } from 'react';
import { CornerDownLeft, Send } from 'lucide-react';
import { Button } from '../ui/button';

interface Props {
  value?: string;
  onChange?: (value: string) => void;
  onSubmit?: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  submitLabel?: string;
  maxHeight?: number;
  className?: string;
}

export default function TranscriptBox({
  value,
  onChange,
  onSubmit,
  placeholder = "paste a transcript, or type as if you'd just spoken it",
  disabled = false,
  submitLabel = 'send',
  maxHeight = 220,
  className = '',
}: Props) {
  const [internal, setInternal] = useState('');
  const [focused, setFocused] = useState(false);
  const ref = useRef<HTMLTextAreaElement>(null);

  const controlled = value !== undefined;
  const text = controlled ? value : internal;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, maxHeight)}px`;
  }, [text, maxHeight]);

  function set(next: string) {
    if (!controlled) setInternal(next);
    onChange?.(next);
  }

  function submit() {
    const trimmed = text.trim();
    if (!trimmed || disabled) return;
    onSubmit?.(trimmed);
    if (!controlled) setInternal('');
  }

  const words = text.trim() ? text.trim().split(/\s+/).length : 0;

  return (
    <div className={className}>
      <div
        onClick={() => ref.current?.focus()}
        className={`cursor-text border-y bg-well px-5 py-4 ${focused ? 'border-border-strong shadow-[inset_3px_0_0_var(--semantic-memory-accent)]' : 'border-border'} ${disabled ? 'opacity-60' : ''}`}
      >
        <div className="mb-3 flex items-center justify-between text-xs">
          <span className="text-ink-dim">what you want to say</span>
          <span className="text-ink-faint">plain words are enough</span>
        </div>
        <textarea
          ref={ref}
          value={text}
          onChange={(e) => set(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
              e.preventDefault();
              submit();
            }
          }}
          disabled={disabled}
          rows={3}
          placeholder={placeholder}
          className="w-full resize-none border-none bg-transparent text-[16px]
                     leading-7 text-ink outline-none placeholder:text-ink-faint"
        />

        <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
          <span className="flex items-center gap-1.5 text-xs text-ink-faint">
            {words ? `${words} ${words === 1 ? 'word' : 'words'}` : 'ready when you are'}
            <span className="ml-2 inline-flex items-center gap-1 text-ink-faint"><CornerDownLeft size={12} /> ⌘ enter</span>
          </span>

          {onSubmit && (
            <Button
              onClick={(e) => {
                e.stopPropagation();
                submit();
              }}
              disabled={disabled || !text.trim()}
              size="sm"
              className="px-3 py-2"
            >
              <Send aria-hidden="true" size={13} />
              {submitLabel}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
