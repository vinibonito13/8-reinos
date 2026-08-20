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

### Deploy

- Repositório: `github.com/vinibonito13/8-reinos` (branch `master`).
- Projeto Supabase hospedado: ref `czzymhayfbegqmrcadcc` (`https://czzymhayfbegqmrcadcc.supabase.co`), linkado via `npx supabase link --project-ref czzymhayfbegqmrcadcc`. `npx supabase db push` aplica migrations novas nele (não precisa de `db reset` — isso é só pro banco local).
- Vercel: importar o repo do GitHub direto no dashboard (zero config — Next.js é autodetectado). Variáveis de ambiente do projeto: `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY`, valores em Supabase dashboard → Project Settings → API. `SUPABASE_SERVICE_ROLE_KEY` não é usada em lugar nenhum do código (toda escrita passa por RPC com a anon key) — não precisa configurar em produção.
- No Supabase dashboard, checar que Auth → URL Configuration não bloqueia o domínio do Vercel se algum dia auth entrar em cena (hoje o produto não usa autenticação, então isso não afeta nada agora).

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
draft_actions         — step_index, action, team, seat_index, character_id, actor_player_id,
                        auto (true = gerado por timeout), created_at, approved_at,
                        voided_at, voided_by_player_id, void_reason
                        UNIQUE (room_id, step_index)   WHERE voided_at IS NULL
                        UNIQUE (room_id, character_id) WHERE voided_at IS NULL
