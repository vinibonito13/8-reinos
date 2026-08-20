import type { Database } from "./database.types";

// O gerador de tipos do Supabase não enxerga os CHECK constraints do schema
// (format vira Json genérico, status/role/team viram string genérica). Estes
// aliases dão de volta o formato estreito que o app realmente usa — só
// leitura, nunca usados pra escrever de volta no banco.

export type RoomRow = Database["public"]["Tables"]["rooms"]["Row"];
export type PlayerRow = Database["public"]["Tables"]["room_players"]["Row"];
export type SeatRow = Database["public"]["Tables"]["room_seats"]["Row"];

export type RoomStatus = "lobby" | "drafting" | "review" | "finished";
export type JudgeMode = "gates" | "strict";
export type PlayerRole = "player" | "judge" | "spectator";
export type Team = "A" | "B";

export interface DraftFormatSummary {
  mode: "3v3" | "4v4";
  teamSize: number;
}

export function roomStatus(room: RoomRow): RoomStatus {
  return room.status as RoomStatus;
}

export function roomJudgeMode(room: RoomRow): JudgeMode {
  return room.judge_mode as JudgeMode;
}

export function roomFormat(room: RoomRow): DraftFormatSummary {
  return room.format as unknown as DraftFormatSummary;
}

export function playerRole(player: PlayerRow): PlayerRole {
  return player.role as PlayerRole;
}

export function seatTeam(seat: SeatRow): Team {
  return seat.team as Team;
}
