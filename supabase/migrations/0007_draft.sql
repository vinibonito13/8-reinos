-- Sprint 3: máquina de estados do draft. RPC de validação
-- (submit_draft_action) + anulação/aprovação do juiz + timer com pausa.
-- Regra única de autorização em todo lugar: controlled_by_player_id do
-- assento do passo atual, OU o juiz (via judge_code revalidado).

alter table rooms add column drafting_started_at timestamptz;
alter table rooms add column timer_paused_at timestamptz;
-- segundos (inteiro), não `interval` — mais simples e sem ambiguidade de
-- parsing do lado do cliente (o formato de saída de `interval` do Postgres
-- varia e não vale a pena reimplementar o parser em TS por causa disso).
alter table rooms add column timer_pause_offset_seconds int not null default 0;

create table draft_actions (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references rooms(id) on delete cascade,
  step_index int not null check (step_index >= 0),
  action text not null check (action in ('ban', 'pick')),
  team text not null check (team in ('A', 'B')),
  seat_index int not null check (seat_index >= 0),
  character_id text not null references characters(id),
  actor_player_id uuid not null references room_players(id),
  -- true = gerado pelo timeout (onTimeout: "random"), não por toque humano
  auto boolean not null default false,
  created_at timestamptz not null default now(),
  approved_at timestamptz,
  voided_at timestamptz,
  voided_by_player_id uuid references room_players(id),
  void_reason text
);

-- parciais: sem isso, o juiz anular o passo 5 trava o banco na hora de
-- alguém refazer o passo 5 (ou o mesmo personagem, noutro passo depois de
-- uma anulação).
create unique index draft_actions_room_step_uidx on draft_actions (room_id, step_index) where voided_at is null;
create unique index draft_actions_room_char_uidx on draft_actions (room_id, character_id) where voided_at is null;
create index draft_actions_room_id_idx on draft_actions (room_id);

alter table draft_actions enable row level security;
create policy "draft_actions are public" on draft_actions
  for select to anon, authenticated using (true);
grant select on draft_actions to anon, authenticated;

alter publication supabase_realtime add table draft_actions;

-- Espelha src/lib/draft-format.ts: um ciclo = ban A, ban B, pick A, pick B,
-- um ciclo por assento. Gerado por aritmética, nunca escrito à mão — as
-- duas implementações (SQL e TS) precisam concordar sempre.
create or replace function draft_step_at(p_team_size int, p_index int)
returns table (action text, team text, seat_index int)
language sql
immutable
as $$
  select
    case when (p_index % 4) in (0, 1) then 'ban' else 'pick' end,
    case when (p_index % 4) in (0, 2) then 'A' else 'B' end,
    p_index / 4;
$$;

