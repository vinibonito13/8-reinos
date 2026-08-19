import { KINGDOM_BY_NAME } from "@/lib/kingdoms";

export function KingdomBadge({ kingdom, size = "sm" }: { kingdom: string; size?: "sm" | "md" }) {
  const info = KINGDOM_BY_NAME[kingdom];
  const color = info?.color ?? "var(--color-muted)";
  const dim = size === "sm" ? "text-[11px] px-2 py-0.5" : "text-xs px-2.5 py-1";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-semibold uppercase tracking-wide ${dim}`}
      style={{
        color,
        backgroundColor: `color-mix(in srgb, ${color} 16%, transparent)`,
        border: `1px solid color-mix(in srgb, ${color} 45%, transparent)`,
      }}
    >
      <span aria-hidden className="inline-block h-1.5 w-1.5 rounded-full" style={{ backgroundColor: color }} />
      {kingdom}
    </span>
  );
}
