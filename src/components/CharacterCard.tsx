import Image from "next/image";
import Link from "next/link";
import type { Character } from "@/lib/types";
import { KINGDOM_BY_NAME } from "@/lib/kingdoms";

export function CharacterCard({ character }: { character: Character }) {
  const color = KINGDOM_BY_NAME[character.kingdom]?.color ?? "#a99a87";
  return (
    <Link
      href={`/personagem/${character.id}`}
      className="group relative block overflow-hidden rounded-lg border border-border bg-surface-2 transition-transform duration-150 hover:-translate-y-0.5"
      style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.4)" }}
    >
      <div className="relative aspect-[4/5] w-full overflow-hidden">
        <Image
          src={`/characters/portrait/${character.id}.jpg`}
          alt=""
          fill
          sizes="(max-width: 640px) 25vw, (max-width: 1024px) 16vw, 180px"
          className="object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background: `linear-gradient(180deg, transparent 55%, color-mix(in srgb, ${color} 30%, black 70%) 100%)`,
          }}
        />
        <span
          aria-hidden
          className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full ring-2 ring-black/30"
          style={{ backgroundColor: color }}
        />
      </div>
      <div className="px-2 py-1.5">
        <p className="truncate font-display text-[13px] font-semibold leading-tight text-ink">
          {character.name}
        </p>
        <p className="truncate text-[10.5px] uppercase tracking-wide text-muted">{character.kingdom}</p>
      </div>
    </Link>
  );
}
