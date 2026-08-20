// Identidade do jogador é local ao navegador: código da sala + apelido.
// Guardamos por código de sala pra sobreviver a refresh sem duplicar o
// room_players a cada F5 (ver claim_seat / join_room_by_code).

export interface LocalPlayerIdentity {
  playerId: string;
  roomId: string;
  nickname: string;
}

function key(code: string) {
  return `8reinos:player:${code.toUpperCase()}`;
}

export function getLocalIdentity(code: string): LocalPlayerIdentity | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(key(code));
  if (!raw) return null;
  try {
    return JSON.parse(raw) as LocalPlayerIdentity;
  } catch {
    return null;
  }
}

// useSyncExternalStore exige que getSnapshot devolva a MESMA referência
// enquanto o valor não muda de verdade — getLocalIdentity sozinha faz um
// JSON.parse novo a cada chamada, o que vira um loop infinito de render.
// Este cache guarda o último JSON bruto por código e só reanalisa quando
// ele muda.
const snapshotCache = new Map<string, { raw: string | null; parsed: LocalPlayerIdentity | null }>();

export function getLocalIdentitySnapshot(code: string): LocalPlayerIdentity | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(key(code));
  const cached = snapshotCache.get(code);
  if (cached && cached.raw === raw) return cached.parsed;

  let parsed: LocalPlayerIdentity | null = null;
  if (raw) {
    try {
      parsed = JSON.parse(raw) as LocalPlayerIdentity;
    } catch {
      parsed = null;
    }
  }
  snapshotCache.set(code, { raw, parsed });
  return parsed;
}

export function setLocalIdentity(code: string, identity: LocalPlayerIdentity) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(key(code), JSON.stringify(identity));
}

export function clearLocalIdentity(code: string) {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(key(code));
}
