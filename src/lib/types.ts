export type Resource = "mana" | "vida";

export interface AbilityCost {
  value: number;
  resource: Resource;
}

export interface Ability {
  slot: 1 | 2 | 3 | 4;
  name: string;
  cost: AbilityCost;
  tags: string[];
  description: string;
  ultimate?: boolean;
}

export interface CharacterStats {
  atk: number;
  def: number;
  vida: number;
  mana: number;
}

export interface Character {
  id: string;
  name: string;
  kingdom: string;
  kingdomIcon: string;
  range: number;
  stats: CharacterStats;
  footerBadge: string | null;
  abilities: Ability[];
}

export interface CharactersFile {
  meta: {
    game: string;
    characterCount: number;
    kingdoms: number;
    statBudget: number;
    note: string;
    resources: string[];
    markers: string[];
    globalStates: string[];
  };
  characters: Character[];
}
