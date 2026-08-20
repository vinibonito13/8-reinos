"use client";

import { useState } from "react";
import Image from "next/image";
import { buildDraftFormat } from "@/lib/draft-format";
import {
  getActiveActions,
  getCurrentStepIndex,
  getCurrentStepAnchor,
  getUnavailableCharacterIds,
  computeDeadlineMs,
} from "@/lib/draft-state";
import type { DraftActionRow } from "@/lib/draft-state";
import { getAllCharacters, getCharacterById } from "@/lib/characters";
import type { RoomRow, PlayerRow, SeatRow } from "@/lib/supabase/room-types";
import { roomFormat, roomJudgeMode, roomStatus, seatTeam } from "@/lib/supabase/room-types";
import { useCountdown } from "@/lib/use-countdown";
import {
  judgeApproveAction,
  judgeHomologate,
  judgePauseTimer,
  judgeResumeTimer,
  judgeVoidAction,
} from "@/lib/supabase/room-actions";
import { DraftTimer } from "./DraftTimer";

const ALL_CHARACTERS = getAllCharacters();

/**
 * Tela densa do juiz durante drafting/review/finished: sequência completa
 * de passos (feito/atual/futuro), composição final por time, cronômetro com
 * pausa, aprovação (modo strict) e anulação com motivo por passo.
 */
