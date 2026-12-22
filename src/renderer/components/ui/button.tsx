import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-35',
  {
    variants: {
      variant: {
        primary: 'bg-accent px-3 py-2 text-[var(--semantic-memory-accent-foreground)] hover:bg-[#baf360]',
        quiet: 'px-1 py-1 text-ink-dim hover:text-ink',
        outline: 'border border-border-strong px-3 py-2 text-ink hover:border-accent hover:text-accent',
        danger: 'px-1 py-1 text-ink-dim hover:text-danger',
        destructive: 'border border-danger/50 px-3 py-2 text-danger hover:border-danger hover:bg-danger/10',
      },
      size: {
        default: '',
        sm: 'text-xs',
        icon: 'h-8 w-8',
      },
    },
    defaultVariants: { variant: 'primary', size: 'default' },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
  }
);
Button.displayName = 'Button';

export { Button, buttonVariants };
