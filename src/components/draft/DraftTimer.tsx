export function DraftTimer({ remainingMs, paused }: { remainingMs: number | null; paused: boolean }) {
  if (remainingMs === null) return null;
  const seconds = Math.max(0, Math.ceil(remainingMs / 1000));
  const urgent = seconds <= 10 && !paused;

  return (
    <div
      className="flex items-center gap-2 rounded-full border px-3 py-1.5"
      style={{
        borderColor: urgent ? "var(--color-ember)" : "var(--color-border)",
        backgroundColor: urgent ? "color-mix(in srgb, var(--color-ember) 14%, transparent)" : "var(--color-surface-2)",
      }}
    >
      <span
        aria-hidden
        className="h-1.5 w-1.5 rounded-full"
        style={{ backgroundColor: paused ? "var(--color-muted)" : urgent ? "var(--color-ember)" : "var(--color-gold)" }}
      />
      <span
        className="font-display text-sm font-bold tabular-nums"
        style={{ color: urgent ? "var(--color-ember)" : "var(--color-ink)" }}
      >
        {paused ? "pausado" : `${seconds}s`}
      </span>
    </div>
  );
}
