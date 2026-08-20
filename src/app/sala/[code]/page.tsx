"use client";

import { use, useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { getSupabaseClient } from "@/lib/supabase/client";
import { useRoomData } from "@/lib/supabase/use-room-data";
import { useDraftActions } from "@/lib/supabase/use-draft-actions";
import { usePresence } from "@/lib/supabase/use-presence";
import { roomFormat, roomStatus, seatTeam } from "@/lib/supabase/room-types";
import { claimSeat, joinRoomByCode, releaseSeat } from "@/lib/supabase/room-actions";
import { getLocalIdentitySnapshot, setLocalIdentity, type LocalPlayerIdentity } from "@/lib/local-identity";
import { SeatCard } from "@/components/SeatCard";
import { DraftBoard } from "@/components/draft/DraftBoard";

// localStorage é uma fonte externa: useSyncExternalStore lê ela do jeito
// seguro pra hidratação (servidor não tem localStorage, então o snapshot
// do servidor é sempre null; o cliente assume o valor real logo depois).
function noopSubscribe() {
  return () => {};
}

function useStoredIdentity(code: string): LocalPlayerIdentity | null {
  return useSyncExternalStore(
    noopSubscribe,
    () => getLocalIdentitySnapshot(code),
    () => null
  );
}

export default function PlayerLobbyPage({ params }: { params: Promise<{ code: string }> }) {
  const { code: rawCode } = use(params);
  const code = rawCode.toUpperCase();

  const [notFound, setNotFound] = useState(false);
  const storedIdentity = useStoredIdentity(code);
  const [freshIdentity, setFreshIdentity] = useState<LocalPlayerIdentity | null>(null);
  const identity = freshIdentity ?? storedIdentity;
  const setIdentity = setFreshIdentity;

  const [roomIdFromCode, setRoomIdFromCode] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    getSupabaseClient()
      .from("rooms")
      .select("id")
      .eq("code", code)
      .maybeSingle()
      .then(({ data }) => {
        if (cancelled) return;
        if (!data) setNotFound(true);
        else setRoomIdFromCode(data.id);
      });
    return () => {
      cancelled = true;
    };
  }, [code]);

  const roomId = identity?.roomId ?? roomIdFromCode;
  const { room, players, seats, loading, refetchPlayers } = useRoomData(roomId);
  const draftActions = useDraftActions(roomId);
  const onlineIds = usePresence(roomId, identity?.playerId ?? null, identity?.nickname);

  // Quando acabamos de entrar, o RPC já confirmou a nova linha em
  // room_players — não vale a pena esperar o Realtime ecoar de volta pra
  // saber quem somos (a mensagem de "espectador" piscaria por engano até lá).
  useEffect(() => {
    if (freshIdentity) refetchPlayers();
  }, [freshIdentity, refetchPlayers]);

  if (notFound) {
    return (
      <div className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center px-6 text-center">
        <p className="font-display text-xl text-ink">Sala {code} não encontrada</p>
        <p className="mt-2 text-sm text-muted">Confira o código com quem está conduzindo a partida.</p>
        <Link href="/" className="mt-6 text-[12.5px] font-medium text-gold-strong">
          ← início
        </Link>
      </div>
    );
  }

  if (loading || !room) {
    return <div className="flex flex-1 items-center justify-center text-sm text-muted">Carregando sala…</div>;
  }

  if (!identity) {
    return <JoinForm code={code} onJoined={setIdentity} />;
  }

  const format = roomFormat(room);
  const status = roomStatus(room);
  const myPlayer = players.find((p) => p.id === identity.playerId);
  const mySeat = seats.find((s) => s.occupant_player_id === identity.playerId);
  const teamSeats = (team: "A" | "B") => seats.filter((s) => seatTeam(s) === team).sort((a, b) => a.seat_index - b.seat_index);

  async function handleClaim(team: "A" | "B", seatIndex: number) {
    if (!roomId || !identity) return;
    await claimSeat(identity.playerId, roomId, team, seatIndex).catch(() => {});
  }

  async function handleRelease() {
    if (!roomId || !identity) return;
    await releaseSeat(identity.playerId, roomId).catch(() => {});
  }

  if (status !== "lobby") {
    return (
      <div className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-gold-strong">Sala {code}</p>
            <p className="text-[12.5px] text-muted">
              Olá, <span className="text-ink">{identity.nickname}</span>
            </p>
          </div>
          <Link href="/" className="text-[12.5px] font-medium text-muted hover:text-ink">
            sair
          </Link>
        </div>
        <DraftBoard
          room={room}
          players={players}
          seats={seats}
          actions={draftActions}
          myPlayerId={identity.playerId}
          onlineIds={onlineIds}
          code={code}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-widest text-gold-strong">Sala</p>
          <h1 className="font-display text-3xl font-bold tracking-[0.1em] text-ink">{code}</h1>
        </div>
        <Link href="/" className="text-[12.5px] font-medium text-muted hover:text-ink">
          sair
        </Link>
      </div>

      <p className="mt-1 text-[13px] text-muted">
        Olá, <span className="text-ink">{identity.nickname}</span> · formato {format.mode}
      </p>

      {myPlayer?.role !== "player" ? (
        <p className="mt-6 rounded-lg border border-border bg-surface p-4 text-[13px] text-muted">
          Você está assistindo como espectador — sem assento pra ocupar.
        </p>
      ) : mySeat ? (
        <p className="mt-6 text-[13px] text-muted">
          Você está no <span className="text-ink">time {mySeat.team}, assento {mySeat.seat_index + 1}</span>.{" "}
          <button onClick={handleRelease} className="text-gold-strong underline decoration-dotted underline-offset-4">
            trocar de assento
          </button>
        </p>
      ) : (
        <p className="mt-6 text-[13px] text-muted">Toque num assento vazio pra ocupá-lo.</p>
      )}

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        {(["A", "B"] as const).map((team) => (
          <div key={team}>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-widest text-muted">Time {team}</p>
            <div className="grid gap-2">
              {teamSeats(team).map((seat) => {
                const claimable = status === "lobby" && myPlayer?.role === "player" && !mySeat && !seat.occupant_player_id;
                return (
                  <button
                    key={seat.seat_index}
                    type="button"
                    disabled={!claimable}
                    onClick={() => handleClaim(team, seat.seat_index)}
                    className="text-left disabled:cursor-default"
                  >
                    <SeatCard seat={seat} players={players} />
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 rounded-xl border border-border bg-surface p-4">
        <p className="mb-2 text-[10.5px] font-semibold uppercase tracking-widest text-muted">Quem está na sala</p>
        <ul className="flex flex-wrap gap-x-4 gap-y-1.5">
          {players.map((p) => (
            <li key={p.id} className="flex items-center gap-1.5 text-[13px]">
              <span
                aria-hidden
                className="h-1.5 w-1.5 shrink-0 rounded-full"
                style={{ backgroundColor: onlineIds.has(p.id) ? "var(--color-gold)" : "var(--color-border)" }}
              />
              <span className={p.id === identity.playerId ? "text-ink" : "text-muted"}>{p.nickname}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function JoinForm({ code, onJoined }: { code: string; onJoined: (identity: LocalPlayerIdentity) => void }) {
  const [nickname, setNickname] = useState("");
  const [spectator, setSpectator] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = nickname.trim();
    if (!trimmed) return;
    setLoading(true);
    setError(null);
    try {
      const res = await joinRoomByCode(code, trimmed, spectator);
      const identity = { playerId: res.player_id, roomId: res.room_id, nickname: trimmed };
      setLocalIdentity(code, identity);
      onJoined(identity);
    } catch (err) {
      setError(err instanceof Error ? err.message : "não deu pra entrar na sala");
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-6 py-16">
      <p className="text-[11px] font-semibold uppercase tracking-widest text-gold-strong">Sala {code}</p>
      <h1 className="mt-1 font-display text-2xl font-semibold text-ink">Como podemos te chamar?</h1>
      <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-4">
        <input
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
          placeholder="Seu apelido"
          required
          autoFocus
          className="rounded-lg border border-border bg-surface-2 px-3 py-2.5 text-sm text-ink placeholder:text-muted/70"
        />
        <label className="flex items-center gap-2 text-[12.5px] text-muted">
          <input type="checkbox" checked={spectator} onChange={(e) => setSpectator(e.target.checked)} />
          só quero assistir (espectador)
        </label>
        {error && <p className="text-[12.5px] text-ember">{error}</p>}
        <button
          type="submit"
          disabled={loading || !nickname.trim()}
          className="rounded-full bg-gold px-6 py-3 text-[14.5px] font-semibold text-bg disabled:opacity-50"
        >
          {loading ? "Entrando…" : "Entrar"}
        </button>
      </form>
    </div>
  );
}
