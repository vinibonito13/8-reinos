import Image from "next/image";
import type { Character } from "@/lib/types";
import { KINGDOM_BY_NAME } from "@/lib/kingdoms";

export function TeamPanel({
  team,
  teamSize,
  picks,
  activeSeatIndex,
}: {
  team: "A" | "B";
  teamSize: number;
  picks: { seatIndex: number; character: Character | undefined }[];
  activeSeatIndex: number | null;
}) {
  const accent = team === "A" ? "var(--color-gold)" : "var(--color-dusk)";
  const slots = Array.from({ length: teamSize }, (_, i) => picks.find((p) => p.seatIndex === i));

  return (
    <div>
      <p className="mb-1.5 text-[10.5px] font-semibold uppercase tracking-widest text-muted">Time {team}</p>
      <div className="flex gap-1.5">
        {slots.map((slot, i) => (
          <div
            key={i}
            className="relative aspect-[4/5] flex-1 overflow-hidden rounded-md border"
            style={{
              borderColor: i === activeSeatIndex ? accent : "var(--color-border)",
              boxShadow: i === activeSeatIndex ? `0 0 0 1px ${accent}` : undefined,
            }}
          >
            {slot?.character ? (
              <Image src={`/characters/portrait/${slot.character.id}.jpg`} alt={slot.character.name} fill sizes="80px" className="object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center bg-surface-2 text-lg text-muted/50">?</div>
            )}
            {slot?.character && (
              <span
                aria-hidden
                className="absolute right-0.5 top-0.5 h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: KINGDOM_BY_NAME[slot.character.kingdom]?.color ?? "#a99a87" }}
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
