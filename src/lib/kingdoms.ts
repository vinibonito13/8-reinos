export interface KingdomInfo {
  id: string;
  name: string;
  icon: string;
  color: string;
}

/**
 * Cor de assinatura de cada reino, extraída da arte e do ícone das fichas
 * (dois personagens por reino, comparados entre si). Sombra e Vento foram
 * confirmados com o usuário no plano de design do Sprint 0 — ver DECISIONS.md.
 */
export const KINGDOMS: KingdomInfo[] = [
  { id: "fogo", name: "Fogo", icon: "chama", color: "#ff6a1a" },
  { id: "sombra", name: "Sombra", icon: "lua", color: "#6b4fa0" },
  { id: "gelo", name: "Gelo", icon: "floco-de-neve", color: "#2fb4d9" },
  { id: "luz", name: "Luz", icon: "brilho", color: "#f0b429" },
  { id: "natureza", name: "Natureza", icon: "folha", color: "#4caf50" },
  { id: "vento", name: "Vento", icon: "vento", color: "#9c8fe0" },
  { id: "rocha", name: "Rocha", icon: "pedra", color: "#b07c42" },
  { id: "raio", name: "Raio", icon: "raio", color: "#3fa9f5" },
];

export const KINGDOM_BY_NAME: Record<string, KingdomInfo> = Object.fromEntries(
  KINGDOMS.map((k) => [k.name, k])
);
