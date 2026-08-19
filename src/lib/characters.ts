import raw from "@/data/characters.json";
import type { Character, CharactersFile } from "./types";

const data = raw as CharactersFile;

export const CHARACTERS: Character[] = data.characters;
export const CHARACTERS_META = data.meta;

export function getAllCharacters(): Character[] {
  return CHARACTERS;
}

export function getCharacterById(id: string): Character | undefined {
  return CHARACTERS.find((c) => c.id === id);
}

export function getAllKingdomNames(): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const c of CHARACTERS) {
    if (!seen.has(c.kingdom)) {
      seen.add(c.kingdom);
      out.push(c.kingdom);
    }
  }
  return out;
}

export function getAllAbilityTags(): string[] {
  const seen = new Set<string>();
  for (const c of CHARACTERS) {
    for (const a of c.abilities) {
      for (const t of a.tags) seen.add(t);
    }
  }
  return Array.from(seen).sort((a, b) => a.localeCompare(b, "pt-BR"));
}
