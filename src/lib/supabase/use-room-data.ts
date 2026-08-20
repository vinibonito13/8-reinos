"use client";

import { useCallback, useEffect, useState } from "react";
import { getSupabaseClient } from "./client";
import type { RoomRow as Room, PlayerRow as Player, SeatRow as Seat } from "./room-types";

export interface RoomData {
  room: Room | null;
  players: Player[];
  seats: Seat[];
  loading: boolean;
  refetchPlayers: () => void;
}

/**
 * Estado ao vivo de uma sala: busca inicial + assinatura Realtime em
 * rooms/room_players/room_seats filtrada por room_id. Sem polling.
 */
export function useRoomData(roomId: string | null): RoomData {
  const [room, setRoom] = useState<Room | null>(null);
  const [players, setPlayers] = useState<Player[]>([]);
  const [seats, setSeats] = useState<Seat[]>([]);
  const [loading, setLoading] = useState(true);

  const refetchPlayers = useCallback(() => {
    if (!roomId) return;
    getSupabaseClient()
      .from("room_players")
      .select("*")
      .eq("room_id", roomId)
      .then(({ data }) => {
        if (data) setPlayers(data);
      });
  }, [roomId]);

  useEffect(() => {
    if (!roomId) return;
    const supabase = getSupabaseClient();
    let cancelled = false;

    async function loadAll() {
      const [roomRes, playersRes, seatsRes] = await Promise.all([
        supabase.from("rooms").select("*").eq("id", roomId!).single(),
        supabase.from("room_players").select("*").eq("room_id", roomId!),
        supabase.from("room_seats").select("*").eq("room_id", roomId!),
      ]);
      if (cancelled) return;
      if (roomRes.data) setRoom(roomRes.data);
      if (playersRes.data) setPlayers(playersRes.data);
      if (seatsRes.data) setSeats(seatsRes.data.sort((a, b) => (a.team + a.seat_index).localeCompare(b.team + b.seat_index)));
      setLoading(false);
    }
    loadAll();

    const channel = supabase
      .channel(`room:${roomId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "rooms", filter: `id=eq.${roomId}` }, (payload) => {
        if (payload.eventType === "DELETE") return;
        setRoom(payload.new as Room);
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "room_players", filter: `room_id=eq.${roomId}` }, () => {
        supabase.from("room_players").select("*").eq("room_id", roomId!).then(({ data }) => {
          if (data) setPlayers(data);
        });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "room_seats", filter: `room_id=eq.${roomId}` }, () => {
        supabase.from("room_seats").select("*").eq("room_id", roomId!).then(({ data }) => {
          if (data) setSeats(data.sort((a, b) => (a.team + a.seat_index).localeCompare(b.team + b.seat_index)));
        });
      })
      .subscribe();

    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, [roomId]);

  return { room, players, seats, loading, refetchPlayers };
}
