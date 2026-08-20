"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import type { Character } from "@/lib/types";
import { KINGDOM_BY_NAME } from "@/lib/kingdoms";
import { RadarChart } from "@/components/RadarChart";
import { AbilityCard } from "@/components/AbilityCard";
import { KingdomBadge } from "@/components/KingdomBadge";
import type { CharacterDraftStatus } from "./DraftCharacterGrid";

export function DraftInspector({
  character,
  status,
  actionable,
  actionLabel,
  onConfirm,
  onClose,
  operatingAsLabel,
}: {
  character: Character;
  status: CharacterDraftStatus;
  actionable: boolean;
  actionLabel: "Banir" | "Escolher" | null;
  onConfirm: () => void;
  onClose: () => void;
  operatingAsLabel?: string;
}) {
  const color = KINGDOM_BY_NAME[character.kingdom]?.color ?? "#a99a87";
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`Ficha de ${character.name}`}
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full overflow-y-auto rounded-t-2xl border-t border-border bg-bg sm:max-w-lg sm:rounded-2xl sm:border"
        onClick={(e) => e.stopPropagation()}
      >
        {operatingAsLabel && (
          <div className="bg-dusk/15 px-4 py-1.5 text-center text-[11.5px] font-medium text-dusk">
            agindo como {operatingAsLabel}
          </div>
        )}

        <div className="flex items-start gap-3 p-4">
          <div className="relative h-20 w-16 shrink-0 overflow-hidden rounded-lg border border-border">
            <Image src={`/characters/portrait/${character.id}.jpg`} alt="" fill sizes="64px" className="object-cover" />
          </div>
          <div className="min-w-0 flex-1">
            <KingdomBadge kingdom={character.kingdom} />
            <h2 className="mt-1 truncate font-display text-2xl font-bold text-ink">{character.name}</h2>
            <p className="text-[12px] text-muted">Alcance {character.range}</p>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="shrink-0 rounded-full border border-border px-2.5 py-1.5 text-xs text-muted hover:text-ink"
          >
            ✕
          </button>
        </div>

        {status.kind !== "available" && (
          <div className="mx-4 mb-2 rounded-lg border border-border bg-surface-2 px-3 py-2 text-[12px] text-muted">
            {status.kind === "banned" ? "Banido — fora da partida." : `Já escolhido pelo time ${status.team}.`}
          </div>
        )}

        <div className="flex justify-center px-4">
          <RadarChart stats={character.stats} color={color} characterName={character.name} />
        </div>

        <div className="grid gap-2.5 p-4 pt-2">
          {character.abilities.map((ability) => (
            <AbilityCard key={ability.slot} ability={ability} />
          ))}
        </div>

        {actionable && actionLabel && (
          <div className="sticky bottom-0 border-t border-border bg-bg p-4">
            <button
              type="button"
              onClick={onConfirm}
              className="w-full rounded-full py-3 text-[15px] font-semibold"
              style={{
                backgroundColor: actionLabel === "Banir" ? "var(--color-ember)" : "var(--color-gold)",
                color: "#14110F",
              }}
            >
              {actionLabel} {character.name}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
