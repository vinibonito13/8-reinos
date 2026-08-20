# 8 Reinos — Compêndio & Sala de Draft

Aplicação web para o jogo de tabuleiro **8 Reinos**: um compêndio público dos 16 personagens e uma sala de draft em tempo real (estilo League of Legends) conduzida por um Juiz.

Autor do jogo: Daniel. Contexto completo do produto está no prompt original do projeto — este arquivo é o resumo operacional para trabalhar no código.

## Stack

- Next.js (App Router) + TypeScript
- Tailwind CSS v4
- Supabase: Postgres, Realtime (`postgres_changes` + Presence), Storage
- Deploy: Vercel
- Sem autenticação. Identidade = `código de sala + apelido`, persistida em `localStorage`.
- Processamento de imagem: `sharp` (scripts locais, não roda em produção)

Mobile-first para jogadores. A tela do Juiz é a exceção — pode e deve usar largura de tablet/notebook, com mais densidade de informação.

### Rodando localmente

```
npx supabase start          # sobe Postgres/Realtime/Studio locais via Docker
cp .env.example .env.local  # preencher com as credenciais que `supabase start` imprime
npm run dev
```

`npx supabase db reset` reaplica todas as migrations do zero (inclui o seed dos personagens). `npx supabase gen types typescript --local > src/lib/supabase/database.types.ts` depois de qualquer migration nova — nunca editar esse arquivo à mão.

## Estrutura de dados dos personagens

`src/data/characters.json` é a **fonte de verdade**, transcrita literalmente das fichas oficiais.

- 16 personagens, 8 reinos, 2 personagens por reino.
- `stats` (atk/def/vida/mana) somam sempre **10** — é orçamento de design. Comparação entre personagens é sobre forma (radar), não tamanho.
- `cost.resource` pode ser `"mana"` **ou** `"vida"` (ex.: Dreikus). Nunca assumir mana.
- A habilidade de `slot: 4` é sempre `ultimate: true`.
- Tags (`fora-do-turno`, `passiva`, `global`, `dado`, etc.) são derivadas, só para filtro — o texto de `description` é a regra real e **nunca deve ser reescrito, resumido ou "melhorado"**, incluindo as quebras de linha (`\n`).
- `footerBadge` pode conter `"TODO_REVISAR: ..."` — ícone de rodapé ainda não identificado com certeza. Não inventar significado.

Regra dura herdada do briefing: **texto de habilidade é regra de jogo.** Renderizar literal.

## Assets

- `public/characters/full/{id}.jpg` — ficha completa (redimensionada para web, ainda dá zoom).
- `public/characters/portrait/{id}.jpg` — retrato recortado (grade, inspetor do draft). Gerado por `scripts/process-assets.mjs` a partir de uma caixa de recorte fixa (34%–69% horizontal, 10.5%–92% vertical da ficha original) — testada visualmente contra várias fichas, isola a arte central evitando o placar de habilidades, o medidor de XP e a barra de status.
- `public/logo-8-reinos.png` — logo com fundo transparente (chroma-key aplicado sobre o JPG preto original; ver DECISIONS.md).
- `public/mapa-8-reinos.jpg` — mapa do tabuleiro, otimizado. Uso único: tela inicial. Não é papel de parede atrás da grade de personagens.

Para reprocessar os assets a partir da pasta original: `node scripts/process-assets.mjs` (caminho de origem hardcoded no topo do script).

## Papéis

- **Jogador** — ocupa um assento, age quando é a vez daquele assento.
- **Juiz** — não ocupa assento, não escolhe personagem para si (assumido — `[PREENCHER]` do prompt original nunca foi confirmado pelo Daniel; se algum dia ele jogar enquanto arbitra, isso vira confiança de mesa, não regra de software). Monta times, adiciona jogador sem dispositivo, age em nome de qualquer assento, anula qualquer ação, libera transições de fase. Entra por um código separado (`judge_code`), nunca pelo código de sala dos jogadores.
- **Espectador** — entra pelo código, vê, não age. Quem entra numa sala escolhe explicitamente "só quero assistir" na tela de entrada.

