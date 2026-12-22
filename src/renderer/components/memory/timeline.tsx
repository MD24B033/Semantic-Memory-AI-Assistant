// Display the interactions behind a memory.
import { useEffect, useMemo, useRef, useState } from 'react';
import type { MemoryWithProvenance } from '../../../shared/types';
import { LocateFixed, RotateCcw } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';

interface Props {
  memories: MemoryWithProvenance[];
  selectedId: string | null;
  onSelect?: (m: MemoryWithProvenance) => void;
}

const MS_DAY = 86_400_000;

/** px per millisecond at scale = 1 → roughly one day per 120px */
const BASE_PX_PER_MS = 120 / MS_DAY;

const MIN_SCALE = 0.02;   // ~ two months across
const MAX_SCALE = 40;     // ~ half an hour across

export default function Timeline({ memories, selectedId, onSelect }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(800);
  const [scale, setScale] = useState(1);
  const [centre, setCentre] = useState<number>(Date.now());
  const [hovered, setHovered] = useState<string | null>(null);
  const reduceMotion = useReducedMotion();
  const drag = useRef<{ x: number; centre: number } | null>(null);

  const points = useMemo(
    () =>
      memories
        .filter((m) => m.occurredAt)
        .map((m) => ({ m, t: new Date(m.occurredAt as string).getTime() }))
        .sort((a, b) => a.t - b.t),
    [memories]
  );
  const pointKey = useMemo(() => points.map((point) => `${point.m.id}:${point.t}`).join('|'), [points]);

  // Start with all data visible and a little room to either side. Once the
  // person takes over with wheel/pan, their position remains untouched.
  useEffect(() => {
    if (points.length) {
      const first = points[0].t;
      const last = points[points.length - 1].t;
      const dataSpan = Math.max(last - first, MS_DAY);
      const comfortableSpan = dataSpan * 1.5;
      setCentre((first + last) / 2);
      setScale(Math.min(MAX_SCALE, Math.max(MIN_SCALE, width / (BASE_PX_PER_MS * comfortableSpan))));
    }
  }, [pointKey, width]);

  useEffect(() => {
    if (!wrapRef.current) return;
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(wrapRef.current);
    return () => ro.disconnect();
  }, []);

  const pxPerMs = BASE_PX_PER_MS * scale;
  const spanMs = width / pxPerMs;
  const from = centre - spanMs / 2;
  const to = centre + spanMs / 2;

  const xOf = (t: number) => (t - from) * pxPerMs;

  // Collapse points that would overlap at this zoom. Zoomed out you see
  // clusters; zoomed in they separate into individual marks.
  const clusters = useMemo(() => {
    const MIN_GAP = 22;
    const out: Array<{ t: number; items: typeof points }> = [];
    for (const p of points) {
      if (p.t < from - spanMs * 0.2 || p.t > to + spanMs * 0.2) continue;
      const last = out[out.length - 1];
      if (last && xOf(p.t) - xOf(last.t) < MIN_GAP) {
        last.items.push(p);
      } else {
        out.push({ t: p.t, items: [p] });
      }
    }
    return out;
  }, [points, from, to, pxPerMs]);

  const ticks = useMemo(() => {
    const steps = [
      3_600_000, 6 * 3_600_000, MS_DAY, 7 * MS_DAY, 30 * MS_DAY,
    ];
    const target = spanMs / 6;
    const step = steps.find((s) => s >= target) ?? steps[steps.length - 1];
    const first = Math.ceil(from / step) * step;
    const out: number[] = [];
    for (let t = first; t < to; t += step) out.push(t);
    return { out, step };
  }, [from, to, spanMs]);

  function onWheel(e: React.WheelEvent) {
    e.preventDefault();
    const rect = wrapRef.current!.getBoundingClientRect();
    const anchorT = from + (e.clientX - rect.left) / pxPerMs;
    const next = Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale * Math.exp(-e.deltaY * 0.002)));
    // keep the time under the cursor fixed
    const nextSpan = width / (BASE_PX_PER_MS * next);
    const frac = (anchorT - from) / spanMs;
    setScale(next);
    setCentre(anchorT - (frac - 0.5) * nextSpan);
  }

  function onPointerDown(e: React.PointerEvent) {
    drag.current = { x: e.clientX, centre };
    (e.target as Element).setPointerCapture(e.pointerId);
  }

  function onPointerMove(e: React.PointerEvent) {
    if (!drag.current) return;
    const dx = e.clientX - drag.current.x;
    setCentre(drag.current.centre - dx / pxPerMs);
  }

  function onPointerUp(e: React.PointerEvent) {
    drag.current = null;
    (e.target as Element).releasePointerCapture(e.pointerId);
  }

  const fmtTick = (t: number) => {
    const d = new Date(t);
    if (ticks.step < MS_DAY) {
      return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    }
    return d.toLocaleDateString([], { day: 'numeric', month: 'short' });
  };

  return (
    <section className="mb-9 select-none" aria-label="memory timeline">
      <div className="mb-3 flex items-baseline justify-between">
        <div>
          <p className="text-sm text-ink">the timeline</p>
          <p className="mt-1 text-xs text-ink-faint">touch a mark to follow it into the notes below</p>
        </div>
        <p className="text-xs text-ink-faint">{points.length} moment{points.length === 1 ? '' : 's'} kept</p>
      </div>
      <div
        ref={wrapRef}
        onWheel={onWheel}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        className="relative h-44 cursor-grab overflow-hidden border-y border-border bg-well active:cursor-grabbing"
      >
        {/* axis */}
        <div className="absolute left-0 right-0 top-1/2 h-px bg-trace" />

        {/* ticks */}
        {ticks.out.map((t) => (
          <div
            key={t}
            className="absolute top-1/2 flex flex-col items-center"
            style={{ left: xOf(t), transform: 'translateX(-50%)' }}
          >
            <div className="h-2 w-px bg-trace" />
            <span className="mt-1 whitespace-nowrap text-[10px] text-ink-faint">
              {fmtTick(t)}
            </span>
          </div>
        ))}

        {/* points */}
        {clusters.map((c) => {
          const many = c.items.length > 1;
          const isHover = c.items.some((i) => i.m.id === hovered);
          const isSelected = c.items.some((i) => i.m.id === selectedId);
          return (
            <button
              key={c.t}
              onMouseEnter={() => setHovered(c.items[0].m.id)}
              onMouseLeave={() => setHovered(null)}
              onClick={() => !many && onSelect?.(c.items[0].m)}
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 rounded-full"
              style={{
                left: xOf(c.t),
                width: many ? 16 : isHover || isSelected ? 12 : 8,
                height: many ? 16 : isHover || isSelected ? 12 : 8,
                background: isSelected ? '#a9ed48' : isHover ? '#91a865' : many ? '#71854c' : '#52613e',
              }}
              aria-label={
                many ? `${c.items.length} memories` : c.items[0].m.content
              }
            >
              {isSelected && (
                <motion.span
                  layoutId="memory-trace"
                  initial={reduceMotion ? false : { opacity: 0, scale: 0.6 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                  className="absolute -inset-2 rounded-full border border-accent"
                />
              )}
              {many && (
                <span className="pointer-events-none absolute inset-0 flex items-center
                                 justify-center text-[9px] font-medium text-black">
                  {c.items.length}
                </span>
              )}
            </button>
          );
        })}

        {/* hover card */}
        {hovered &&
          (() => {
            const hit = clusters.find((c) => c.items.some((i) => i.m.id === hovered));
            if (!hit) return null;
            const m = hit.items[0].m;
            return (
              <div
                className="pointer-events-none absolute z-10 max-w-[240px] -translate-x-1/2
                           border border-border bg-surface p-3
                           text-xs text-ink-dim"
                style={{ left: xOf(hit.t), top: '52%' }}
              >
                {hit.items.length > 1 ? (
                  <span className="text-ink-dim">
                    {hit.items.length} memories here. zoom in to separate them.
                  </span>
                ) : (
                  <>
                    <p>{m.content}</p>
                    <p className="mt-1 text-ink-faint">
                      {new Date(m.occurredAt as string).toLocaleString()}
                      {m.useCase !== 'global' && ` in ${m.useCase}`}
                    </p>
                  </>
                )}
              </div>
            );
          })()}
      </div>

      <div className="mt-3 flex items-center gap-4 text-xs text-ink-faint">
        <span className="flex items-center gap-1.5"><LocateFixed size={13} /> scroll to zoom, drag to look around</span>
        <button
          onClick={() => {
            if (!points.length) return;
            setScale(1);
            setCentre((points[0].t + points[points.length - 1].t) / 2);
          }}
          className="flex items-center gap-1.5 hover:text-ink"
        >
          <RotateCcw size={13} /> reset view
        </button>
      </div>
    </section>
  );
}
