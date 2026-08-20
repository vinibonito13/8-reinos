-- Sprint 4: único pedaço de backend que faltava para a autoridade do juiz
-- — o resto (void, approve, pause/resume) já existia desde o Sprint 3.
-- Homologação é o portão review -> finished: a partir daí `judge_void_action`
-- já recusa (checa status = 'finished'), então esse é o "ponto sem volta".

create or replace function judge_homologate(p_room_id uuid, p_judge_code text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_status text;
begin
  perform assert_judge(p_room_id, p_judge_code);

  select status into v_status from rooms where id = p_room_id;
  if v_status <> 'review' then
    raise exception 'sala precisa estar em revisão pra ser homologada';
  end if;

  update rooms set status = 'finished' where id = p_room_id;
end;
$$;

grant execute on function judge_homologate(uuid, text) to anon, authenticated;
