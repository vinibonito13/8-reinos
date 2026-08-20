"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export function JoinRoomBox() {
  const router = useRouter();
  const [code, setCode] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = code.trim().toUpperCase();
    if (trimmed.length < 4) return;
    router.push(`/sala/${trimmed}`);
  }

  return (
    <div className="mt-10 w-full rounded-xl border border-border bg-surface/70 p-5 backdrop-blur-sm">
      <p className="text-[11px] font-semibold uppercase tracking-widest text-muted">Sala de draft</p>
      <form onSubmit={handleSubmit} className="mt-3 flex gap-2">
        <input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Código da sala"
          maxLength={6}
          autoCapitalize="characters"
          className="w-full rounded-lg border border-border bg-surface-2 px-3 py-2 text-sm uppercase tracking-widest text-ink placeholder:text-muted/70 placeholder:normal-case placeholder:tracking-normal"
        />
        <button
          type="submit"
          disabled={code.trim().length < 4}
          className="shrink-0 rounded-lg border border-gold/50 bg-gold/15 px-4 py-2 text-sm font-medium text-gold-strong transition-colors hover:bg-gold/25 disabled:opacity-40"
        >
          Entrar
        </button>
      </form>
      <Link href="/sala/nova" className="mt-3 inline-block text-[12px] font-medium text-muted underline decoration-dotted underline-offset-4 hover:text-ink">
        Sou o Juiz, quero criar uma sala
      </Link>
    </div>
  );
}
