"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRoomData } from "@/lib/supabase/use-room-data";
import { usePresence } from "@/lib/supabase/use-presence";
import { roomFormat, roomJudgeMode, roomStatus, seatTeam } from "@/lib/supabase/room-types";
import {
  judgeAddHeadlessPlayer,
  judgeAuthenticate,
  judgePauseTimer,
  judgeReassignSeat,
  judgeReleaseDraft,
  judgeResumeTimer,
  judgeSetFormat,
  judgeSetMode,
} from "@/lib/supabase/room-actions";
import { SeatCard } from "@/components/SeatCard";

export default function JudgeLobbyPage({ params }: { params: Promise<{ judgeCode: string }> }) {
  const { judgeCode } = use(params);
  const [roomId, setRoomId] = useState<string | null>(null);
  const [judgePlayerId, setJudgePlayerId] = useState<string | null>(null);
  const [code, setCode] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [addingSeat, setAddingSeat] = useState<{ team: "A" | "B"; seatIndex: number } | null>(null);

  useEffect(() => {
    judgeAuthenticate(judgeCode)
      .then((res) => {
        setRoomId(res.room_id);
        setCode(res.code);
        setJudgePlayerId(res.judge_player_id);
      })
      .catch((err) => setAuthError(err instanceof Error ? err.message : "código de juiz inválido"));
  }, [judgeCode]);

  const { room, players, seats, loading } = useRoomData(roomId);
  const onlineIds = usePresence(roomId, judgePlayerId, "Juiz");

  if (authError) {
    return (
      <div className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center px-6 text-center">
        <p className="font-display text-xl text-ink">Link de juiz inválido</p>
        <p className="mt-2 text-sm text-muted">{authError}</p>
        <Link href="/" className="mt-6 text-[12.5px] font-medium text-gold-strong">
          ← início
        </Link>
      </div>
    );
  }

  if (loading || !room) {
    return <div className="flex flex-1 items-center justify-center text-sm text-muted">Carregando sala…</div>;
  }

  const format = roomFormat(room);
  const mode = roomJudgeMode(room);
  const status = roomStatus(room);
  const teamSeats = (team: "A" | "B") => seats.filter((s) => seatTeam(s) === team).sort((a, b) => a.seat_index - b.seat_index);
  const unfilledCount = seats.filter((s) => !s.occupant_player_id || !s.controlled_by_player_id).length;
  const canRelease = status === "lobby" && unfilledCount === 0 && seats.length > 0;

  async function handleReassign(team: "A" | "B", seatIndex: number, occupantId: string | null, controlledById: string | null) {
    if (!roomId) return;
    setActionError(null);
    try {
      await judgeReassignSeat({ roomId, judgeCode, team, seatIndex, occupantPlayerId: occupantId, controlledByPlayerId: controlledById });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "não deu pra reatribuir o assento");
    }
  }

  async function handleSetFormat(newMode: "3v3" | "4v4") {
    if (!roomId) return;
    setActionError(null);
    try {
      await judgeSetFormat(roomId, judgeCode, newMode);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "não deu pra trocar o formato");
    }
  }

  async function handleSetMode(newMode: "gates" | "strict") {
    if (!roomId) return;
    setActionError(null);
    try {
      await judgeSetMode(roomId, judgeCode, newMode);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "não deu pra trocar o modo");
    }
  }

  async function handleRelease() {
    if (!roomId) return;
    setActionError(null);
    try {
      await judgeReleaseDraft(roomId, judgeCode);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "não deu pra liberar o draft");
    }
  }

  async function handleTogglePause() {
    if (!roomId || !room) return;
    setActionError(null);
    try {
      if (room.timer_paused_at) {
        await judgeResumeTimer(roomId, judgeCode);
      } else {
        await judgePauseTimer(roomId, judgeCode);
      }
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "não deu pra mexer no cronômetro");
    }
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-widest text-gold-strong">Painel do Juiz</p>
          <h1 className="mt-1 font-display text-2xl font-semibold text-ink sm:text-3xl">Sala {code}</h1>
          <p className="mt-1 text-[13px] text-muted">
            Status: <span className="text-ink">{statusLabel(status)}</span> · {players.length} pessoa(s) na sala
          </p>
        </div>
        <Link href="/" className="text-[12.5px] font-medium text-muted hover:text-ink">
          ← início
        </Link>
      </div>

      {actionError && (
        <p className="mt-4 rounded-lg border border-ember/40 bg-ember/10 px-3 py-2 text-[12.5px] text-ink">{actionError}</p>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
        <div>
          <div className="flex flex-wrap items-center gap-4 rounded-xl border border-border bg-surface p-4">
            <div>
              <p className="text-[10.5px] font-semibold uppercase tracking-widest text-muted">Formato</p>
              <div className="mt-1.5 flex gap-1.5">
                {(["3v3", "4v4"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    disabled={status !== "lobby"}
                    onClick={() => handleSetFormat(m)}
                    aria-pressed={format.mode === m}
                    className="rounded-md border px-3 py-1.5 text-[12.5px] font-medium disabled:opacity-50"
                    style={
                      format.mode === m
                        ? { borderColor: "var(--color-gold)", backgroundColor: "color-mix(in srgb, var(--color-gold) 16%, transparent)", color: "var(--color-ink)" }
                        : { borderColor: "var(--color-border)", color: "var(--color-muted)" }
                    }
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="text-[10.5px] font-semibold uppercase tracking-widest text-muted">Modo do juiz</p>
              <div className="mt-1.5 flex gap-1.5">
                {(["gates", "strict"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => handleSetMode(m)}
                    aria-pressed={mode === m}
                    className="rounded-md border px-3 py-1.5 text-[12.5px] font-medium"
                    style={
                      mode === m
                        ? { borderColor: "var(--color-gold)", backgroundColor: "color-mix(in srgb, var(--color-gold) 16%, transparent)", color: "var(--color-ink)" }
                        : { borderColor: "var(--color-border)", color: "var(--color-muted)" }
                    }
                  >
                    {m === "gates" ? "Portões" : "Estrito"}
                  </button>
                ))}
              </div>
            </div>
            <p className="max-w-[28ch] text-[11.5px] text-muted">
              {mode === "strict"
                ? `Estrito: cada ban e pick espera sua aprovação — num ${format.mode} são ${format.teamSize * 4} aprovações.`
                : "Portões: você só aprova as transições de fase; anula qualquer ação quando precisar."}
            </p>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-widest text-muted">Time A</p>
              <div className="grid gap-2">
                {teamSeats("A").map((seat) => (
                  <SeatCard
                    key={`${seat.team}-${seat.seat_index}`}
                    seat={seat}
                    players={players}
                    editable
                    onReassign={(occ, ctrl) => handleReassign("A", seat.seat_index, occ, ctrl)}
                  />
                ))}
              </div>
            </div>
            <div>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-widest text-muted">Time B</p>
              <div className="grid gap-2">
                {teamSeats("B").map((seat) => (
                  <SeatCard
                    key={`${seat.team}-${seat.seat_index}`}
                    seat={seat}
                    players={players}
                    editable
                    onReassign={(occ, ctrl) => handleReassign("B", seat.seat_index, occ, ctrl)}
                  />
                ))}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setAddingSeat({ team: "A", seatIndex: 0 })}
            className="mt-4 text-[12.5px] font-medium text-muted underline decoration-dotted underline-offset-4 hover:text-ink"
          >
            + adicionar jogador sem dispositivo
          </button>

          {addingSeat && roomId && (
            <AddHeadlessPlayerForm
              roomId={roomId}
              judgeCode={judgeCode}
              players={players}
              seats={seats}
              initial={addingSeat}
              onDone={() => setAddingSeat(null)}
            />
          )}

          <div className="mt-8 flex items-center justify-between rounded-xl border border-border bg-surface p-4">
            <div>
              <p className="font-display text-sm font-semibold text-ink">
                {status === "lobby" ? "Liberar draft" : "Draft em andamento"}
              </p>
              <p className="text-[12px] text-muted">
                {status === "lobby"
                  ? unfilledCount > 0
                    ? `Faltam ${unfilledCount} assento(s) com dono e operador definidos.`
                    : "Todos os assentos estão prontos."
                  : room.timer_paused_at
                    ? "Cronômetro pausado — ninguém perde o passo enquanto isso."
                    : "Os jogadores já estão banindo e escolhendo. Painel de acompanhamento e anulação do juiz chega no Sprint 4 — acompanhe pela sala de um jogador por enquanto."}
              </p>
            </div>
            {status === "lobby" ? (
              <button
                type="button"
                disabled={!canRelease}
                onClick={handleRelease}
                className="shrink-0 rounded-full bg-gold px-5 py-2.5 text-[13.5px] font-semibold text-bg disabled:opacity-40"
              >
                Liberar draft
              </button>
            ) : status === "drafting" ? (
              <button
                type="button"
                onClick={handleTogglePause}
                className="shrink-0 rounded-full border border-border px-5 py-2.5 text-[13.5px] font-semibold text-ink hover:border-gold/60"
              >
                {room.timer_paused_at ? "Retomar cronômetro" : "Pausar cronômetro"}
              </button>
            ) : null}
          </div>
        </div>

        <aside>
          <div className="rounded-xl border border-border bg-surface p-4">
            <p className="text-[10.5px] font-semibold uppercase tracking-widest text-muted">Código dos jogadores</p>
            <p className="mt-1 select-all font-display text-3xl font-bold tracking-[0.15em] text-ink">{code}</p>
            <p className="mt-2 text-[11.5px] text-muted">Dite em voz alta ou compartilhe a URL da sala.</p>
          </div>

          <div className="mt-4 rounded-xl border border-border bg-surface p-4">
            <p className="mb-2 text-[10.5px] font-semibold uppercase tracking-widest text-muted">Quem está na sala</p>
            <ul className="flex flex-col gap-1.5">
              {players.map((p) => (
                <li key={p.id} className="flex items-center gap-2 text-[13px]">
                  <span
                    aria-hidden
                    className="h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: onlineIds.has(p.id) ? "var(--color-gold)" : "var(--color-border)" }}
                  />
                  <span className="truncate text-ink">{p.nickname}</span>
                  <span className="ml-auto shrink-0 text-[10.5px] uppercase text-muted">{roleLabel(p.role)}</span>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}

function statusLabel(status: string) {
  return { lobby: "lobby", drafting: "em draft", review: "revisão", finished: "encerrada" }[status] ?? status;
}

function roleLabel(role: string) {
  return { player: "jogador", judge: "juiz", spectator: "espectador" }[role] ?? role;
}

function AddHeadlessPlayerForm({
  roomId,
  judgeCode,
  players,
  seats,
  initial,
  onDone,
}: {
  roomId: string;
  judgeCode: string;
  players: import("@/lib/supabase/room-types").PlayerRow[];
  seats: import("@/lib/supabase/room-types").SeatRow[];
  initial: { team: "A" | "B"; seatIndex: number };
  onDone: () => void;
}) {
  const [nickname, setNickname] = useState("");
  const [team, setTeam] = useState<"A" | "B">(initial.team);
  const [seatIndex, setSeatIndex] = useState(initial.seatIndex);
  const [controlledBy, setControlledBy] = useState(players.find((p) => p.role === "judge")?.id ?? "");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const emptySeats = seats.filter((s) => !s.occupant_player_id);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!nickname.trim() || !controlledBy) return;
    setSubmitting(true);
    setError(null);
    try {
      await judgeAddHeadlessPlayer({ roomId, judgeCode, nickname: nickname.trim(), team, seatIndex, controlledByPlayerId: controlledBy });
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "não deu pra adicionar");
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-3 flex flex-wrap items-end gap-2 rounded-lg border border-border bg-surface-2 p-3">
      <label className="flex flex-col gap-1">
        <span className="text-[11px] text-muted">Apelido</span>
        <input
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
          className="w-32 rounded border border-border bg-surface px-2 py-1.5 text-[12.5px] text-ink"
          required
        />
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-[11px] text-muted">Assento</span>
        <select
          value={`${team}-${seatIndex}`}
          onChange={(e) => {
            const [t, s] = e.target.value.split("-");
            setTeam(t as "A" | "B");
            setSeatIndex(Number(s));
          }}
          className="rounded border border-border bg-surface px-2 py-1.5 text-[12.5px] text-ink"
        >
          {emptySeats.map((s) => (
            <option key={`${s.team}-${s.seat_index}`} value={`${s.team}-${s.seat_index}`}>
              Time {s.team} · assento {s.seat_index + 1}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-[11px] text-muted">Quem opera</span>
        <select
          value={controlledBy}
          onChange={(e) => setControlledBy(e.target.value)}
          className="rounded border border-border bg-surface px-2 py-1.5 text-[12.5px] text-ink"
          required
        >
          <option value="">escolher…</option>
          {players.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nickname}
            </option>
          ))}
        </select>
      </label>
      <button
        type="submit"
        disabled={submitting}
        className="rounded-md bg-gold px-3 py-1.5 text-[12.5px] font-semibold text-bg disabled:opacity-50"
      >
        Adicionar
      </button>
      <button type="button" onClick={onDone} className="text-[12px] text-muted hover:text-ink">
        cancelar
      </button>
      {error && <p className="w-full text-[11.5px] text-ember">{error}</p>}
    </form>
  );
}
