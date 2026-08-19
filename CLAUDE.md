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
- **Juiz** — não ocupa assento, não escolhe personagem para si (salvo decisão em `[PREENCHER]` no prompt original — ainda em aberto). Monta times, adiciona jogador sem dispositivo, age em nome de qualquer assento, anula qualquer ação, libera transições de fase. Entra por um código separado (`judge_code`), nunca pelo código de sala dos jogadores.
- **Espectador** — entra pelo código, vê, não age.

## Modelo de dados (Supabase/Postgres)

```
characters        — seed a partir de characters.json. Somente leitura.
rooms              — code (6 chars, sem O/0/I/1), judge_code, status, format (jsonb), judge_mode, judge_player_id
room_players       — nickname, role (player|judge|spectator), has_device, last_seen_at
room_seats         — (room_id, team, seat_index) PK; occupant_player_id; controlled_by_player_id
draft_actions      — step_index, action, team, seat_index, character_id, actor_player_id, on_behalf_of_seat,
                     created_at, approved_at, voided_at, voided_by_player_id, void_reason
                     UNIQUE (room_id, step_index)   WHERE voided_at IS NULL
                     UNIQUE (room_id, character_id) WHERE voided_at IS NULL
```

Três invariantes que não devem ser quebrados:

1. **`occupant` ≠ `controlled_by`.** O dono do assento (quem "é" aquele personagem) pode ser diferente de quem toca na tela. Resolve jogador sem celular sem precisar de exceção na regra de autorização.
2. **Ações nunca são deletadas, só anuladas** (`voided_at`). Histórico completo é auditável.
3. **Índices únicos são parciais** (`WHERE voided_at IS NULL`). Sem isso, uma correção do juiz quebra o banco ao tentar reusar `step_index` ou `character_id`.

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

## Direção visual

Ver `DECISIONS.md` para status de aprovação e paleta por reino (2 reinos com leitura de cor incerta, marcados para confirmação do Daniel).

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
