export type Team = "A" | "B";
export type DraftActionKind = "ban" | "pick";

export interface DraftStep {
  action: DraftActionKind;
  team: Team;
  seat: number;
}

export interface DraftFormat {
  mode: "3v3" | "4v4";
  teamSize: number;
  timerSeconds: number;
  onTimeout: "random";
  steps: DraftStep[];
}

/**
 * Um ciclo = time A bane, time B bane, time A escolhe, time B escolhe.
 * Um ciclo por assento. teamSize ciclos no total.
 */
function buildSteps(teamSize: number): DraftStep[] {
  const steps: DraftStep[] = [];
  for (let seat = 0; seat < teamSize; seat++) {
    steps.push({ action: "ban", team: "A", seat });
    steps.push({ action: "ban", team: "B", seat });
    steps.push({ action: "pick", team: "A", seat });
    steps.push({ action: "pick", team: "B", seat });
  }
  return steps;
}

export function buildDraftFormat(mode: "3v3" | "4v4"): DraftFormat {
  const teamSize = mode === "3v3" ? 3 : 4;
  return {
    mode,
    teamSize,
    timerSeconds: 30,
    onTimeout: "random",
    steps: buildSteps(teamSize),
  };
}

export const DRAFT_PRESETS: Record<"3v3" | "4v4", DraftFormat> = {
  "3v3": buildDraftFormat("3v3"),
  "4v4": buildDraftFormat("4v4"),
};
