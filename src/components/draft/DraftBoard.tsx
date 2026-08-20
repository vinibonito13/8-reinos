"use client";

import { useEffect, useRef, useState } from "react";
import { buildDraftFormat } from "@/lib/draft-format";
import {
  getActiveActions,
  getCurrentStepIndex,
  getCurrentStepAnchor,
  getTeamPicks,
  getUnavailableCharacterIds,
  computeDeadlineMs,
} from "@/lib/draft-state";
import type { DraftActionRow } from "@/lib/draft-state";
import { getAllCharacters, getCharacterById } from "@/lib/characters";
import type { RoomRow, PlayerRow, SeatRow } from "@/lib/supabase/room-types";
import { roomFormat, seatTeam } from "@/lib/supabase/room-types";
import { useCountdown } from "@/lib/use-countdown";
import { applyTimeoutIfExpired, submitDraftAction } from "@/lib/supabase/room-actions";
import { DraftCharacterGrid, type CharacterDraftStatus } from "./DraftCharacterGrid";
import { DraftInspector } from "./DraftInspector";
import { DraftTimer } from "./DraftTimer";
import { TeamPanel } from "./TeamPanel";
import { ResultScreen } from "./ResultScreen";

const ALL_CHARACTERS = getAllCharacters();

export function DraftBoard({
  room,
  players,
  seats,
  actions,
  myPlayerId,
  onlineIds,
  code,
}: {
  room: RoomRow;
  players: PlayerRow[];
  seats: SeatRow[];
  actions: DraftActionRow[];
  myPlayerId: string | null;
  onlineIds: Set<string>;
  code: string;
}) {
  const finished = room.status === "finished";

  const format = buildDraftFormat(roomFormat(room).mode);
  const currentIndex = getCurrentStepIndex(actions);
  const currentStep = format.steps[currentIndex] ?? null;
  const complete = currentStep === null;

  const currentSeat = currentStep
    ? seats.find((s) => seatTeam(s) === currentStep.team && s.seat_index === currentStep.seat)
    : null;
  const controllerName = currentSeat ? players.find((p) => p.id === currentSeat.controlled_by_player_id)?.nickname : null;
  const occupantName = currentSeat ? players.find((p) => p.id === currentSeat.occupant_player_id)?.nickname : null;
  const isMyTurn = !!currentSeat && currentSeat.controlled_by_player_id === myPlayerId;
  const operatingForSomeoneElse = isMyTurn && currentSeat?.occupant_player_id !== currentSeat?.controlled_by_player_id;
  const controllerOnline = currentSeat?.controlled_by_player_id ? onlineIds.has(currentSeat.controlled_by_player_id) : false;

  const anchor = getCurrentStepAnchor(room.drafting_started_at, room.created_at, actions);
  const deadlineMs = complete ? null : computeDeadlineMs(anchor, room.timer_pause_offset_seconds);
  const paused = !!room.timer_paused_at;
  const { remainingMs, expired } = useCountdown(deadlineMs, paused);

  const lastNudgedIndex = useRef(-1);
  useEffect(() => {
    if (complete || paused || !expired) return;
    if (lastNudgedIndex.current === currentIndex) return;
    lastNudgedIndex.current = currentIndex;
    applyTimeoutIfExpired(room.id).catch(() => {});
  }, [expired, complete, paused, currentIndex, room.id]);

  const unavailable = getUnavailableCharacterIds(actions);
  function statusFor(id: string): CharacterDraftStatus {
    if (!unavailable.has(id)) return { kind: "available" };
    const action = getActiveActions(actions).find((a) => a.character_id === id);
    if (action?.action === "ban") return { kind: "banned" };
    return { kind: "picked", team: (action?.team as "A" | "B") ?? "A" };
  }

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = selectedId ? getCharacterById(selectedId) : undefined;
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleConfirm() {
    if (!selected || !currentStep || !myPlayerId) return;
    setSubmitting(true);
    setError(null);
    try {
      await submitDraftAction({
        roomId: room.id,
        actorPlayerId: myPlayerId,
        stepIndex: currentIndex,
        characterId: selected.id,
      });
      setSelectedId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "não deu pra confirmar");
    } finally {
      setSubmitting(false);
    }
  }

  const picksA = getTeamPicks(actions, "A").map((a) => ({ seatIndex: a.seat_index, character: getCharacterById(a.character_id) }));
  const picksB = getTeamPicks(actions, "B").map((a) => ({ seatIndex: a.seat_index, character: getCharacterById(a.character_id) }));
  const remaining = ALL_CHARACTERS.length - unavailable.size;

  if (finished) {
    return <ResultScreen room={room} players={players} seats={seats} actions={actions} code={code} />;
  }

  return (
    <div>
      {complete ? (
        <div className="rounded-xl border border-gold/30 bg-gold/10 p-5 text-center">
          <p className="font-display text-lg text-ink">Draft completo</p>
          <p className="mt-1 text-[13px] text-muted">Aguardando revisão do juiz.</p>
        </div>
      ) : (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface p-3">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-muted">
              Vez de {currentStep.action === "ban" ? "banir" : "escolher"}
            </p>
            <p className="truncate font-display text-base font-semibold text-ink">
              Time {currentStep.team} · {controllerName ?? "assento vazio"}
              {occupantName && occupantName !== controllerName ? ` (por ${occupantName})` : ""}
              {!controllerOnline && <span className="ml-1.5 text-[11px] font-normal text-ember">offline</span>}
            </p>
          </div>
          <DraftTimer remainingMs={remainingMs} paused={paused} />
        </div>
      )}

      {isMyTurn && !complete && (
        <p className="mb-3 text-[12.5px] text-gold-strong">
          {operatingForSomeoneElse ? `Sua vez — agindo por ${occupantName}. ` : "Sua vez. "}
          Toque num personagem pra abrir a ficha e {currentStep!.action === "ban" ? "banir" : "escolher"}.
        </p>
      )}
      {error && <p className="mb-3 rounded-lg border border-ember/40 bg-ember/10 px-3 py-2 text-[12.5px] text-ink">{error}</p>}

      <div className="mb-4 grid grid-cols-2 gap-3">
        <TeamPanel team="A" teamSize={format.teamSize} picks={picksA} activeSeatIndex={!complete && currentStep!.team === "A" && currentStep!.action === "pick" ? currentStep!.seat : null} />
        <TeamPanel team="B" teamSize={format.teamSize} picks={picksB} activeSeatIndex={!complete && currentStep!.team === "B" && currentStep!.action === "pick" ? currentStep!.seat : null} />
      </div>

      <p className="mb-2 text-[12px] text-muted">{remaining} de {ALL_CHARACTERS.length} personagens restantes</p>

      <DraftCharacterGrid characters={ALL_CHARACTERS} statusFor={statusFor} onSelect={(c) => setSelectedId(c.id)} />

      {selected && (
        <DraftInspector
          character={selected}
          status={statusFor(selected.id)}
          actionable={isMyTurn && !complete && !unavailable.has(selected.id) && !submitting}
          actionLabel={!complete && currentStep ? (currentStep.action === "ban" ? "Banir" : "Escolher") : null}
          operatingAsLabel={operatingForSomeoneElse ? occupantName ?? undefined : undefined}
          onConfirm={handleConfirm}
          onClose={() => setSelectedId(null)}
        />
      )}
    </div>
  );
}