## Modelo de dados (Supabase/Postgres)

Schema real em `supabase/migrations/`. Resumo:

```
characters           — seed a partir de characters.json (0004). Somente leitura.
rooms                 — code (6 chars, sem O/0/I/1), status, format (jsonb {mode, teamSize}),
                        judge_mode, judge_player_id, created_at
room_judge_secrets    — room_id, judge_code — tabela separada, SEM policy de select
                        pra anon/authenticated (nem RLS libera). Só rooms.code é público;
                        judge_code nunca aparece numa query direta.
room_players          — nickname, role (player|judge|spectator), has_device, last_seen_at
room_seats            — (room_id, team, seat_index) PK; occupant_player_id; controlled_by_player_id
draft_actions         — Sprint 3. step_index, action, team, seat_index, character_id,
                        actor_player_id, on_behalf_of_seat, created_at, approved_at,
                        voided_at, voided_by_player_id, void_reason
                        UNIQUE (room_id, step_index)   WHERE voided_at IS NULL
                        UNIQUE (room_id, character_id) WHERE voided_at IS NULL
```

Toda escrita passa por função RPC `SECURITY DEFINER` (`supabase/migrations/0003_room_rpcs.sql`) — `rooms`/`room_players`/`room_seats` têm RLS com policy de **select apenas**, então insert/update/delete direto nas tabelas já fica bloqueado pra `anon`/`authenticated` independente da RPC existir. Cada RPC de juiz recebe o `judge_code` e revalida contra `room_judge_secrets` (`assert_judge()`) — a tela do juiz nunca é "confiável" só por estar na URL certa.

Duas pegadinhas do Supabase local que já mordi, documentadas pra não repetir:

1. **RLS não libera acesso sozinha.** PostgREST também exige `GRANT SELECT` de tabela pro role (`anon`/`authenticated`) — sem isso, `42501` mesmo com a policy em vigor. Ver `0005_grants.sql`.
2. **Realtime não escuta tabela nenhuma por padrão.** `postgres_changes` só dispara pra tabelas explicitamente adicionadas à publication `supabase_realtime` (`alter publication supabase_realtime add table ...`). Sem isso os RPCs escrevem certinho e a UI simplesmente nunca atualiza — nenhum erro, nenhum aviso. Ver `0006_realtime.sql`.

Invariantes que não devem ser quebrados:

1. **`occupant` ≠ `controlled_by`.** O dono do assento (quem "é" aquele personagem) pode ser diferente de quem toca na tela. Resolve jogador sem celular sem precisar de exceção na regra de autorização. `claim_seat` (jogador) sempre iguala os dois; só `judge_reassign_seat` pode separá-los.
2. **Um jogador só ocupa um assento por vez.** `claim_seat` e `judge_reassign_seat` esvaziam qualquer outro assento do mesmo `occupant_player_id` na sala antes de preencher o novo.
3. **Ações do draft nunca são deletadas, só anuladas** (`voided_at`) — vale a partir do Sprint 3. Histórico completo é auditável.
4. **Índices únicos são parciais** (`WHERE voided_at IS NULL`). Sem isso, uma correção do juiz quebra o banco ao tentar reusar `step_index` ou `character_id`.
5. **Trocar o formato (`judge_set_format`) recria os assentos do zero.** Só é permitido com `status = 'lobby'` — não existe draft em andamento pra perder dado.

## Formato do draft

Gerado por função de ciclos (`src/lib/draft-format.ts`), nunca escrito à mão. Um ciclo = `ban A → ban B → pick A → pick B`, um ciclo por assento.

| Modo | Assentos/time | Passos | Bans | Picks | Sobram |
|---|---|---|---|---|---|
| 3v3 | 3 | 12 | 6 | 6 | 4 de 16 |
| 4v4 | 4 | 16 | 8 | 8 | **0 de 16** |

