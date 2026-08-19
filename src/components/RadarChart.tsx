import type { CharacterStats } from "@/lib/types";

const AXES: { key: keyof CharacterStats; label: string }[] = [
  { key: "atk", label: "ATK" },
  { key: "def", label: "DEF" },
  { key: "vida", label: "VIDA" },
  { key: "mana", label: "MANA" },
];

// Escala única e compartilhada entre todos os personagens: como stats somam
// sempre 10, manter os 4 eixos na mesma escala é o que faz o polígono
// comunicar "mesmo orçamento, silhueta diferente" em vez de reescalar cada
// eixo pro próprio máximo (o que destruiria essa propriedade).
const SCALE_MAX = 6;
const RINGS = [2, 4, 6];
const SIZE = 220;
const CENTER = SIZE / 2;
const RADIUS = 70;
const LABEL_RADIUS = RADIUS + 24;
// evita que o rótulo esquerdo/direito seja cortado pela borda do viewBox:
// cada eixo cresce pro lado que sobra espaço, em vez de sempre centralizar.
const LABEL_ANCHOR: ("start" | "middle" | "end")[] = ["middle", "end", "middle", "start"];

function pointAt(index: number, fraction: number) {
  // eixo 0 no topo, sentido horário
  const angle = -Math.PI / 2 + index * (Math.PI / 2);
  const r = RADIUS * fraction;
  return {
    x: CENTER + r * Math.cos(angle),
    y: CENTER + r * Math.sin(angle),
  };
}

function labelPointAt(index: number) {
  const angle = -Math.PI / 2 + index * (Math.PI / 2);
  return {
    x: CENTER + LABEL_RADIUS * Math.cos(angle),
    y: CENTER + LABEL_RADIUS * Math.sin(angle),
  };
}

export function RadarChart({
  stats,
  color,
  characterName,
}: {
  stats: CharacterStats;
  color: string;
  characterName: string;
}) {
  const dataPoints = AXES.map((axis, i) => pointAt(i, Math.min(stats[axis.key] / SCALE_MAX, 1)));
  const polygon = dataPoints.map((p) => `${p.x},${p.y}`).join(" ");

  return (
    <svg
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      width={SIZE}
      height={SIZE}
      role="img"
      aria-label={`Atributos de ${characterName}: ataque ${stats.atk}, defesa ${stats.def}, vida ${stats.vida}, mana ${stats.mana}, de um total de 10 pontos`}
    >
      {/* grade */}
      {RINGS.map((ring) => {
        const pts = AXES.map((_, i) => pointAt(i, ring / SCALE_MAX));
        return (
          <polygon
            key={ring}
            points={pts.map((p) => `${p.x},${p.y}`).join(" ")}
            fill="none"
            stroke="var(--color-border)"
            strokeWidth={1}
          />
        );
      })}

      {/* eixos */}
      {AXES.map((_, i) => {
        const p = pointAt(i, 1);
        return (
          <line
            key={i}
            x1={CENTER}
            y1={CENTER}
            x2={p.x}
            y2={p.y}
            stroke="var(--color-border)"
            strokeWidth={1}
          />
        );
      })}

      {/* polígono de dados */}
      <polygon points={polygon} fill={color} fillOpacity={0.16} stroke={color} strokeWidth={2} strokeLinejoin="round" />

      {/* vértices */}
      {dataPoints.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r={4.5} fill={color} stroke="var(--color-surface)" strokeWidth={2} />
      ))}

      {/* rótulos + valor */}
      {AXES.map((axis, i) => {
        const p = labelPointAt(i);
        return (
          <text
            key={axis.key}
            x={p.x}
            y={p.y}
            textAnchor={LABEL_ANCHOR[i]}
            dominantBaseline="middle"
            fontFamily="var(--font-body)"
            fontSize={12}
            fontWeight={600}
            fill="var(--color-muted)"
          >
            <tspan>{axis.label}</tspan>
            <tspan fill="var(--color-ink)" dx={4}>
              {stats[axis.key]}
            </tspan>
          </text>
        );
      })}
    </svg>
  );
}