-- Redefinida (era de 0003) só pra também marcar drafting_started_at —
-- âncora do timer do passo 0.
create or replace function judge_release_draft(p_room_id uuid, p_judge_code text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_status text;
  v_unfilled int;
begin
  perform assert_judge(p_room_id, p_judge_code);

  select status into v_status from rooms where id = p_room_id;
  if v_status <> 'lobby' then
    raise exception 'sala não está no lobby';
  end if;

  select count(*) into v_unfilled
    from room_seats
    where room_id = p_room_id and (occupant_player_id is null or controlled_by_player_id is null);
  if v_unfilled > 0 then
    raise exception 'todo assento precisa de dono e operador antes de liberar o draft';
  end if;

  update rooms set status = 'drafting', drafting_started_at = now() where id = p_room_id;
end;
$$;

create or replace function submit_draft_action(
  p_room_id uuid,
  p_actor_player_id uuid,
  p_step_index int,
  p_character_id text,
  p_judge_code text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_status text;
  v_judge_mode text;
  v_team_size int;
  v_total_steps int;
  v_current_index int;
  v_step record;
  v_seat record;
  v_is_judge boolean := false;
  v_approved_at timestamptz;
begin
  select status, judge_mode, (format->>'teamSize')::int
    into v_status, v_judge_mode, v_team_size
    from rooms where id = p_room_id;
  if v_status is null then
    raise exception 'sala não encontrada';
  end if;
  if v_status <> 'drafting' then
    raise exception 'sala não está em draft';
  end if;

  v_total_steps := v_team_size * 4;

  select count(*) into v_current_index from draft_actions where room_id = p_room_id and voided_at is null;
  if v_current_index >= v_total_steps then
    raise exception 'draft já completo';
  end if;
  if p_step_index <> v_current_index then
    raise exception 'passo % não é o próximo (esperado %)', p_step_index, v_current_index;
  end if;

  if v_judge_mode = 'strict' and v_current_index > 0 then
    if not exists (
      select 1 from draft_actions
      where room_id = p_room_id and step_index = v_current_index - 1
        and voided_at is null and approved_at is not null
    ) then
      raise exception 'o passo anterior ainda não foi aprovado pelo juiz';
    end if;
  end if;

  select * into v_step from draft_step_at(v_team_size, p_step_index);

  select * into v_seat from room_seats
    where room_id = p_room_id and team = v_step.team and seat_index = v_step.seat_index;
  if v_seat is null then
    raise exception 'assento não encontrado';
  end if;

  if p_judge_code is not null and exists (
    select 1 from room_judge_secrets where room_id = p_room_id and judge_code = p_judge_code
  ) then
    v_is_judge := true;
  end if;

  if not v_is_judge and v_seat.controlled_by_player_id is distinct from p_actor_player_id then
    raise exception 'você não controla esse assento agora';
  end if;

  if exists (
    select 1 from draft_actions where room_id = p_room_id and character_id = p_character_id and voided_at is null
  ) then
    raise exception 'personagem já foi escolhido ou banido';
  end if;

  v_approved_at := case when v_judge_mode = 'strict' then null else now() end;

  insert into draft_actions (room_id, step_index, action, team, seat_index, character_id, actor_player_id, approved_at)
  values (p_room_id, p_step_index, v_step.action, v_step.team, v_step.seat_index, p_character_id, p_actor_player_id, v_approved_at);

  update rooms set timer_paused_at = null, timer_pause_offset_seconds = 0 where id = p_room_id;

  if v_approved_at is not null and p_step_index + 1 >= v_total_steps then
    update rooms set status = 'review' where id = p_room_id;
  end if;
end;
$$;

grant execute on function submit_draft_action(uuid, uuid, int, text, text) to anon, authenticated;

create or replace function judge_approve_action(p_room_id uuid, p_judge_code text, p_step_index int)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_total_steps int;
begin
  perform assert_judge(p_room_id, p_judge_code);

  update draft_actions
    set approved_at = now()
    where room_id = p_room_id and step_index = p_step_index and voided_at is null and approved_at is null;

  if not found then
    raise exception 'ação não encontrada ou já aprovada';
  end if;

  select (format->>'teamSize')::int * 4 into v_total_steps from rooms where id = p_room_id;
  if p_step_index + 1 >= v_total_steps then
    update rooms set status = 'review' where id = p_room_id;
  end if;
end;
$$;

grant execute on function judge_approve_action(uuid, text, int) to anon, authenticated;

create or replace function judge_void_action(p_room_id uuid, p_judge_code text, p_step_index int, p_reason text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_judge_player_id uuid;
  v_status text;
  v_cascade_reason text;
begin
  perform assert_judge(p_room_id, p_judge_code);

  select status, judge_player_id into v_status, v_judge_player_id from rooms where id = p_room_id;
  if v_status = 'finished' then
    raise exception 'sala já foi homologada, não dá mais pra anular';
  end if;

  if not exists (
    select 1 from draft_actions where room_id = p_room_id and step_index = p_step_index and voided_at is null
  ) then
    raise exception 'ação não encontrada';
  end if;

  v_cascade_reason := 'desfeito junto com o passo ' || p_step_index || ' (anulado pelo juiz)';

  -- anula o passo alvo E tudo que veio depois: "o jogo continua dali" só
  -- faz sentido se o que já foi escolhido depois de uma etapa errada
  -- também for refeito — senão o índice de passos (contagem de ações não
  -- anuladas) fica inconsistente com o maior step_index em uso.
  update draft_actions
    set voided_at = now(),
        voided_by_player_id = v_judge_player_id,
        void_reason = case when step_index = p_step_index then p_reason else v_cascade_reason end
    where room_id = p_room_id and step_index >= p_step_index and voided_at is null;

  update rooms
    set status = 'drafting', timer_paused_at = null, timer_pause_offset_seconds = 0
    where id = p_room_id and status in ('review');
end;
$$;

grant execute on function judge_void_action(uuid, text, int, text) to anon, authenticated;

create or replace function judge_pause_timer(p_room_id uuid, p_judge_code text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform assert_judge(p_room_id, p_judge_code);
  update rooms set timer_paused_at = now() where id = p_room_id and timer_paused_at is null;
end;
$$;

grant execute on function judge_pause_timer(uuid, text) to anon, authenticated;

create or replace function judge_resume_timer(p_room_id uuid, p_judge_code text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform assert_judge(p_room_id, p_judge_code);
  update rooms
    set timer_pause_offset_seconds = timer_pause_offset_seconds + extract(epoch from (now() - timer_paused_at))::int,
        timer_paused_at = null
    where id = p_room_id and timer_paused_at is not null;
end;
$$;

grant execute on function judge_resume_timer(uuid, text) to anon, authenticated;

-- Chamada por qualquer cliente conectado quando o cronômetro cosmético dele
-- bate zero — o servidor sempre revalida o prazo antes de agir, então não
-- importa quem chama nem quantas vezes (o índice parcial e o lock de linha
-- cobrem a corrida de dois clientes chamando quase juntos).
create or replace function apply_timeout_if_expired(p_room_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_status text;
  v_team_size int;
  v_total_steps int;
  v_current_index int;
  v_paused_at timestamptz;
  v_pause_offset_seconds int;
  v_drafting_started_at timestamptz;
  v_anchor timestamptz;
  v_deadline timestamptz;
  v_step record;
  v_seat record;
  v_char_id text;
begin
  select status, (format->>'teamSize')::int, timer_paused_at, timer_pause_offset_seconds, drafting_started_at
    into v_status, v_team_size, v_paused_at, v_pause_offset_seconds, v_drafting_started_at
    from rooms where id = p_room_id
    for update;

  if v_status is distinct from 'drafting' then
    return false;
  end if;
  if v_paused_at is not null then
    return false;
  end if;

  v_total_steps := v_team_size * 4;
  select count(*) into v_current_index from draft_actions where room_id = p_room_id and voided_at is null;
  if v_current_index >= v_total_steps then
    return false;
  end if;

  if v_current_index = 0 then
    v_anchor := coalesce(v_drafting_started_at, now());
  else
    select coalesce(approved_at, created_at) into v_anchor
      from draft_actions
      where room_id = p_room_id and step_index = v_current_index - 1 and voided_at is null;
  end if;

  v_deadline := v_anchor + make_interval(secs => v_pause_offset_seconds) + interval '30 seconds';
  if now() < v_deadline then
    return false;
  end if;

  select * into v_step from draft_step_at(v_team_size, v_current_index);
  select * into v_seat from room_seats
    where room_id = p_room_id and team = v_step.team and seat_index = v_step.seat_index;

  select id into v_char_id from characters
    where id not in (select character_id from draft_actions where room_id = p_room_id and voided_at is null)
    order by random()
    limit 1;

  if v_char_id is null then
    return false;
  end if;

  insert into draft_actions (room_id, step_index, action, team, seat_index, character_id, actor_player_id, auto, approved_at)
  values (p_room_id, v_current_index, v_step.action, v_step.team, v_step.seat_index, v_char_id, v_seat.controlled_by_player_id, true, now())
  on conflict (room_id, step_index) where voided_at is null do nothing;

  update rooms set timer_paused_at = null, timer_pause_offset_seconds = 0 where id = p_room_id;

  if v_current_index + 1 >= v_total_steps then
    update rooms set status = 'review' where id = p_room_id;
  end if;

  return true;
end;
$$;

grant execute on function apply_timeout_if_expired(uuid) to anon, authenticated;
