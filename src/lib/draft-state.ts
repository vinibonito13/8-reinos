import type { DraftFormat, DraftStep, Team } from "./draft-format";

export interface DraftActionRow {
  id: string;
  room_id: string;
  step_index: number;
  action: "ban" | "pick";
  team: string;
  seat_index: number;
  character_id: string;
  actor_player_id: string;
  auto: boolean;
  created_at: string;
  approved_at: string | null;
  voided_at: string | null;
  voided_by_player_id: string | null;
  void_reason: string | null;
}

export function getActiveActions(actions: DraftActionRow[]): DraftActionRow[] {
  return actions.filter((a) => !a.voided_at);
}

export function getCurrentStepIndex(actions: DraftActionRow[]): number {
  return getActiveActions(actions).length;
}

export function getCurrentStep(format: DraftFormat, actions: DraftActionRow[]): DraftStep | null {
  return format.steps[getCurrentStepIndex(actions)] ?? null;
}

export function isDraftComplete(format: DraftFormat, actions: DraftActionRow[]): boolean {
  return getCurrentStepIndex(actions) >= format.steps.length;
}

export function getUnavailableCharacterIds(actions: DraftActionRow[]): Set<string> {
  return new Set(getActiveActions(actions).map((a) => a.character_id));
}

export function getTeamPicks(actions: DraftActionRow[], team: Team): DraftActionRow[] {
  return getActiveActions(actions)
    .filter((a) => a.action === "pick" && a.team === team)
    .sort((a, b) => a.seat_index - b.seat_index);
}

/**
 * Âncora do timer do passo atual: `drafting_started_at` da sala pro passo
 * 0, senão `approved_at` (ou `created_at`) da ação anterior — espelha a
 * regra do servidor em `apply_timeout_if_expired`.
 */
export function getCurrentStepAnchor(
  draftingStartedAt: string | null,
  roomCreatedAt: string,
  actions: DraftActionRow[]
): string {
  const index = getCurrentStepIndex(actions);
  if (index === 0) return draftingStartedAt ?? roomCreatedAt;
  const prev = getActiveActions(actions).find((a) => a.step_index === index - 1);
  return prev?.approved_at ?? prev?.created_at ?? draftingStartedAt ?? roomCreatedAt;
}

export function computeDeadlineMs(anchorIso: string, pauseOffsetSeconds: number): number {
  return new Date(anchorIso).getTime() + pauseOffsetSeconds * 1000 + 30_000;
}
