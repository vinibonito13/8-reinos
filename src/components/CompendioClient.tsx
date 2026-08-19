"use client";

import { useMemo, useState } from "react";
import type { Character } from "@/lib/types";
import { KINGDOMS } from "@/lib/kingdoms";
import { CharacterCard } from "./CharacterCard";

function Chip({
  active,
  color,
  onClick,
  children,
}: {
  active: boolean;
  color?: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className="rounded-full border px-3 py-1.5 text-[12.5px] font-medium capitalize transition-colors"
      style={
        active
          ? {
              borderColor: color ?? "var(--color-gold)",
              backgroundColor: `color-mix(in srgb, ${color ?? "var(--color-gold)"} 20%, transparent)`,
              color: "var(--color-ink)",
            }
          : {
              borderColor: "var(--color-border)",
              color: "var(--color-muted)",
            }
      }
    >
      {children}
    </button>
  );
}

export function CompendioClient({
  characters,
  allTags,
}: {
  characters: Character[];
  allTags: string[];
}) {
  const [kingdoms, setKingdoms] = useState<Set<string>>(new Set());
  const [tags, setTags] = useState<Set<string>>(new Set());
  const [tagsOpen, setTagsOpen] = useState(false);

  function toggle(set: Set<string>, setter: (s: Set<string>) => void, value: string) {
    const next = new Set(set);
    if (next.has(value)) next.delete(value);
    else next.add(value);
    setter(next);
  }

  const filtered = useMemo(() => {
    return characters.filter((c) => {
      if (kingdoms.size > 0 && !kingdoms.has(c.kingdom)) return false;
      if (tags.size > 0) {
        const charTags = new Set(c.abilities.flatMap((a) => a.tags));
        const hasAny = Array.from(tags).some((t) => charTags.has(t));
        if (!hasAny) return false;
      }
      return true;
    });
  }, [characters, kingdoms, tags]);

  const hasFilters = kingdoms.size > 0 || tags.size > 0;

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        {KINGDOMS.map((k) => (
          <Chip key={k.id} active={kingdoms.has(k.name)} color={k.color} onClick={() => toggle(kingdoms, setKingdoms, k.name)}>
            {k.name}
          </Chip>
        ))}
        <button
          type="button"
          onClick={() => setTagsOpen((v) => !v)}
          className="ml-1 text-[12.5px] font-medium text-muted underline decoration-dotted underline-offset-4 hover:text-ink"
        >
          {tagsOpen ? "ocultar filtros por tag" : `+ filtros por tag${tags.size ? ` (${tags.size})` : ""}`}
        </button>
        {hasFilters && (
          <button
            type="button"
            onClick={() => {
              setKingdoms(new Set());
              setTags(new Set());
            }}
            className="text-[12.5px] font-medium text-muted hover:text-ink"
          >
            limpar
          </button>
        )}
      </div>

      {tagsOpen && (
        <div className="mt-3 flex flex-wrap gap-1.5 rounded-lg border border-border bg-surface-2 p-3">
          {allTags.map((t) => (
            <Chip key={t} active={tags.has(t)} onClick={() => toggle(tags, setTags, t)}>
              {t}
            </Chip>
          ))}
        </div>
      )}

      <p className="mt-4 text-[12.5px] text-muted">
        {filtered.length} de {characters.length} personagens
      </p>

      <div className="mt-3 grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8">
        {filtered.map((c) => (
          <CharacterCard key={c.id} character={c} />
        ))}
      </div>

      {filtered.length === 0 && (
        <p className="mt-10 text-center text-sm text-muted">
          Nenhum personagem com esses filtros. Tente remover algum.
        </p>
      )}
    </div>
  );
}
