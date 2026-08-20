"use client";

import { useEffect, useState } from "react";
import { getSupabaseClient } from "./client";

/**
 * Presence de uma sala: quem está com a aba aberta agora. `selfId` é
 * opcional — passe o player_id de quem está vendo a tela pra ele aparecer
 * online pros outros; omita pra só observar (juiz olhando, por exemplo,
 * ainda assim conta como presença do juiz se ele passar o próprio id).
 */
export function usePresence(roomId: string | null, selfId: string | null, selfNickname?: string) {
  const [onlineIds, setOnlineIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!roomId) return;
    const supabase = getSupabaseClient();
    const channel = supabase.channel(`presence:${roomId}`, {
      config: { presence: { key: selfId ?? crypto.randomUUID() } },
    });

    channel
      .on("presence", { event: "sync" }, () => {
        const state = channel.presenceState<{ playerId: string }>();
        const ids = new Set<string>();
        for (const entries of Object.values(state)) {
          for (const entry of entries) ids.add(entry.playerId);
        }
        setOnlineIds(ids);
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED" && selfId) {
          await channel.track({ playerId: selfId, nickname: selfNickname ?? "" });
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [roomId, selfId, selfNickname]);

  return onlineIds;
}
