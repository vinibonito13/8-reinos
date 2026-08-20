-- RPCs de sala e lobby (Sprint 2). O draft em si (submit_draft_action,
-- judge_void_action, judge_approve_gate) é Sprint 3.
--
-- rooms/room_players/room_seats têm RLS habilitado com policy de SELECT
-- apenas — sem policy de insert/update/delete pra anon/authenticated, então
-- essas operações já ficam bloqueadas por padrão nas tabelas. As funções
-- abaixo são SECURITY DEFINER: rodam como o dono (postgres), então
-- conseguem escrever apesar do RLS, e são o único caminho de escrita.

create or replace function generate_room_code(p_length int)
returns text
language plpgsql
as $$
declare
  -- sem O/0/I/1 — ambíguos em voz alta ou na tela de um celular
  alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  result text := '';
begin
  for i in 1..p_length loop
    result := result || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
  end loop;
  return result;
end;
$$;

create or replace function format_for_mode(p_mode text)
returns jsonb
language sql
immutable
as $$
  select case p_mode
    when '3v3' then '{"mode": "3v3", "teamSize": 3}'::jsonb
    when '4v4' then '{"mode": "4v4", "teamSize": 4}'::jsonb
    else null
  end;
$$;

create or replace function create_room(p_judge_nickname text, p_mode text default '3v3')
returns table (room_id uuid, code text, judge_code text, judge_player_id uuid)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_format jsonb := format_for_mode(p_mode);
  v_team_size int;
  v_code text;
  v_judge_code text;
  v_room_id uuid;
  v_judge_player_id uuid;
begin
  if v_format is null then
    raise exception 'formato inválido: %', p_mode;
  end if;
  v_team_size := (v_format->>'teamSize')::int;

  loop
    v_code := generate_room_code(6);
    exit when not exists (select 1 from rooms r where r.code = v_code);
  end loop;

  loop
    v_judge_code := generate_room_code(8);
    exit when not exists (select 1 from room_judge_secrets s where s.judge_code = v_judge_code);
  end loop;

  insert into rooms (code, format) values (v_code, v_format) returning id into v_room_id;
  insert into room_judge_secrets (room_id, judge_code) values (v_room_id, v_judge_code);

  insert into room_players (room_id, nickname, role, has_device)
    values (v_room_id, p_judge_nickname, 'judge', true)
    returning id into v_judge_player_id;

  update rooms set judge_player_id = v_judge_player_id where id = v_room_id;

  insert into room_seats (room_id, team, seat_index)
  select v_room_id, t, s
  from unnest(array['A', 'B']) as t
  cross join generate_series(0, v_team_size - 1) as s;

  return query select v_room_id, v_code, v_judge_code, v_judge_player_id;
end;
$$;

grant execute on function create_room(text, text) to anon, authenticated;

create or replace function join_room_by_code(p_code text, p_nickname text, p_as_spectator boolean default false)
returns table (room_id uuid, player_id uuid)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room_id uuid;
  v_player_id uuid;
begin
  select id into v_room_id from rooms where code = upper(p_code);
  if v_room_id is null then
    raise exception 'sala não encontrada';
  end if;

  insert into room_players (room_id, nickname, role, has_device)
    values (v_room_id, p_nickname, case when p_as_spectator then 'spectator' else 'player' end, true)
    returning id into v_player_id;

  return query select v_room_id, v_player_id;
end;
$$;

grant execute on function join_room_by_code(text, text, boolean) to anon, authenticated;

create or replace function touch_player(p_player_id uuid)
returns void
language sql
security definer
set search_path = public
as $$
  update room_players set last_seen_at = now() where id = p_player_id;
$$;

grant execute on function touch_player(uuid) to anon, authenticated;

create or replace function claim_seat(p_player_id uuid, p_room_id uuid, p_team text, p_seat_index int)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text;
  v_status text;
begin
  select role into v_role from room_players where id = p_player_id and room_id = p_room_id;
  if v_role is null then
    raise exception 'jogador não pertence a essa sala';
  end if;
  if v_role <> 'player' then
    raise exception 'só jogadores ocupam assento';
  end if;

  select status into v_status from rooms where id = p_room_id;
  if v_status <> 'lobby' then
    raise exception 'sala não está mais no lobby';
  end if;

  update room_seats
    set occupant_player_id = null, controlled_by_player_id = null
    where room_id = p_room_id and occupant_player_id = p_player_id and not (team = p_team and seat_index = p_seat_index);

  update room_seats
    set occupant_player_id = p_player_id, controlled_by_player_id = p_player_id
    where room_id = p_room_id and team = p_team and seat_index = p_seat_index
      and (occupant_player_id is null or occupant_player_id = p_player_id);

  if not found then
    raise exception 'assento já ocupado';
  end if;
end;
$$;

grant execute on function claim_seat(uuid, uuid, text, int) to anon, authenticated;

create or replace function release_seat(p_player_id uuid, p_room_id uuid)
returns void
language sql
security definer
set search_path = public
as $$
  update room_seats
    set occupant_player_id = null, controlled_by_player_id = null
    where room_id = p_room_id and occupant_player_id = p_player_id;
$$;

grant execute on function release_seat(uuid, uuid) to anon, authenticated;

