import { getSupabaseClient } from "./client";

function unwrap<T>({ data, error }: { data: T | null; error: { message: string } | null }): T {
  if (error) throw new Error(error.message);
  if (data === null) throw new Error("resposta vazia do servidor");
  return data;
}

function unwrapVoid({ error }: { error: { message: string } | null }): void {
  if (error) throw new Error(error.message);
}

export async function createRoom(judgeNickname: string, mode: "3v3" | "4v4") {
  const supabase = getSupabaseClient();
  const rows = unwrap(await supabase.rpc("create_room", { p_judge_nickname: judgeNickname, p_mode: mode }));
  return rows[0];
}

export async function joinRoomByCode(code: string, nickname: string, asSpectator = false) {
  const supabase = getSupabaseClient();
  const rows = unwrap(
    await supabase.rpc("join_room_by_code", { p_code: code, p_nickname: nickname, p_as_spectator: asSpectator })
  );
  return rows[0];
}

export async function touchPlayer(playerId: string) {
  const supabase = getSupabaseClient();
  await supabase.rpc("touch_player", { p_player_id: playerId });
}

export async function claimSeat(playerId: string, roomId: string, team: "A" | "B", seatIndex: number) {
  const supabase = getSupabaseClient();
  unwrapVoid(await supabase.rpc("claim_seat", { p_player_id: playerId, p_room_id: roomId, p_team: team, p_seat_index: seatIndex }));
}

export async function releaseSeat(playerId: string, roomId: string) {
  const supabase = getSupabaseClient();
  unwrapVoid(await supabase.rpc("release_seat", { p_player_id: playerId, p_room_id: roomId }));
}

export async function judgeAuthenticate(judgeCode: string) {
  const supabase = getSupabaseClient();
  const rows = unwrap(await supabase.rpc("judge_authenticate", { p_judge_code: judgeCode }));
  return rows[0];
}

export async function judgeAddHeadlessPlayer(args: {
  roomId: string;
  judgeCode: string;
  nickname: string;
  team: "A" | "B";
  seatIndex: number;
  controlledByPlayerId: string;
}) {
  const supabase = getSupabaseClient();
  return unwrap(
    await supabase.rpc("judge_add_headless_player", {
      p_room_id: args.roomId,
      p_judge_code: args.judgeCode,
      p_nickname: args.nickname,
      p_team: args.team,
      p_seat_index: args.seatIndex,
      p_controlled_by_player_id: args.controlledByPlayerId,
    })
  );
}

export async function judgeReassignSeat(args: {
  roomId: string;
  judgeCode: string;
  team: "A" | "B";
  seatIndex: number;
  occupantPlayerId: string | null;
  controlledByPlayerId: string | null;
}) {
  const supabase = getSupabaseClient();
  unwrapVoid(
    await supabase.rpc("judge_reassign_seat", {
      p_room_id: args.roomId,
      p_judge_code: args.judgeCode,
      p_team: args.team,
      p_seat_index: args.seatIndex,
      // a função aceita NULL pra esvaziar o assento; o tipo gerado (uuid
      // não-opcional) não modela isso, então o cast é seguro aqui.
      p_occupant_player_id: args.occupantPlayerId as string,
      p_controlled_by_player_id: args.controlledByPlayerId as string,
    })
  );
}

export async function judgeSetFormat(roomId: string, judgeCode: string, mode: "3v3" | "4v4") {
  const supabase = getSupabaseClient();
  unwrapVoid(await supabase.rpc("judge_set_format", { p_room_id: roomId, p_judge_code: judgeCode, p_mode: mode }));
}

export async function judgeSetMode(roomId: string, judgeCode: string, mode: "gates" | "strict") {
  const supabase = getSupabaseClient();
  unwrapVoid(await supabase.rpc("judge_set_mode", { p_room_id: roomId, p_judge_code: judgeCode, p_mode: mode }));
}

export async function judgeRenamePlayer(roomId: string, judgeCode: string, playerId: string, nickname: string) {
  const supabase = getSupabaseClient();
  unwrapVoid(
    await supabase.rpc("judge_rename_room_player", {
      p_room_id: roomId,
      p_judge_code: judgeCode,
      p_player_id: playerId,
      p_nickname: nickname,
    })
  );
}

export async function judgeReleaseDraft(roomId: string, judgeCode: string) {
  const supabase = getSupabaseClient();
  unwrapVoid(await supabase.rpc("judge_release_draft", { p_room_id: roomId, p_judge_code: judgeCode }));
}

export async function submitDraftAction(args: {
  roomId: string;
  actorPlayerId: string;
  stepIndex: number;
  characterId: string;
  judgeCode?: string;
}) {
  const supabase = getSupabaseClient();
  unwrapVoid(
    await supabase.rpc("submit_draft_action", {
      p_room_id: args.roomId,
      p_actor_player_id: args.actorPlayerId,
      p_step_index: args.stepIndex,
      p_character_id: args.characterId,
      p_judge_code: args.judgeCode,
    })
  );
}

export async function applyTimeoutIfExpired(roomId: string): Promise<boolean> {
  const supabase = getSupabaseClient();
  return unwrap(await supabase.rpc("apply_timeout_if_expired", { p_room_id: roomId }));
}

export async function judgeApproveAction(roomId: string, judgeCode: string, stepIndex: number) {
  const supabase = getSupabaseClient();
  unwrapVoid(
    await supabase.rpc("judge_approve_action", { p_room_id: roomId, p_judge_code: judgeCode, p_step_index: stepIndex })
  );
}

export async function judgeVoidAction(roomId: string, judgeCode: string, stepIndex: number, reason: string) {
  const supabase = getSupabaseClient();
  unwrapVoid(
    await supabase.rpc("judge_void_action", {
      p_room_id: roomId,
      p_judge_code: judgeCode,
      p_step_index: stepIndex,
      p_reason: reason,
    })
  );
}

export async function judgePauseTimer(roomId: string, judgeCode: string) {
  const supabase = getSupabaseClient();
  unwrapVoid(await supabase.rpc("judge_pause_timer", { p_room_id: roomId, p_judge_code: judgeCode }));
}

export async function judgeResumeTimer(roomId: string, judgeCode: string) {
  const supabase = getSupabaseClient();
  unwrapVoid(await supabase.rpc("judge_resume_timer", { p_room_id: roomId, p_judge_code: judgeCode }));
}

export async function judgeHomologate(roomId: string, judgeCode: string) {
  const supabase = getSupabaseClient();
  unwrapVoid(await supabase.rpc("judge_homologate", { p_room_id: roomId, p_judge_code: judgeCode }));
}
