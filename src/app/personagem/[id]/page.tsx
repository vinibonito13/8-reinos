import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getAllCharacters, getCharacterById } from "@/lib/characters";
import { KINGDOM_BY_NAME } from "@/lib/kingdoms";
import { RadarChart } from "@/components/RadarChart";
import { AbilityCard } from "@/components/AbilityCard";
import { KingdomBadge } from "@/components/KingdomBadge";
import { FichaZoom } from "@/components/FichaZoom";

export function generateStaticParams() {
  return getAllCharacters().map((c) => ({ id: c.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const character = getCharacterById(id);
  return { title: character ? `${character.name} — 8 Reinos` : "8 Reinos" };
}

export default async function CharacterPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const character = getCharacterById(id);
  if (!character) notFound();

  const color = KINGDOM_BY_NAME[character.kingdom]?.color ?? "#a99a87";
  const reviewNote = character.footerBadge?.startsWith("TODO_REVISAR")
    ? character.footerBadge.replace("TODO_REVISAR: ", "")
    : null;

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
      <Link href="/compendio" className="text-[12.5px] font-medium text-muted hover:text-ink">
        ← compêndio
      </Link>

      <div className="mt-4 grid gap-8 md:grid-cols-[280px_1fr]">
        <div>
          <div
            className="overflow-hidden rounded-xl border"
            style={{ borderColor: "color-mix(in srgb, " + color + " 40%, var(--color-border))" }}
          >
            <div className="relative aspect-[4/5] w-full">
              <Image
                src={`/characters/portrait/${character.id}.jpg`}
                alt={character.name}
                fill
                sizes="280px"
                className="object-cover"
                priority
              />
            </div>
          </div>
          <div className="mt-3">
            <FichaZoom characterId={character.id} characterName={character.name} />
          </div>
        </div>

        <div>
          <KingdomBadge kingdom={character.kingdom} size="md" />
          <h1 className="mt-2 font-display text-4xl font-bold text-ink">{character.name}</h1>
          <p className="mt-1 text-sm text-muted">Alcance {character.range}</p>

          <div className="mt-6 flex flex-wrap items-center gap-6 rounded-xl border border-border bg-surface p-5">
            <RadarChart stats={character.stats} color={color} characterName={character.name} />
            <div className="text-sm text-muted">
              <p className="mb-2 max-w-[22ch]">
                Todos os 16 personagens somam <strong className="text-ink">10 pontos</strong> de atributo — a
                diferença entre eles é a forma, não o tamanho.
              </p>
            </div>
          </div>

          {reviewNote && (
            <p className="mt-4 rounded-lg border border-dusk/30 bg-dusk/10 px-3 py-2 text-[12px] text-muted">
              Ícone de rodapé ainda não identificado com certeza: {reviewNote}
            </p>
          )}

          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            {character.abilities.map((ability) => (
              <AbilityCard key={ability.slot} ability={ability} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