export function JudgeDraftPanel({
  room,
  players,
  seats,
  actions,
  roomId,
  judgeCode,
}: {
  room: RoomRow;
  players: PlayerRow[];
  seats: SeatRow[];
  actions: DraftActionRow[];
  roomId: string;
  judgeCode: string;
}) {
  const format = buildDraftFormat(roomFormat(room).mode);
  const mode = roomJudgeMode(room);
  const status = roomStatus(room);
  const currentIndex = getCurrentStepIndex(actions);
  const active = getActiveActions(actions);
  const voided = [...actions].filter((a) => a.voided_at).sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
  const unavailable = getUnavailableCharacterIds(actions);
  const remaining = ALL_CHARACTERS.length - unavailable.size;

  const drafting = status === "drafting";
  const anchor = drafting ? getCurrentStepAnchor(room.drafting_started_at, room.created_at, actions) : null;
  const deadlineMs = drafting && anchor && currentIndex < format.steps.length ? computeDeadlineMs(anchor, room.timer_pause_offset_seconds) : null;
  const paused = !!room.timer_paused_at;
  const { remainingMs } = useCountdown(deadlineMs, paused);

  const [error, setError] = useState<string | null>(null);
  const [voidingStep, setVoidingStep] = useState<number | null>(null);
  const [voidReason, setVoidReason] = useState("");
  const [busyStep, setBusyStep] = useState<number | null>(null);
  const [confirmingHomologate, setConfirmingHomologate] = useState(false);
  const [homologating, setHomologating] = useState(false);

  function seatFor(step: { team: "A" | "B"; seat: number }) {
    return seats.find((s) => seatTeam(s) === step.team && s.seat_index === step.seat);
  }
  function nameOf(playerId: string | null | undefined) {
    return players.find((p) => p.id === playerId)?.nickname ?? null;
  }

  async function handleTogglePause() {
    setError(null);
    try {
      if (room.timer_paused_at) await judgeResumeTimer(roomId, judgeCode);
      else await judgePauseTimer(roomId, judgeCode);
    } catch (err) {
      setError(err instanceof Error ? err.message : "não deu pra mexer no cronômetro");
    }
  }

  async function handleApprove(stepIndex: number) {
    setError(null);
    setBusyStep(stepIndex);
    try {
      await judgeApproveAction(roomId, judgeCode, stepIndex);
    } catch (err) {
      setError(err instanceof Error ? err.message : "não deu pra aprovar");
    } finally {
      setBusyStep(null);
    }
  }

  async function handleVoidConfirm(stepIndex: number) {
    setError(null);
    setBusyStep(stepIndex);
    try {
      await judgeVoidAction(roomId, judgeCode, stepIndex, voidReason.trim() || "sem motivo informado");
      setVoidingStep(null);
      setVoidReason("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "não deu pra anular");
    } finally {
      setBusyStep(null);
    }
  }

  async function handleHomologate() {
    setError(null);
    setHomologating(true);
    try {
      await judgeHomologate(roomId, judgeCode);
      setConfirmingHomologate(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "não deu pra homologar");
    } finally {
      setHomologating(false);
    }
  }

  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-display text-sm font-semibold text-ink">
            {status === "drafting" ? "Draft em andamento" : status === "review" ? "Revisão" : "Encerrada"}
          </p>
          <p className="text-[12px] text-muted">
            {status === "drafting"
              ? `Passo ${Math.min(currentIndex + 1, format.steps.length)} de ${format.steps.length} · restam ${remaining} personagens`
              : status === "review"
                ? "Draft completo — confira as composições antes de homologar."
                : "Homologada pelo juiz. Nenhuma ação pode mais ser anulada."}
          </p>
        </div>
        {status === "drafting" && (
          <div className="flex items-center gap-2">
            <DraftTimer remainingMs={remainingMs} paused={paused} />
            <button
              type="button"
              onClick={handleTogglePause}
              className="rounded-full border border-border px-3.5 py-1.5 text-[12.5px] font-medium text-ink hover:border-gold/60"
            >
              {paused ? "Retomar" : "Pausar"}
            </button>
          </div>
        )}
      </div>

      {error && (
        <p className="mt-3 rounded-lg border border-ember/40 bg-ember/10 px-3 py-2 text-[12.5px] text-ink">{error}</p>
      )}

      {(status === "review" || status === "finished") && (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {(["A", "B"] as const).map((team) => (
            <div key={team} className="rounded-lg border border-border bg-surface-2 p-3">
              <p className="mb-2 text-[10.5px] font-semibold uppercase tracking-widest text-muted">Time {team}</p>
              <ul className="flex flex-col gap-2">
                {seats
                  .filter((s) => seatTeam(s) === team)
                  .sort((a, b) => a.seat_index - b.seat_index)
                  .map((s) => {
                    const pick = active.find((a) => a.action === "pick" && a.team === team && a.seat_index === s.seat_index);
                    const character = pick ? getCharacterById(pick.character_id) : null;
                    const owner = nameOf(s.occupant_player_id);
                    const controller = nameOf(s.controlled_by_player_id);
                    return (
                      <li key={s.seat_index} className="flex items-center gap-2">
                        <div className="relative h-10 w-8 shrink-0 overflow-hidden rounded border border-border bg-surface">
                          {character && (
                            <Image src={`/characters/portrait/${character.id}.jpg`} alt="" fill sizes="32px" className="object-cover" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-[12.5px] font-medium text-ink">{character?.name ?? "—"}</p>
                          <p className="truncate text-[11px] text-muted">
                            {owner ?? "vazio"}
                            {controller && controller !== owner ? ` (por ${controller})` : ""}
                          </p>
                        </div>
                      </li>
                    );
                  })}
              </ul>
            </div>
          ))}
        </div>
      )}

      <div className="mt-4 max-h-[520px] overflow-y-auto rounded-lg border border-border">
        <table className="w-full border-collapse text-[12.5px]">
          <tbody>
            {format.steps.map((step, i) => {
              const action = active.find((a) => a.step_index === i);
              const seat = seatFor(step);
              const controllerName = nameOf(seat?.controlled_by_player_id);
              const occupantName = nameOf(seat?.occupant_player_id);
              const character = action ? getCharacterById(action.character_id) : null;
              const isCurrent = i === currentIndex && status === "drafting";
              const pendingApproval = mode === "strict" && !!action && !action.voided_at && !action.approved_at;
              const isVoiding = voidingStep === i;

              return (
                <tr
                  key={i}
                  className="border-b border-border/60 last:border-0"
                  style={isCurrent ? { backgroundColor: "color-mix(in srgb, var(--color-gold) 10%, transparent)" } : undefined}
                >
                  <td className="w-8 px-2 py-1.5 text-center text-[11px] tabular-nums text-muted">{i + 1}</td>
                  <td className="w-16 px-1 py-1.5">
                    <span
                      className="rounded px-1.5 py-0.5 text-[10px] font-bold uppercase"
                      style={{
                        backgroundColor:
                          step.action === "ban"
                            ? "color-mix(in srgb, var(--color-ember) 18%, transparent)"
                            : "color-mix(in srgb, var(--color-gold) 18%, transparent)",
                        color: step.action === "ban" ? "var(--color-ember)" : "var(--color-gold-strong)",
                      }}
                    >
                      {step.action}
                    </span>
                  </td>
                  <td
                    className="w-10 px-1 py-1.5 text-center font-semibold"
                    style={{ color: step.team === "A" ? "var(--color-gold-strong)" : "var(--color-dusk)" }}
                  >
                    {step.team}
                  </td>
                  <td className="px-2 py-1.5">
                    <p className="truncate text-ink">
                      {controllerName ?? "assento vazio"}
                      {occupantName && occupantName !== controllerName ? ` (por ${occupantName})` : ""}
                    </p>
                  </td>
                  <td className="px-2 py-1.5">
                    {character ? (
                      <span className="flex items-center gap-1.5">
                        <span className="truncate font-medium text-ink">{character.name}</span>
                        {action?.auto && (
                          <span className="rounded bg-surface-2 px-1 py-px text-[9.5px] uppercase text-muted">auto</span>
                        )}
                        {pendingApproval && (
                          <span className="rounded bg-dusk/20 px-1 py-px text-[9.5px] uppercase text-dusk">pendente</span>
                        )}
                      </span>
                    ) : isCurrent ? (
                      <span className="text-[11px] text-gold-strong">aguardando…</span>
                    ) : (
                      <span className="text-[11px] text-muted/60">—</span>
                    )}
                  </td>
                  <td className="px-2 py-1.5 text-right">
                    {status !== "finished" && character && !isVoiding && (
                      <div className="flex justify-end gap-1.5">
                        {pendingApproval && (
                          <button
                            type="button"
                            disabled={busyStep === i}
                            onClick={() => handleApprove(i)}
                            className="rounded border border-gold/50 px-2 py-0.5 text-[11px] font-medium text-gold-strong hover:bg-gold/10"
                          >
                            aprovar
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={busyStep === i}
                          onClick={() => {
                            setVoidingStep(i);
                            setVoidReason("");
                          }}
                          className="rounded border border-ember/40 px-2 py-0.5 text-[11px] font-medium text-ember hover:bg-ember/10"
                        >
                          anular
                        </button>
                      </div>
                    )}
                    {isVoiding && (
                      <div className="flex items-center justify-end gap-1.5">
                        <input
                          autoFocus
                          value={voidReason}
                          onChange={(e) => setVoidReason(e.target.value)}
                          placeholder="motivo"
                          className="w-28 rounded border border-border bg-surface px-1.5 py-0.5 text-[11px] text-ink"
                        />
                        <button
                          type="button"
                          disabled={busyStep === i}
                          onClick={() => handleVoidConfirm(i)}
                          className="rounded bg-ember px-2 py-0.5 text-[11px] font-semibold text-bg"
                        >
                          confirmar
                        </button>
                        <button type="button" onClick={() => setVoidingStep(null)} className="text-[11px] text-muted hover:text-ink">
                          cancelar
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {voided.length > 0 && (
        <details className="mt-3">
          <summary className="cursor-pointer text-[11.5px] text-muted hover:text-ink">
            {voided.length} ação(ões) anulada(s) — histórico
          </summary>
          <ul className="mt-2 flex flex-col gap-1">
            {voided.map((a) => (
              <li key={a.id} className="text-[11px] text-muted">
                passo {a.step_index + 1} · {getCharacterById(a.character_id)?.name ?? a.character_id} — {a.void_reason ?? "sem motivo"}
              </li>
            ))}
          </ul>
        </details>
      )}

      {status === "review" && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gold/30 bg-gold/10 p-3">
          <p className="text-[12.5px] text-ink">Depois de homologar, nenhuma ação pode mais ser anulada.</p>
          {confirmingHomologate ? (
            <div className="flex shrink-0 gap-2">
              <button
                type="button"
                disabled={homologating}
                onClick={handleHomologate}
                className="rounded-full bg-gold px-4 py-2 text-[13px] font-semibold text-bg disabled:opacity-50"
              >
                confirmar homologação
              </button>
              <button type="button" onClick={() => setConfirmingHomologate(false)} className="text-[12.5px] text-muted hover:text-ink">
                cancelar
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmingHomologate(true)}
              className="shrink-0 rounded-full bg-gold px-4 py-2 text-[13px] font-semibold text-bg"
            >
              Homologar resultado
            </button>
          )}
        </div>
      )}
    </div>
  );
}
