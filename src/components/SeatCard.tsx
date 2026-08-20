"use client";

import type { PlayerRow, SeatRow } from "@/lib/supabase/room-types";

export function SeatCard({
  seat,
  players,
  editable,
  onReassign,
}: {
  seat: SeatRow;
  players: PlayerRow[];
  editable?: boolean;
  onReassign?: (occupantId: string | null, controlledById: string | null) => void;
}) {
  const occupant = players.find((p) => p.id === seat.occupant_player_id);
  const controller = players.find((p) => p.id === seat.controlled_by_player_id);
  const empty = !seat.occupant_player_id;
  const delegated = occupant && controller && occupant.id !== controller.id;

  return (
    <div
      className="rounded-lg border p-3"
      style={{
        borderColor: empty ? "var(--color-border)" : "color-mix(in srgb, var(--color-gold) 35%, var(--color-border))",
        backgroundColor: empty ? "transparent" : "var(--color-surface-2)",
      }}
    >
      <p className="text-[10.5px] font-semibold uppercase tracking-widest text-muted">
        Time {seat.team} · assento {seat.seat_index + 1}
      </p>
      {empty ? (
        <p className="mt-1.5 text-[13px] text-muted/70">vazio</p>
      ) : (
        <>
          <p className="mt-1.5 truncate font-display text-[15px] font-semibold text-ink">{occupant?.nickname}</p>
          {delegated && <p className="text-[11px] text-dusk">operado por {controller?.nickname}</p>}
          {!occupant?.has_device && <p className="text-[11px] text-muted">sem dispositivo</p>}
        </>
      )}

      {editable && (
        <div className="mt-2 flex flex-col gap-1.5">
          <select
            className="rounded border border-border bg-surface px-2 py-1 text-[11.5px] text-ink"
            value={seat.occupant_player_id ?? ""}
            onChange={(e) => {
              const occupantId = e.target.value || null;
              onReassign?.(occupantId, occupantId);
            }}
          >
            <option value="">— vazio —</option>
            {players
              .filter((p) => p.role === "player")
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nickname}
                </option>
              ))}
          </select>
          {seat.occupant_player_id && (
            <select
              className="rounded border border-border bg-surface px-2 py-1 text-[11.5px] text-muted"
              value={seat.controlled_by_player_id ?? ""}
              onChange={(e) => onReassign?.(seat.occupant_player_id, e.target.value || null)}
            >
              <option value="">— sem operador —</option>
              {players.map((p) => (
                <option key={p.id} value={p.id}>
                  opera: {p.nickname}
                </option>
              ))}
            </select>
          )}
        </div>
      )}
    </div>
  );
}
