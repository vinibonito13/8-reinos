"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createRoom } from "@/lib/supabase/room-actions";

export default function NovaSalaPage() {
  const router = useRouter();
  const [nickname, setNickname] = useState("");
  const [mode, setMode] = useState<"3v3" | "4v4">("3v3");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = nickname.trim();
    if (!trimmed) return;
    setLoading(true);
    setError(null);
    try {
      const room = await createRoom(trimmed, mode);
      router.push(`/juiz/${room.judge_code}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "não deu pra criar a sala");
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-6 py-16">
      <Link href="/" className="mb-6 text-[12.5px] font-medium text-muted hover:text-ink">
        ← início
      </Link>
      <p className="text-[11px] font-semibold uppercase tracking-widest text-gold-strong">Novo draft</p>
      <h1 className="mt-1 font-display text-3xl font-semibold text-ink">Criar sala</h1>
      <p className="mt-2 text-[13.5px] text-muted">
        Você entra como Juiz — não ocupa assento, conduz a sessão. O código dos jogadores fica visível pra
        compartilhar assim que a sala nascer.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-5">
        <label className="flex flex-col gap-1.5">
          <span className="text-[12.5px] font-medium text-muted">Seu nome (Juiz)</span>
          <input
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            placeholder="Daniel"
            required
            className="rounded-lg border border-border bg-surface-2 px-3 py-2.5 text-sm text-ink placeholder:text-muted/70"
          />
        </label>

        <div className="flex flex-col gap-1.5">
          <span className="text-[12.5px] font-medium text-muted">Formato</span>
          <div className="grid grid-cols-2 gap-2">
            {(["3v3", "4v4"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                aria-pressed={mode === m}
                className="rounded-lg border px-4 py-3 text-left transition-colors"
                style={
                  mode === m
                    ? { borderColor: "var(--color-gold)", backgroundColor: "color-mix(in srgb, var(--color-gold) 14%, transparent)" }
                    : { borderColor: "var(--color-border)" }
                }
              >
                <p className="font-display text-base font-semibold text-ink">{m}</p>
                <p className="text-[11.5px] text-muted">
                  {m === "3v3" ? "12 passos · sobram 4 de 16" : "16 passos · pool inteiro"}
                </p>
              </button>
            ))}
          </div>
        </div>

        {error && <p className="text-[12.5px] text-ember">{error}</p>}

        <button
          type="submit"
          disabled={loading || !nickname.trim()}
          className="rounded-full bg-gold px-6 py-3 text-[14.5px] font-semibold text-bg transition-transform hover:scale-[1.01] disabled:opacity-50"
        >
          {loading ? "Criando…" : "Criar sala"}
        </button>
      </form>
    </div>
  );
}