No 4v4 o pool se esgota — é regra intencional, confirmada pelo autor. **Nunca implementar validação que impeça isso ou avisar que o formato "esgota o pool".** A UI deve só mostrar o contador de restantes com honestidade.

### Autorização (regra única, sem casos especiais)

> O ator é autorizado a agir no passo N se for o `controlled_by_player_id` do assento daquele passo, **ou** se for o juiz da sala.

Toda ação grava `actor_player_id` (quem tocou) e `on_behalf_of_seat` (por quem). Tela de resultado mostra o dono do assento; histórico mostra quem tocou.

### Timer

30s por ação. Âncora: `COALESCE(approved_at, created_at)` da ação anterior. Timeout → `onTimeout: "random"` (vale pra ban e pick). O relógio client-side é cosmético — quem decide é o servidor. Juiz pode pausar.

### Modos de condução do Juiz

- **`gates`** (padrão): Juiz aprova só as transições de fase (`lobby→drafting`, `review→finished`); `drafting→review` é automático. Pode anular qualquer ação a qualquer momento.
- **`strict`**: cada ban/pick fica pendente até aprovação do juiz. Custo: 16 aprovações num 4v4 — deixar isso visível na configuração da sala.

### Regras que só o servidor garante (RPC Postgres)

`submit_draft_action`, `judge_void_action`, `judge_approve_gate`, `judge_reassign_seat`. Nunca confiar no cliente para: quem pode agir, disponibilidade do personagem, ordem do `step_index`, aprovação prévia em `strict`, autoria de anulação, transição automática de fase no último passo.

Realtime via `postgres_changes` (em `draft_actions` e `room_seats`, filtrado por `room_id`) + Presence. Sem polling.

## Rotas

- `/` — início (logo, mapa, atalho pro compêndio, entrar em sala por código)
- `/compendio`, `/personagem/[id]` — Sprint 1
- `/sala/nova` — criação de sala (quem cria já é o Juiz)
- `/sala/[code]` — lobby do jogador/espectador; pede apelido na primeira visita
- `/juiz/[judgeCode]` — painel do Juiz; o link inteiro é o "código", não deixar vazar

Identidade do jogador vive em `localStorage` por código de sala (`src/lib/local-identity.ts`), lida via `useSyncExternalStore` — **cuidado**: `getSnapshot` precisa devolver a mesma referência entre chamadas quando o valor não mudou (`getLocalIdentitySnapshot` faz cache do JSON bruto), senão é loop infinito de render. O Juiz não usa `localStorage`: o `judgeCode` na URL já é a credencial, revalidada a cada carga via `judge_authenticate`.

## Direção visual

Ver `DECISIONS.md` para o histórico da paleta por reino (2 reinos tiveram leitura de cor ambígua na extração automática, já confirmados com o Daniel).

- A arte é o produto — interface emoldura, não compete.
- Duas famílias tipográficas: display com personalidade (nomes/títulos, parentesco com a caixa-alta condensada das fichas) + texto que aguenta parágrafo de habilidade.
- Tela do Juiz se diferencia por densidade de informação, não por "botão vermelho maior".
- Ban tem peso (transição, não explosão de partículas). Anulação do juiz tem tratamento visual próprio — precisa ser óbvia sem ser um susto.
- Piso de qualidade: responsivo até 360px, foco de teclado visível, `prefers-reduced-motion` respeitado.

## Convenções

- Componentes em português quando nomeiam conceitos do domínio do jogo (ex.: `Inspetor`, `PainelDeTime`); nomes técnicos genéricos em inglês, seguindo a convenção usual de código.
- `id` dos personagens é sempre kebab-case a partir do nome oficial (`mestre-lo`).
- Nunca alterar `src/data/characters.json` à mão além de correções de encoding/estrutura — o conteúdo de jogo vem do Daniel.
- Sprints têm portão de aprovação: ao final de cada um, parar e mostrar antes de seguir.
