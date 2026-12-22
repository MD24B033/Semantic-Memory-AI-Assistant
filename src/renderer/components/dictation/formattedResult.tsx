// Show the formatted transcript for a single dictation.
import type { Interaction } from '../../../shared/types';
import { Check } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';

interface Props {
  interaction: Interaction | null;
  appContext: string;
}

export default function FormattedResult({ interaction, appContext }: Props) {
  const reduceMotion = useReducedMotion();
  if (!interaction?.formattedText) return null;

  return (
    <motion.section
      initial={reduceMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
      aria-live="polite"
      className="border-l-2 border-accent bg-surface px-5 py-4"
    >
      <div className="flex items-center gap-2 text-xs text-accent">
        <Check aria-hidden="true" size={14} strokeWidth={2.2} />
        ready for {appContext}
      </div>
      <p className="mt-3 text-[15px] leading-6 text-ink">{interaction.formattedText}</p>
    </motion.section>
  );
}
