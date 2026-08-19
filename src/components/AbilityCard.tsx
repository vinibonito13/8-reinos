import type { Ability } from "@/lib/types";
import { AbilityText } from "./AbilityText";

const RESOURCE_GLYPH: Record<string, string> = {
  mana: "◆",
  vida: "♥",
};

export function AbilityCard({ ability }: { ability: Ability }) {
  const isFree = ability.cost.value === 0;
  return (
    <div
      className="rounded-lg border p-4"
      style={{
        borderColor: ability.ultimate ? "color-mix(in srgb, var(--color-gold) 55%, transparent)" : "var(--color-border)",
        backgroundColor: ability.ultimate ? "color-mix(in srgb, var(--color-gold) 7%, var(--color-surface))" : "var(--color-surface)",
      }}
    >
      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <h3 className="font-display text-[15px] font-bold tracking-wide text-ink">{ability.name}</h3>
        <span
          className="whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11.5px] font-semibold tabular-nums"
          style={{
            borderColor: "var(--color-border)",
            color: isFree ? "var(--color-muted)" : "var(--color-gold-strong)",
          }}
        >
          {isFree ? "grátis" : `${RESOURCE_GLYPH[ability.cost.resource] ?? ""} ${ability.cost.value} ${ability.cost.resource}`}
        </span>
      </div>

      {ability.ultimate && (
        <p className="mb-1.5 text-[10.5px] font-semibold uppercase tracking-widest" style={{ color: "var(--color-gold-strong)" }}>
          Ultimate
        </p>
      )}

      <div className="text-[13.5px] leading-relaxed text-ink/90">
        <AbilityText text={ability.description} />
      </div>

      {ability.tags.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-1">
          {ability.tags.map((t) => (
            <span
              key={t}
              className="rounded-full px-2 py-0.5 text-[10px] font-medium capitalize text-muted"
              style={{ backgroundColor: "var(--color-surface-2)" }}
            >
              {t}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
