-- RLS por si só não libera acesso: o role também precisa do GRANT de
-- tabela correspondente (confirmado testando contra o stack local — sem
-- isso o PostgREST devolve 42501 mesmo com a policy de select em vigor).
-- Sem grant de insert/update/delete em lugar nenhum aqui: escrita só pelas
-- funções SECURITY DEFINER (0003_room_rpcs.sql), de propósito.

grant select on characters to anon, authenticated;
grant select on rooms to anon, authenticated;
grant select on room_players to anon, authenticated;
grant select on room_seats to anon, authenticated;

-- room_judge_secrets fica sem grant nenhum pra anon/authenticated — nem
-- select. Só as funções SECURITY DEFINER (rodando como dono da tabela)
-- enxergam esse segredo. service_role recebe select mesmo assim: é o papel
-- de confiança usado por scripts administrativos/servidor, nunca exposto
-- ao navegador.
grant select on room_judge_secrets to service_role;
