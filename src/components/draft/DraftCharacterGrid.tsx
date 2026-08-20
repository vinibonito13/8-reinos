"use client";

import Image from "next/image";
import type { Character } from "@/lib/types";
import { KINGDOM_BY_NAME } from "@/lib/kingdoms";

export type CharacterDraftStatus =
  | { kind: "available" }
  | { kind: "banned" }
  | { kind: "picked"; team: "A" | "B" };

export function DraftCharacterGrid({
  characters,
  statusFor,
  onSelect,
}: {
  characters: Character[];
  statusFor: (id: string) => CharacterDraftStatus;
  onSelect: (character: Character) => void;
}) {
  return (
    <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
      {characters.map((c) => {
        const status = statusFor(c.id);
        const color = KINGDOM_BY_NAME[c.kingdom]?.color ?? "#a99a87";
        return (
          <button
            key={c.id}
            type="button"
            onClick={() => onSelect(c)}
            className="group relative overflow-hidden rounded-lg border text-left transition-transform active:scale-[0.97]"
            style={{
              borderColor:
                status.kind === "picked"
                  ? status.team === "A"
                    ? "var(--color-gold)"
                    : "var(--color-dusk)"
                  : "var(--color-border)",
            }}
          >
            <div className="relative aspect-[4/5] w-full">
              <Image
                src={`/characters/portrait/${c.id}.jpg`}
                alt={c.name}
                fill
                sizes="(max-width: 640px) 22vw, 11vw"
                className="object-cover"
              />
              {status.kind === "banned" && (
                <>
                  <div
                    aria-hidden
                    className="absolute inset-0 bg-black/55"
                    style={{ filter: "grayscale(1)" }}
                  />
                  <div
                    aria-hidden
                    className="absolute inset-0"
                    style={{
                      backgroundImage:
                        "repeating-linear-gradient(115deg, transparent 0 7px, rgba(0,0,0,0.4) 7px 8px)",
                      mixBlendMode: "multiply",
                    }}
                  />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="font-display text-2xl font-bold text-ember/90">✕</span>
                  </div>
                </>
              )}
              {status.kind === "picked" && (
                <div
                  aria-hidden
                  className="absolute inset-0"
                  style={{ backgroundColor: "rgba(0,0,0,0.4)" }}
                />
              )}
              <span
                aria-hidden
                className="absolute right-1 top-1 h-2 w-2 rounded-full ring-1 ring-black/40"
                style={{ backgroundColor: color }}
              />
              {status.kind === "picked" && (
                <span
                  className="absolute bottom-1 left-1 rounded px-1 py-px text-[9px] font-bold uppercase text-white"
                  style={{ backgroundColor: status.team === "A" ? "var(--color-gold)" : "var(--color-dusk)", color: "#14110F" }}
                >
                  time {status.team}
                </span>
              )}
            </div>
            <p className="truncate px-1 py-1 text-[10.5px] font-semibold leading-tight text-ink">{c.name}</p>
          </button>
        );
      })}
    </div>
  );
}
