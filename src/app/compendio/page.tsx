import Link from "next/link";
import type { Metadata } from "next";
import { getAllCharacters, getAllAbilityTags } from "@/lib/characters";
import { CompendioClient } from "@/components/CompendioClient";

export const metadata: Metadata = {
  title: "Compêndio — 8 Reinos",
};

export default function CompendioPage() {
  const characters = getAllCharacters();
  const tags = getAllAbilityTags();

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-widest text-gold-strong">Compêndio</p>
          <h1 className="font-display text-2xl font-semibold text-ink sm:text-3xl">16 Personagens, 8 Reinos</h1>
        </div>
        <Link href="/" className="shrink-0 text-[12.5px] font-medium text-muted hover:text-ink">
          ← início
        </Link>
      </div>
      <CompendioClient characters={characters} allTags={tags} />
    </div>
  );
}
