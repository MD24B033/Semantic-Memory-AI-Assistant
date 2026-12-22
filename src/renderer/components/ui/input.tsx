// Share text field styling across workspace forms.
import * as React from 'react';
import { cn } from '../../lib/utils';

const inputClass =
  'w-full border-b border-border bg-transparent px-0 py-2 text-sm text-ink outline-none placeholder:text-ink-faint focus:border-accent disabled:cursor-not-allowed disabled:opacity-50';

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<'input'>>(
  ({ className, type, ...props }, ref) => (
    <input type={type} className={cn(inputClass, className)} ref={ref} {...props} />
  )
);
Input.displayName = 'Input';

const Textarea = React.forwardRef<HTMLTextAreaElement, React.ComponentProps<'textarea'>>(
  ({ className, ...props }, ref) => (
    <textarea className={cn(inputClass, 'resize-none leading-relaxed', className)} ref={ref} {...props} />
  )
);
Textarea.displayName = 'Textarea';

export { Input, Textarea, inputClass };
