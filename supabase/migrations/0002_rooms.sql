-- Salas, jogadores, assentos. Sem autenticação — a identidade é o código da
-- sala + apelido (persistido em localStorage no cliente). Todo write passa
-- por função RPC (ver 0003_room_rpcs.sql); as tabelas em si não recebem
-- grant de insert/update/delete de anon/authenticated.

create extension if not exists pgcrypto;

create table rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  status text not null default 'lobby' check (status in ('lobby', 'drafting', 'review', 'finished')),
  format jsonb not null default '{"mode": "3v3", "teamSize": 3}'::jsonb,
  judge_mode text not null default 'gates' check (judge_mode in ('gates', 'strict')),
  judge_player_id uuid,
  created_at timestamptz not null default now()
);

-- Código do juiz mora numa tabela separada, sem policy de select pra
-- anon/authenticated — assim `rooms` inteira pode ser lida (e assinada via
-- Realtime) sem nunca vazar o segredo que distingue o Juiz de um jogador
-- comum. Só a RPC judge_authenticate() (SECURITY DEFINER) enxerga isso.
create table room_judge_secrets (
  room_id uuid primary key references rooms(id) on delete cascade,
  judge_code text not null unique
);

create table room_players (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references rooms(id) on delete cascade,
  nickname text not null,
  role text not null check (role in ('player', 'judge', 'spectator')),
  has_device boolean not null default true,
  last_seen_at timestamptz not null default now()
);

alter table rooms add constraint rooms_judge_player_fk
  foreign key (judge_player_id) references room_players(id);

create table room_seats (
  room_id uuid not null references rooms(id) on delete cascade,
  team text not null check (team in ('A', 'B')),
  seat_index int not null check (seat_index >= 0),
  occupant_player_id uuid references room_players(id),
  controlled_by_player_id uuid references room_players(id),
  primary key (room_id, team, seat_index)
);

create index room_players_room_id_idx on room_players (room_id);
create index room_seats_room_id_idx on room_seats (room_id);

alter table rooms enable row level security;
alter table room_judge_secrets enable row level security;
alter table room_players enable row level security;
alter table room_seats enable row level security;

-- rooms, room_players e room_seats são publicamente legíveis dentro do
-- modelo de confiança do produto: quem tem o código da sala já tem acesso
-- a esse estado. room_judge_secrets fica de fora de propósito (sem policy
-- de select = inacessível via PostgREST/Realtime pra anon/authenticated).
create policy "rooms are public" on rooms
  for select to anon, authenticated using (true);

create policy "room_players are public" on room_players
  for select to anon, authenticated using (true);

create policy "room_seats are public" on room_seats
  for select to anon, authenticated using (true);