create or replace function judge_authenticate(p_judge_code text)
returns table (room_id uuid, code text, judge_player_id uuid)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room_id uuid;
begin
  select s.room_id into v_room_id from room_judge_secrets s where s.judge_code = p_judge_code;
  if v_room_id is null then
    raise exception 'código de juiz inválido';
  end if;
  return query
    select r.id, r.code, r.judge_player_id from rooms r where r.id = v_room_id;
end;
$$;

grant execute on function judge_authenticate(text) to anon, authenticated;

-- toda função judge_* recebe o judge_code e revalida contra o segredo da
-- sala — o cliente nunca é "confiável" só porque está na tela do juiz.
create or replace function assert_judge(p_room_id uuid, p_judge_code text)
returns void
language plpgsql
as $$
begin
  if not exists (
    select 1 from room_judge_secrets s where s.room_id = p_room_id and s.judge_code = p_judge_code
  ) then
    raise exception 'não autorizado: código de juiz não confere com a sala';
  end if;
end;
$$;

create or replace function judge_add_headless_player(
  p_room_id uuid, p_judge_code text, p_nickname text,
  p_team text, p_seat_index int, p_controlled_by_player_id uuid
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_player_id uuid;
begin
  perform assert_judge(p_room_id, p_judge_code);

  if not exists (select 1 from room_players where id = p_controlled_by_player_id and room_id = p_room_id) then
    raise exception 'operador precisa ser alguém já na sala';
  end if;

  insert into room_players (room_id, nickname, role, has_device)
    values (p_room_id, p_nickname, 'player', false)
    returning id into v_player_id;

  update room_seats
    set occupant_player_id = v_player_id, controlled_by_player_id = p_controlled_by_player_id
    where room_id = p_room_id and team = p_team and seat_index = p_seat_index;

  if not found then
    raise exception 'assento não existe nessa sala';
  end if;

  return v_player_id;
end;
$$;

grant execute on function judge_add_headless_player(uuid, text, text, text, int, uuid) to anon, authenticated;

create or replace function judge_reassign_seat(
  p_room_id uuid, p_judge_code text, p_team text, p_seat_index int,
  p_occupant_player_id uuid, p_controlled_by_player_id uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform assert_judge(p_room_id, p_judge_code);

  if p_occupant_player_id is not null and not exists
    (select 1 from room_players where id = p_occupant_player_id and room_id = p_room_id) then
    raise exception 'dono do assento precisa pertencer à sala';
  end if;
  if p_controlled_by_player_id is not null and not exists
    (select 1 from room_players where id = p_controlled_by_player_id and room_id = p_room_id) then
    raise exception 'operador precisa pertencer à sala';
  end if;

  if p_occupant_player_id is not null then
    update room_seats
      set occupant_player_id = null, controlled_by_player_id = null
      where room_id = p_room_id and occupant_player_id = p_occupant_player_id
        and not (team = p_team and seat_index = p_seat_index);
  end if;

  update room_seats
    set occupant_player_id = p_occupant_player_id, controlled_by_player_id = p_controlled_by_player_id
    where room_id = p_room_id and team = p_team and seat_index = p_seat_index;

  if not found then
    raise exception 'assento não existe nessa sala';
  end if;
end;
$$;

grant execute on function judge_reassign_seat(uuid, text, text, int, uuid, uuid) to anon, authenticated;

create or replace function judge_set_format(p_room_id uuid, p_judge_code text, p_mode text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_format jsonb := format_for_mode(p_mode);
  v_team_size int;
  v_status text;
begin
  perform assert_judge(p_room_id, p_judge_code);
  if v_format is null then
    raise exception 'formato inválido: %', p_mode;
  end if;

  select status into v_status from rooms where id = p_room_id;
  if v_status <> 'lobby' then
    raise exception 'não dá pra trocar o formato fora do lobby';
  end if;

  v_team_size := (v_format->>'teamSize')::int;

  update rooms set format = v_format where id = p_room_id;
  delete from room_seats where room_id = p_room_id;
  insert into room_seats (room_id, team, seat_index)
    select p_room_id, t, s
    from unnest(array['A', 'B']) as t
    cross join generate_series(0, v_team_size - 1) as s;
end;
$$;

grant execute on function judge_set_format(uuid, text, text) to anon, authenticated;

create or replace function judge_set_mode(p_room_id uuid, p_judge_code text, p_mode text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform assert_judge(p_room_id, p_judge_code);
  if p_mode not in ('gates', 'strict') then
    raise exception 'modo inválido: %', p_mode;
  end if;
  update rooms set judge_mode = p_mode where id = p_room_id;
end;
$$;

grant execute on function judge_set_mode(uuid, text, text) to anon, authenticated;

create or replace function judge_rename_room_player(p_room_id uuid, p_judge_code text, p_player_id uuid, p_nickname text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform assert_judge(p_room_id, p_judge_code);
  update room_players set nickname = p_nickname where id = p_player_id and room_id = p_room_id;
end;
$$;

grant execute on function judge_rename_room_player(uuid, text, uuid, text) to anon, authenticated;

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

  update rooms set status = 'drafting' where id = p_room_id;
end;
$$;

grant execute on function judge_release_draft(uuid, text) to anon, authenticated;
