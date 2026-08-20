"use client";

import { useEffect, useState } from "react";
import { getSupabaseClient } from "./client";
import type { DraftActionRow } from "../draft-state";

export function useDraftActions(roomId: string | null): DraftActionRow[] {
  const [actions, setActions] = useState<DraftActionRow[]>([]);

  useEffect(() => {
    if (!roomId) return;
    const supabase = getSupabaseClient();
    let cancelled = false;

    function refetch() {
      supabase
        .from("draft_actions")
        .select("*")
        .eq("room_id", roomId!)
        .order("step_index", { ascending: true })
        .then(({ data }) => {
          if (!cancelled && data) setActions(data as DraftActionRow[]);
        });
    }
    refetch();

    const channel = supabase
      .channel(`draft:${roomId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "draft_actions", filter: `room_id=eq.${roomId}` }, refetch)
      .subscribe();

    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, [roomId]);

  return actions;
}
