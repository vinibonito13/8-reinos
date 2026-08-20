"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { getActiveActions, getTeamPicks } from "@/lib/draft-state";
import type { DraftActionRow } from "@/lib/draft-state";
import { getCharacterById } from "@/lib/characters";
import { KINGDOM_BY_NAME } from "@/lib/kingdoms";
import type { PlayerRow, RoomRow, SeatRow } from "@/lib/supabase/room-types";
import { seatTeam } from "@/lib/supabase/room-types";

/**
 * Tela de fechamento — o "troféu" da sessão. Reaproveita o motivo visual do
 * mapa (já usado no herói da tela inicial) pra fechar o mesmo arco visual
 * que abriu a experiência, e o cartão de personagem do compêndio (portrait +
 * véu na cor do reino) pra manter uma única linguagem de card no produto
 * inteiro em vez de inventar um terceiro estilo só pra essa tela.
 */
export function ResultScreen({
  room,
  players,
  seats,
  actions,
  code,
}: {
  room: RoomRow;
  players: PlayerRow[];
  seats: SeatRow[];
  actions: DraftActionRow[];
  code: string;
}) {
  const [copied, setCopied] = useState(false);
  const judgeName = players.find((p) => p.id === room.judge_player_id)?.nickname ?? "Juiz";

  const picksA = getTeamPicks(actions, "A");
  const picksB = getTeamPicks(actions, "B");
  const banned = getActiveActions(actions)
    .filter((a) => a.action === "ban")
    .sort((a, b) => a.step_index - b.step_index)
    .map((a) => getCharacterById(a.character_id))
    .filter((c): c is NonNullable<typeof c> => !!c);

  function rosterFor(team: "A" | "B") {
    return seats
      .filter((s) => seatTeam(s) === team)
      .sort((a, b) => a.seat_index - b.seat_index)
      .map((s) => {
        const pick = (team === "A" ? picksA : picksB).find((a) => a.seat_index === s.seat_index);
        const character = pick ? getCharacterById(pick.character_id) : null;
        const owner = players.find((p) => p.id === s.occupant_player_id)?.nickname ?? null;
        const controller = players.find((p) => p.id === s.controlled_by_player_id)?.nickname ?? null;
        return { seatIndex: s.seat_index, character, owner, controller };
      });
  }

  function shareText() {
    const lines = [`8 Reinos — Resultado (sala ${code})`, ""];
    for (const [label, roster] of [["Time A", rosterFor("A")], ["Time B", rosterFor("B")]] as const) {
      lines.push(label);
      for (const r of roster) {
        lines.push(`${r.seatIndex + 1}. ${r.owner ?? "—"} — ${r.character?.name ?? "?"}`);
      }
      lines.push("");
    }
    if (banned.length > 0) {
      lines.push(`Banidos: ${banned.map((c) => c.name).join(", ")}`);
    }
    return lines.join("\n").trim();
  }

  async function handleShare() {
    try {
      await navigator.clipboard.writeText(shareText());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard indisponível (ex.: contexto não seguro) — falha em silêncio,
      // não é crítico o suficiente pra um estado de erro dedicado.
    }
  }

  return (
    <div>
      <div className="relative overflow-hidden rounded-2xl border border-border">
        <div aria-hidden className="absolute inset-0 -z-10">
          <Image src="/mapa-8-reinos.jpg" alt="" fill className="object-cover opacity-25" />
          <div
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(ellipse 640px 360px at 50% 15%, transparent, var(--color-bg) 75%), linear-gradient(180deg, color-mix(in srgb, var(--color-bg) 45%, transparent), var(--color-bg) 94%)",
            }}
          />
        </div>
        <div className="result-rise relative px-5 py-9 text-center sm:px-8 sm:py-11">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold-strong">Partida encerrada</p>
          <h1 className="mt-2 font-display text-3xl font-bold text-ink sm:text-4xl">Resultado</h1>
          <p className="mt-2 text-[13px] text-muted">
            Sala {code} · homologado por <span className="text-ink">{judgeName}</span>
          </p>
          <button
            type="button"
            onClick={handleShare}
            className="mt-5 inline-flex items-center gap-2 rounded-full border border-gold/40 px-5 py-2 text-[12.5px] font-semibold text-gold-strong transition-colors hover:bg-gold/10"
          >
            {copied ? "Copiado ✓" : "Compartilhar resultado"}
          </button>
        </div>
      </div>

      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        {(["A", "B"] as const).map((team, teamIdx) => {
          const accent = team === "A" ? "var(--color-gold)" : "var(--color-dusk)";
          return (
            <div key={team}>
              <div className="mb-3 flex items-center gap-2">
                <span aria-hidden className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: accent }} />
                <p className="font-display text-lg font-semibold text-ink">Time {team}</p>
              </div>
              <div className="flex flex-col gap-2.5">
                {rosterFor(team).map((r, i) => {
                  const color = r.character ? (KINGDOM_BY_NAME[r.character.kingdom]?.color ?? "#a99a87") : "#a99a87";
                  return (
                    <div
                      key={r.seatIndex}
                      className="result-rise flex items-center gap-3 overflow-hidden rounded-xl border border-border bg-surface-2 p-2.5"
                      style={{ animationDelay: `${(teamIdx * 3 + i) * 60 + 120}ms` }}
                    >
                      <div className="relative h-16 w-13 shrink-0 overflow-hidden rounded-lg" style={{ width: 52, height: 65 }}>
                        {r.character ? (
                          <>
                            <Image src={`/characters/portrait/${r.character.id}.jpg`} alt="" fill sizes="52px" className="object-cover" />
                            <div
                              aria-hidden
                              className="pointer-events-none absolute inset-0"
                              style={{ background: `linear-gradient(180deg, transparent 55%, color-mix(in srgb, ${color} 35%, black 70%) 100%)` }}
                            />
                          </>
                        ) : (
                          <div className="flex h-full items-center justify-center bg-surface-3 text-muted/50">?</div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        {r.character ? (
                          <Link href={`/personagem/${r.character.id}`} className="truncate font-display text-[15px] font-semibold text-ink hover:text-gold-strong">
                            {r.character.name}
                          </Link>
                        ) : (
                          <p className="text-[13px] text-muted">assento vazio</p>
                        )}
                        {r.character && (
                          <p className="truncate text-[10.5px] uppercase tracking-wide text-muted">{r.character.kingdom}</p>
                        )}
                        <p className="mt-0.5 truncate text-[12px] text-ink/80">
                          {r.owner ?? "—"}
                          {r.controller && r.controller !== r.owner ? ` (por ${r.controller})` : ""}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {banned.length > 0 && (
        <div className="mt-6">
          <p className="mb-2 text-[10.5px] font-semibold uppercase tracking-widest text-muted">
            Banidos durante o draft ({banned.length})
          </p>
          <div className="flex flex-wrap gap-2">
            {banned.map((c) => (
              <div key={c.id} className="flex items-center gap-1.5 rounded-full border border-border bg-surface-2 py-1 pl-1 pr-3">
                <div className="relative h-6 w-6 shrink-0 overflow-hidden rounded-full" style={{ filter: "grayscale(1)" }}>
                  <Image src={`/characters/portrait/${c.id}.jpg`} alt="" fill sizes="24px" className="object-cover opacity-70" />
                </div>
                <span className="text-[11.5px] text-muted">{c.name}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="mt-9 flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
        <Link href="/compendio" className="text-[12.5px] font-medium text-gold-strong hover:text-gold">
          Ver compêndio
        </Link>
        <Link href="/" className="text-[12.5px] font-medium text-muted hover:text-ink">
          ← início
        </Link>
      </div>
    </div>
  );
}
