"use client";

import { useEffect, useState } from "react";

/**
 * Contagem regressiva cosmética até `deadlineMs`. Quem decide se o passo
 * realmente estourou é o servidor (`apply_timeout_if_expired`) — este hook
 * só pinta o relógio e avisa quando cruza zero, pra quem estiver
 * escutando chamar a RPC.
 */
export function useCountdown(deadlineMs: number | null, paused: boolean) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (paused || deadlineMs === null) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [paused, deadlineMs]);

  if (deadlineMs === null) return { remainingMs: null, expired: false };
  const remainingMs = deadlineMs - now;
  return { remainingMs, expired: remainingMs <= 0 };
}
