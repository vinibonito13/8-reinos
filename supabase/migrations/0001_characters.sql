-- Personagens: somente leitura, semeado a partir de src/data/characters.json.
-- Fonte de verdade continua sendo o JSON no repo; esta tabela existe pra dar
-- ao Postgres uma FK estável (draft_actions.character_id) e permitir
-- realtime/consulta sem reimplementar o parser no cliente a cada request.

create table if not exists characters (
  id text primary key,
  name text not null,
  kingdom text not null,
  kingdom_icon text not null,
  range int not null,
  atk int not null,
  def int not null,
  vida int not null,
  mana int not null,
  footer_badge text,
  abilities jsonb not null
);

alter table characters enable row level security;

create policy "characters are public" on characters
  for select
  to anon, authenticated
  using (true);

-- Sem grants de insert/update/delete pra anon/authenticated: a tabela é
-- semeada por migration (ver 0004_seed_characters.sql), nunca pelo cliente.
