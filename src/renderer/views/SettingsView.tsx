import { useCallback, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { semanticMemory } from '../lib/ipc';
import type { SettingsStatus } from '../../shared/types';
import ModelStatus from '../components/settings/modelStatus';
import DatabaseStatus from '../components/settings/databaseStatus';
import CountsStatus from '../components/settings/countsStatus';
import LastExtractionStatus from '../components/settings/lastExtractionStatus';
import UsageStatus from '../components/settings/usageStatus';
import PatternThresholdControl from '../components/settings/patternThresholdControl';
import ExtractionToggle from '../components/settings/extractionToggle';
import ExportAction from '../components/settings/exportAction';
import ResetSection from '../components/settings/resetSection';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-b border-border py-7 first:pt-0">
      <p className="mb-4 text-xs text-ink-faint">{title}</p>
      {children}
    </section>
  );
}

export default function SettingsView() {
  const [status, setStatus] = useState<SettingsStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setStatus(await semanticMemory.getSettingsStatus());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'could not load settings');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function savePatternThreshold(value: number) {
    await semanticMemory.setPatternThreshold(value);
    await load();
  }

  async function toggleExtraction(enabled: boolean) {
    await semanticMemory.setExtractionEnabled(enabled);
    await load();
  }

  async function handleResetMemories() {
    await semanticMemory.resetMemories();
    await load();
  }

  async function handleResetMemoriesAndInteractions() {
    await semanticMemory.resetMemoriesAndInteractions();
    await load();
  }

  async function handleResetDatabase() {
    await semanticMemory.resetDatabase();
    // the assistant restarts itself after this — there's nothing left here to refresh.
  }

  return (
    <div className="mx-auto min-h-full w-full max-w-3xl px-8 py-8 lg:px-12">
      <header className="mb-8 max-w-xl">
        <p className="text-xs text-ink-faint">settings</p>
        <h1 className="mt-2 text-[28px] font-normal leading-tight tracking-[-0.035em] text-ink">
          how the assistant is set up.
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-dim">
          what&apos;s stored, what&apos;s running, and the few things worth changing.
        </p>
      </header>

      {error && (
        <p role="alert" className="mb-6 border-l-2 border-danger pl-3 text-sm text-danger">
          the assistant couldn&apos;t open settings. {error}
        </p>
      )}
      {loading && <p className="text-sm text-ink-faint">reading how things stand…</p>}

      {status && (
        <div>
          <Section title="model">
            <ModelStatus name={status.model.name} apiKeyPresent={status.model.apiKeyPresent} />
          </Section>

          <Section title="database">
            <DatabaseStatus path={status.database.path} sizeBytes={status.database.sizeBytes} />
          </Section>

          <Section title="what's stored">
            <CountsStatus counts={status.counts} />
          </Section>

          <Section title="last extraction">
            <LastExtractionStatus lastExtraction={status.lastExtraction} />
          </Section>

          <Section title="model usage">
            <UsageStatus usage={status.usage} />
          </Section>

          <Section title="controls">
            <div className="space-y-6">
              <PatternThresholdControl
                value={status.settings.patternThreshold}
                onSave={savePatternThreshold}
              />
              <ExtractionToggle
                enabled={status.settings.extractionEnabled}
                onChange={toggleExtraction}
              />
            </div>
          </Section>

          <Section title="export">
            <ExportAction onExport={() => semanticMemory.exportData()} />
          </Section>

          <section className="py-7">
            <p className="mb-4 text-xs text-ink-faint">reset</p>
            <ResetSection
              onResetMemories={handleResetMemories}
              onResetMemoriesAndInteractions={handleResetMemoriesAndInteractions}
              onResetDatabase={handleResetDatabase}
            />
          </section>
        </div>
      )}
    </div>
  );
}
