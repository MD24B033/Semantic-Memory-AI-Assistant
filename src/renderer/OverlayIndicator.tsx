// Render the compact status surface outside the main workspace.
// Content rendered inside the overlay window. The overlay's own
// show/hide (driven by startDictation/stopDictation) is the only state
// signal for now — this is a static listening indicator.
export default function OverlayIndicator() {
  return (
    <div className="flex h-screen w-screen items-center justify-center gap-2 border border-border bg-bg/95 backdrop-blur">
      <span className="h-2 w-2 animate-pulse rounded-full bg-accent" />
      <span className="text-sm lowercase text-ink">listening…</span>
    </div>
  );
}
