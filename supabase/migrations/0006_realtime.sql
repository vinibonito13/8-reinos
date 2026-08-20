-- Sem isso, postgres_changes não recebe nada: a publicação
-- supabase_realtime começa vazia por padrão, cada tabela precisa ser
-- adicionada explicitamente. Descoberto testando o lobby ponta a ponta —
-- os RPCs escreviam certinho, mas a sala do Juiz nunca via os jogadores
-- entrando.

alter publication supabase_realtime add table rooms;
alter publication supabase_realtime add table room_players;
alter publication supabase_realtime add table room_seats;