```

`rooms` também carrega o estado do timer: `drafting_started_at` (âncora do passo 0), `timer_paused_at` (null = rodando), `timer_pause_offset_seconds` (inteiro — de propósito, não `interval` do Postgres, cujo formato de saída varia e não vale a pena parsear em TS).

`team`/`seat_index` em `draft_actions` já identificam "por qual assento" a ação foi — não existe coluna `on_behalf_of_seat` separada como o prompt original sugeria; teria sido redundante.

Toda escrita passa por função RPC `SECURITY DEFINER` (`supabase/migrations/0003_room_rpcs.sql`) — `rooms`/`room_players`/`room_seats` têm RLS com policy de **select apenas**, então insert/update/delete direto nas tabelas já fica bloqueado pra `anon`/`authenticated` independente da RPC existir. Cada RPC de juiz recebe o `judge_code` e revalida contra `room_judge_secrets` (`assert_judge()`) — a tela do juiz nunca é "confiável" só por estar na URL certa.

Duas pegadinhas do Supabase local que já mordi, documentadas pra não repetir:

1. **RLS não libera acesso sozinha.** PostgREST também exige `GRANT SELECT` de tabela pro role (`anon`/`authenticated`) — sem isso, `42501` mesmo com a policy em vigor. Ver `0005_grants.sql`.
2. **Realtime não escuta tabela nenhuma por padrão.** `postgres_changes` só dispara pra tabelas explicitamente adicionadas à publication `supabase_realtime` (`alter publication supabase_realtime add table ...`). Sem isso os RPCs escrevem certinho e a UI simplesmente nunca atualiza — nenhum erro, nenhum aviso. Ver `0006_realtime.sql`.

Invariantes que não devem ser quebrados:

1. **`occupant` ≠ `controlled_by`.** O dono do assento (quem "é" aquele personagem) pode ser diferente de quem toca na tela. Resolve jogador sem celular sem precisar de exceção na regra de autorização. `claim_seat` (jogador) sempre iguala os dois; só `judge_reassign_seat` pode separá-los.
2. **Um jogador só ocupa um assento por vez.** `claim_seat` e `judge_reassign_seat` esvaziam qualquer outro assento do mesmo `occupant_player_id` na sala antes de preencher o novo.
3. **Ações do draft nunca são deletadas, só anuladas** (`voided_at`). Histórico completo é auditável.
4. **Índices únicos são parciais** (`WHERE voided_at IS NULL`). Sem isso, uma correção do juiz quebra o banco ao tentar reusar `step_index` ou `character_id`.
5. **Trocar o formato (`judge_set_format`) recria os assentos do zero.** Só é permitido com `status = 'lobby'` — não existe draft em andamento pra perder dado.
6. **Anular um passo anula em cascata tudo que veio depois dele.** `current_step_index` é `count(draft_actions não anuladas)` — se voidasse só o passo N deixando N+1 intacto, essa contagem ficaria inconsistente com o maior `step_index` em uso. Também é a leitura correta de "o jogo continua dali": o que foi escolhido depois de uma etapa errada foi escolhido com informação errada.

## Formato do draft

Gerado por função de ciclos (`src/lib/draft-format.ts`), nunca escrito à mão. Um ciclo = `ban A → ban B → pick A → pick B`, um ciclo por assento.

| Modo | Assentos/time | Passos | Bans | Picks | Sobram |
|---|---|---|---|---|---|
| 3v3 | 3 | 12 | 6 | 6 | 4 de 16 |
| 4v4 | 4 | 16 | 8 | 8 | **0 de 16** |

No 4v4 o pool se esgota — é regra intencional, confirmada pelo autor. **Nunca implementar validação que impeça isso ou avisar que o formato "esgota o pool".** A UI deve só mostrar o contador de restantes com honestidade.

### Autorização (regra única, sem casos especiais)

> O ator é autorizado a agir no passo N se for o `controlled_by_player_id` do assento daquele passo, **ou** se for o juiz da sala.

`submit_draft_action` implementa isso com um parâmetro opcional `p_judge_code`: sem ele, só o `controlled_by` do assento passa; com o `judge_code` correto, qualquer assento passa (é como o juiz age "por" um jogador, ex. numa desconexão). `team`/`seat_index` em cada linha de `draft_actions` já registram por qual assento a ação foi; `actor_player_id` registra quem de fato tocou — podem ser pessoas diferentes quando alguém opera em nome de outro assento.

### Timer

30s por ação. Âncora do passo 0: `rooms.drafting_started_at`. Âncora dos demais: `COALESCE(approved_at, created_at)` da ação anterior não anulada. `timer_pause_offset_seconds` desloca o prazo pra frente a cada pausa/retomada; ao registrar uma ação nova ou anular, ele e `timer_paused_at` voltam a zero — o próximo passo sempre começa com 30s inteiros.

Quem decide se estourou é **sempre** o servidor: `apply_timeout_if_expired(room_id)` reconfere o prazo com o próprio relógio antes de agir. O cliente só chama essa RPC quando o cronômetro cosmético dele (`useCountdown`) cruza zero — qualquer aba conectada pode disparar, e o índice parcial em `draft_actions` protege contra corrida de duas chamadas quase simultâneas (`ON CONFLICT ... DO NOTHING`). Ao estourar, escolhe um personagem disponível aleatório, registra como `auto: true` e já aprovado (não faz sentido o juiz "aprovar" uma escolha ao acaso).

### Modos de condução do Juiz

- **`gates`** (padrão): Juiz aprova só as transições de fase (`lobby→drafting` via `judge_release_draft`, `review→finished` via `judge_homologate`); `drafting→review` é automático assim que o último passo é registrado. Pode anular qualquer ação a qualquer momento via `judge_void_action` (menos depois de homologado — `status = finished` é ponto sem volta, a própria RPC recusa).
- **`strict`**: cada ban/pick fica pendente (`approved_at is null`) até `judge_approve_action`. `submit_draft_action` recusa o próximo passo se o anterior ainda não foi aprovado. Custo: 16 aprovações num 4v4 — deixar isso visível na configuração da sala (já está, na tela do Juiz).

### Regras que só o servidor garante (RPC Postgres)

`submit_draft_action`, `apply_timeout_if_expired`, `judge_void_action`, `judge_approve_action`, `judge_pause_timer`, `judge_resume_timer`, `judge_homologate`. Nunca confiar no cliente para: quem pode agir, disponibilidade do personagem, ordem do `step_index`, aprovação prévia em `strict`, autoria de anulação, transição automática de fase no último passo, se o tempo realmente estourou, se a sala já foi homologada (bloqueia qualquer anulação depois disso).

`draft_step_at(team_size, index)` (SQL) espelha `buildDraftFormat`/`src/lib/draft-format.ts` (TS) — as duas implementações da máquina de ciclos precisam concordar sempre; nenhuma lê a outra, então uma mudança na regra do draft exige editar as duas.

Realtime via `postgres_changes` em `rooms`, `room_players`, `room_seats` e `draft_actions` (todas filtradas por `room_id`/`id`) + Presence. Sem polling — nem pro timer (é client-driven, mas server-verified).

## Rotas

- `/` — início (logo, mapa, atalho pro compêndio, entrar em sala por código)
- `/compendio`, `/personagem/[id]` — Sprint 1
- `/sala/nova` — criação de sala (quem cria já é o Juiz)
- `/sala/[code]` — lobby do jogador/espectador (`status = lobby`) **ou** tela de draft (`status ≠ lobby`) — a mesma rota, `DraftBoard` entra quando a sala já não está mais no lobby. Pede apelido na primeira visita.
- `/juiz/[judgeCode]` — painel do Juiz; o link inteiro é o "código", não deixar vazar. Lobby (montar times, formato) quando `status = lobby`; `JudgeDraftPanel` (sequência completa de passos, timer com pausa, aprovação em modo strict, anulação com motivo, composição final e homologação) quando `status` é `drafting`/`review`/`finished`. Edição de assentos (`SeatCard`, adicionar jogador sem dispositivo) só aparece em `lobby`/`drafting` — depois de `review` a composição já está fechada, editar assento não faz mais sentido.

`src/components/draft/` — `DraftBoard` (tela do jogador: orquestra o passo atual, timer e ações — quando `room.status === "finished"` delega inteiro pro `ResultScreen`, depois de todos os hooks já terem sido chamados incondicionalmente, senão quebra a regra de hooks do React), `DraftCharacterGrid` (16 personagens com estado visual: disponível/banido/escolhido), `DraftInspector` (reaproveita `RadarChart`/`AbilityCard` do compêndio — tocar abre a ficha, confirmar é uma ação separada dentro dela, nunca o mesmo toque), `TeamPanel`, `DraftTimer`, `ResultScreen` (tela de fechamento — herói com o mapa, reaproveitando o motivo visual da tela inicial; roster final por time no mesmo estilo de card do `CharacterCard` do compêndio; banidos; botão "compartilhar resultado" que copia um resumo em texto pro clipboard), `JudgeDraftPanel` (tela do juiz: mesma sequência de passos que o jogador vê, mas com controles de aprovação/anulação/homologação ao lado de cada linha — densidade em vez de simplicidade, como pede a direção visual).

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
- Animações usam a keyframe global `result-rise` (`globals.css`) em vez de reinventar transição por componente; `prefers-reduced-motion` já é respeitado globalmente (regra no topo do arquivo zera duração de qualquer `animation`/`transition`), não precisa tratar de novo em cada lugar que anima.
