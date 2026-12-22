import type { AssistantResponse } from '../../../shared/types';
import * as Collapsible from '@radix-ui/react-collapsible';
import { ChevronDown, CircleDashed } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';

interface Props {
  response: AssistantResponse | null;
  pending: boolean;
}

export default function ResponseCard({ response, pending }: Props) {
  const reduceMotion = useReducedMotion();

  if (pending) {
    return <p className="mt-8 text-sm text-ink-faint">following the thread through your past dictations…</p>;
  }

  if (!response) {
    return <p className="mt-8 text-sm text-ink-faint">an answer will keep its trail attached.</p>;
  }

  return (
    <motion.section
      initial={reduceMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
      className="mt-8 border-l-2 border-accent bg-surface px-5 py-5 text-sm"
    >
      <p className="mb-3 text-xs text-ink-faint">here’s what i found</p>
      <p className={response.abstained ? 'leading-7 text-ink-dim' : 'text-[16px] leading-7 text-ink'}>
        {response.text}
      </p>

      {response.usedMemories.length > 0 && (
        <Collapsible.Root className="mt-6 border-t border-border pt-4">
          <Collapsible.Trigger className="group flex w-full items-center justify-between text-left text-xs text-ink-dim hover:text-ink">
            <span>show the {response.usedMemories.length} memor{response.usedMemories.length === 1 ? 'y' : 'ies'} behind this</span>
            <ChevronDown aria-hidden="true" size={15} className="transition-transform group-data-[state=open]:rotate-180" />
          </Collapsible.Trigger>
          <Collapsible.Content className="overflow-hidden data-[state=open]:animate-accordion-down data-[state=closed]:animate-accordion-up">
            <ul className="mt-4 border-l border-trace-dim">
              {response.usedMemories.map((m, i) => (
                <li key={i} className="relative py-2 pl-5 text-sm leading-6 text-ink-dim">
                  <CircleDashed aria-hidden="true" size={12} className="absolute -left-[7px] top-[14px] bg-surface text-trace" />
                  {m}
                </li>
              ))}
            </ul>
          </Collapsible.Content>
        </Collapsible.Root>
      )}
    </motion.section>
  );
}
