# Decisões

## Sprint 0

## Local do projeto
Criado em `D:\SISTEMA BLUFOX\8-reinos`, como projeto irmão do `fox-portal` — não tem nenhuma relação com o sistema de portal de clientes. Confirmado com o usuário antes de escaffoldar.

## `characters.json` estava com mojibake (UTF-8 lido como Latin-1)
O arquivo veio com toda acentuação corrompida (`Ã©` no lugar de `é`, etc). A correção foi automática (round-trip `latin-1`→`utf-8`), **exceto** por 16 ocorrências onde o segundo byte da sequência mojibake tinha sido perdido em algum ponto anterior da transcrição (provavelmente uma limpeza de "pontuação tipográfica" que removeu aspas curvas, travessões e símbolos como ‡/Š/‚, que é justamente onde caem os segundos bytes de Á/Í/Ô/Ç/Â/Ê maiúsculos). Essas 16 foram corrigidas manualmente por conhecimento de português, comparando contra o contexto:

`PRISÃO`, `IRMÃO` (já estavam corretas), `DOMÍNIO`, `BÊNÇÃO`, `PROTEÇÃO`, `LÂMINAS`, `MOVEDIÇA`, `MÁGICA`, `VAMPÍRICO`, `DRACÔNICA`, `ESFUMAÇAR`, `LANÇA`, `SILÊNCIO`, `ÁGUA`, `RELÂMPAGO`.

Uma ficou **sem confiança total**: a habilidade de Zubaru **"LUNÂMINAS"** — a reconstrução do caractere perdido (Â) é a mais plausível pelo padrão de bytes, mas não achei uma palavra-dicionário que bata; pode ser um nome cunhado para o jogo. **Pedir para o Daniel conferir contra a ficha física.**

Duas inconsistências que **não foram corrigidas** (preservadas literalmente, por serem prováveis erros de digitação já presentes na ficha original, e o texto de habilidade não deve ser reescrito):
- Torek → PORTAL ESPELHADO usa "á sua escolha" (agudo) duas vezes, onde o padrão em todo o resto do documento é "à sua escolha" (crase). 
- Dreikus → TORNADO SANGRENTO: "todos adversário próximos" (concordância estranha) — mantido literal.

## Caixa de recorte do retrato
Testada visualmente contra 6 fichas de reinos diferentes antes de fixar: `x: 34%–69%`, `y: 10.5%–92%` da ficha original (3240×1920). Isola a arte central evitando o placar de habilidades (esquerda), o medidor de XP (direita) e a barra de status (rodapé). Definida em `scripts/process-assets.mjs`, não em cada componente — se precisar ajustar, é o único lugar.

## Logo: chroma-key em vez de caixa branca
A logo "PRETO" não é preta — é o glifo azul "8 REINOS" sobre fundo preto **sólido e uniforme**, sem canal alpha. Em vez da caixa branca sugerida no briefing como solução padrão, apliquei chroma-key por limiar de luminância (`scripts/process-assets.mjs`) e gerei `public/logo-8-reinos.png` com transparência real — testado compositando sobre um fundo vermelho escuro, sem halo visível. Resultado: a logo se encaixa direto em qualquer fundo escuro da interface, sem precisar de container próprio.

## Paleta por reino — 2 de 8 com leitura incerta
Tentei extrair a cor de cada reino a partir da própria arte das fichas (ícone do reino + cor dominante do plano de fundo + borda da placa de nome), comparando os dois personagens de cada reino entre si. Seis ficaram consistentes e eu confio neles: Fogo (laranja), Gelo (azul-gelo), Luz (dourado), Natureza (verde), Rocha (âmbar/terracota), Raio (azul elétrico — relâmpagos brancos/azuis nas duas cartas, não amarelo apesar do ícone).

Duas ficaram **inconsistentes entre as tentativas de leitura** — confirmadas com o usuário depois de mostrar o plano de design:
- **Sombra** (Corvus/Dreikus): a arte de fundo das duas cartas é verde-floresta/preto, não roxo — mas o ícone é uma lua crescente. **Confirmado: violeta profundo** (`#6b4fa0`), pela lua crescente e pela linguagem visual usual de "sombra", mesmo não sendo a cor dominante do fundo pintado.
- **Vento** (Mestre Lo/Virus): a borda da placa de nome nas duas cartas leu como roxo/magenta, contraintuitivo pro tema "vento". **Confirmado: lavanda clara** (`#9c8fe0`) — mantém a família roxa lida na borda, mas mais clara/arejada que Sombra pra diferenciar os dois reinos.

## Otimização de imagem
Fichas originais (~3.5–4.3 MB cada, 3240×1920) foram redimensionadas para 1800px de largura (`full/`, ainda dá zoom) e os retratos para 900px (`portrait/`). Mapa (11811×7876 original) foi para 2400px — usado uma única vez na tela inicial, não precisa de mais que isso. Total de assets: ~9 MB para as 16 fichas + retratos + logo + mapa, ante os ~87 MB originais.

## Em aberto (não decidido — precisa do Daniel)
- `[PREENCHER]` do prompt original: o Daniel joga quando arbitra? Se sim, juiz precisa poder ocupar assento (autoridade sobre o próprio pick vira confiança de mesa, não regra de software). Se não, mantenho juiz e assento mutuamente exclusivos — mais simples e mais defensável. **Assumindo mutuamente exclusivos até resposta**, por ser a opção mais simples e reversível. (Confirmado pelo usuário como "não importa agora, seguir" — mantido como estava, revisitar se o Daniel quiser jogar algum dia.)

## Sprint 2

## Supabase local em vez de projeto hospedado
O usuário optou por rodar Supabase local via Docker (`supabase start`) em vez de criar um projeto hospedado agora. Todo o schema vive em `supabase/migrations/`, versionado e reproduzível — quando for pra produção, é só `supabase link` + `supabase db push` contra o projeto real, sem reescrever nada.

## Toda escrita passa por RPC `SECURITY DEFINER`, nunca INSERT/UPDATE direto
`rooms`, `room_players`, `room_seats` têm RLS com policy de **select apenas**. Isso já bloqueia escrita direta de `anon`/`authenticated` nas tabelas (RLS sem policy pra um comando = comando negado), então as funções RPC (que rodam como dono, contornando RLS) são o único caminho de escrita — arquitetura deliberada, não acidente de permissão.

## `judge_code` isolado numa tabela própria, sem policy de select nenhuma
`room_judge_secrets(room_id, judge_code)` não tem policy de SELECT pra `anon`/`authenticated` — nem grant de tabela. Isso resolve um problema que apareceria se `judge_code` fosse coluna de `rooms`: pra Realtime funcionar em `rooms` (status mudando de `lobby`→`drafting`, etc.) a tabela precisa ser publicamente selecionável, o que vazaria o segredo do juiz pra qualquer jogador rodando `select * from rooms`. Toda validação de juiz passa por `assert_judge(room_id, judge_code)`, chamada dentro de cada RPC `judge_*`.

## Duas pegadinhas do Supabase que custaram tempo de debug
1. **RLS não é suficiente sozinha** — o PostgREST também exige `GRANT SELECT` de tabela pro role, mesmo com a policy em vigor. Sem isso, erro `42501` "permission denied", com uma dica de hint apontando exatamente o grant faltando. (`0005_grants.sql`)
2. **Realtime não escuta nada até a tabela entrar na publication `supabase_realtime`.** Isso não dá erro nenhum — os RPCs escrevem normalmente, só que a UI simplesmente nunca recebe o evento. Descoberto testando o lobby ponta a ponta: o juiz via "1 pessoa na sala" pra sempre, mesmo com jogadores entrando e ocupando assento (confirmado direto no banco). (`0006_realtime.sql`)

## Bug real: `useSyncExternalStore` com `getSnapshot` não memoizado trava o app
A identidade do jogador (`localStorage`) precisa ser lida de um jeito seguro pra hidratação (servidor não tem `localStorage`). A primeira tentativa usou `useSyncExternalStore` com `getSnapshot: () => JSON.parse(localStorage.getItem(...))` — cada chamada cria um objeto novo, então o React acha que o valor mudou a cada render e entra em loop infinito ("Maximum update depth exceeded" / "getSnapshot should be cached"). Corrigido com um cache em `getLocalIdentitySnapshot` que só reanalisa o JSON quando a string bruta muda. Vale como lembrete pra qualquer uso futuro de `useSyncExternalStore` no projeto.

## Jogador recém-entrado via refetch explícito, não só Realtime
Depois de `join_room_by_code`, o próprio cliente que acabou de entrar podia ver a si mesmo como "espectador" por um instante — a tela renderiza antes do Realtime ecoar de volta a própria escrita. Corrigido chamando um refetch direto de `room_players` assim que a identidade local é confirmada, em vez de esperar o Realtime (que ainda cuida de refletir as ações dos outros).

## Sprint 3

## `timer_pause_offset` como inteiro de segundos, não `interval` do Postgres
Comecei a migration usando uma coluna `interval` pra acumular tempo pausado. Antes de rodar contra o banco, troquei pra `int` (segundos) — `interval` serializa como string num formato que varia (`"00:00:12"`, `"1 day 00:05:00"`, etc.) e não valeria a pena escrever/manter um parser em TypeScript só por causa disso. `extract(epoch from ...)::int` faz a conversão do lado do Postgres, na hora de acumular.

## Bug de design real: anular um passo do meio sem cascata quebra a contagem de "passo atual"
A primeira versão de `judge_void_action` só marcava `voided_at` no `step_index` pedido. Testando via RPC direto (criei uma sala, avancei 4 passos, anulei o passo 2 no meio): `current_step_index` (calculado como `count(draft_actions não anuladas)`) ficou em 3, mas o `step_index` 3 já existia e não era mais o "próximo" — a máquina de estados ficou inconsistente. Corrigido fazendo `judge_void_action` anular o passo alvo **e tudo que veio depois** dele na mesma chamada. Isso também é a leitura correta da frase do briefing "o jogo continua dali": o que foi escolhido depois de uma etapa errada foi escolhido com base numa informação que não vale mais.

Encontrado e corrigido **antes** de qualquer UI de anulação existir — só testando a RPC isoladamente via curl. Vale como lembrete: testar a máquina de estados no isolamento antes de construir a tela em cima dela pagou o investimento aqui.

## `submit_draft_action` aceita `judge_code` opcional em vez de o Juiz precisar de outro caminho
A regra única de autorização ("controlled_by do assento, ou o Juiz") virou um parâmetro `p_judge_code default null` na mesma função — sem ele, só quem controla o assento passa; com o código certo, qualquer assento passa. Cheguei a considerar aceitar só `room_players.id` do Juiz (já público, visível pra qualquer um na sala via `room_players`), mas isso permitiria qualquer jogador se passar pelo Juiz só citando o `id` dele — por isso a validação sempre passa pelo `judge_code` (segredo real), nunca pelo `judge_player_id` sozinho.

## Timeout: qualquer cliente conectado dispara, o servidor sempre reconfere
Não tem cron nem processo de servidor rodando entre requisições no Supabase local/Vercel. Em vez disso, cada aba que está olhando o draft roda seu próprio cronômetro cosmético (`useCountdown`) e, quando ele cruza zero, chama `apply_timeout_if_expired(room_id)` — a função reconfere o prazo com `now()` do próprio Postgres antes de fazer qualquer coisa, então não importa se o relógio do navegador de alguém está errado ou se duas abas chamam quase ao mesmo tempo (o índice parcial cobre a corrida). Testado forçando `drafting_started_at` pro passado direto no banco: a chamada retornou `false` antes do prazo e `true`, com a ação automática certa (`auto: true`, personagem aleatório disponível, já aprovada), depois de forçar o prazo pra trás.

## Confirmado ao vivo: o "nudge" client-side realmente propaga em cascata
Durante o teste manual do timer, dois passos estouraram em sequência sem eu chamar a RPC manualmente pra o segundo — o próprio navegador da aba de teste, ao carregar e calcular que o prazo do passo seguinte também já tinha passado (por causa do tempo real gasto testando), disparou o segundo timeout sozinho. Confirma que o mecanismo "qualquer aba nudga, o servidor decide" funciona em cadeia sem coordenação nenhuma entre clientes.

## Sprint 4

## Uma tela do juiz para drafting/review/finished, não três
Cheguei a considerar um componente `JudgeDraftPanel` (acompanhamento denso durante o draft) separado de um `JudgeReviewPanel` (composição final + homologação). Juntei os dois num só: a sequência de passos com anulação é útil nas três fases (inclusive depois do draft completo, antes de homologar — o juiz pode anular um pick errado na revisão e o `judge_void_action` já reabre `status = drafting` sozinho), e a composição final por time só faz sentido mostrar a partir de `review`. Manter num componente só evitou duplicar a tabela de passos e deixou a transição review→drafting (por anulação) visualmente contínua — a mesma tela só troca o que exibe em cima, não recarrega outra coisa.

## `judge_homologate`: único RPC que faltava do Sprint 3 pro Sprint 4
Todo o resto da autoridade do juiz (anular com motivo, aprovar em modo strict, pausar/retomar) já existia desde o Sprint 3 — só a transição `review → finished` não tinha função própria (ficou marcada como pendência no CLAUDE.md). Ponto sem volta: depois de `finished`, `judge_void_action` recusa (checagem que já existia, só nunca tinha sido exercida por não haver como chegar em `finished`). Testado via RPC direto: homologar, depois tentar anular — RPC recusa com a mensagem certa.

## Anular em cascata, testado via UI de verdade
O void em cascata (decisão do Sprint 3) só tinha sido testado via curl. Testei agora clicando "anular" na tela do juiz num passo do meio de um draft em andamento: o passo alvo e tudo depois dele sumiram da sequência ativa, o motivo do cascata apareceu automaticamente nos passos arrastados junto ("desfeito junto com o passo N"), e o passo atual voltou pro índice certo — sem eu precisar recarregar a página (Realtime propaga a mudança em `draft_actions`, só com alguns segundos de atraso local que não é bug, é a latência normal do Supabase local).

## Painel de edição de assentos escondido depois de `review`
`judge_reassign_seat` continua funcionando no banco em qualquer status (a RPC nunca teve essa checagem), mas escondi o card de assentos editáveis da UI quando `status` é `review` ou `finished` — reatribuir "quem controla o quê" depois que o draft já acabou não tem efeito nenhum sobre o resultado, só polui a tela densa que o juiz mais precisa nesse momento (conferir a composição final). Fica disponível de novo automaticamente se uma anulação durante a revisão reabrir o draft.

## Sprint 5

## `ResultScreen` fecha o mesmo arco visual que a tela inicial abriu
Pedido explícito do usuário nesse sprint: caprichar no design da experiência final, não só função. Em vez de inventar um visual novo pra tela de resultado, reaproveitei dois motivos que já existiam no produto — o herói com o mapa + vinheta radial da tela inicial (mesmo `mapa-8-reinos.jpg`, mesma técnica de gradiente) pro cabeçalho, e o cartão de personagem do compêndio (portrait 4:5 + véu na cor do reino + nome em Cinzel) pro roster final, só acrescentando o nome de quem jogou. Terminar a sessão com o mesmo objeto visual que abriu ela é a decisão de design em si — não é economia de esforço, é fazer a jornada parecer uma coisa só.

## Botão "compartilhar resultado" — utilidade real, não enfeite
O grupo joga em mesa física; o resultado do draft normalmente ia parar num print de tela ou reescrito à mão num chat. O botão monta um resumo em texto simples (times, quem escolheu o quê, banidos) e copia pro clipboard via `navigator.clipboard.writeText` — sem popup, sem outro serviço. Falha em silêncio se o clipboard não estiver disponível (contexto não seguro, por exemplo): não é crítico o bastante pra merecer um estado de erro dedicado, e o texto já está montado na tela pra copiar manualmente se precisar.

## Hooks do React não podem ser condicionais — `DraftBoard` quase quebrou essa regra
Primeira tentativa: `if (room.status === "finished") return <ResultScreen ... />` logo no topo de `DraftBoard`, antes de `useCountdown`/`useEffect`/`useState`. ESLint (`react-hooks/rules-of-hooks`) pegou na hora: quando `finished` é `true`, os hooks depois do `return` simplesmente não rodam nesse render, e React perde a contagem de hooks entre renders. Corrigido movendo a checagem pro fim da função, depois de todo hook já ter sido chamado incondicionalmente — o desvio pro `ResultScreen` vira só a última linha antes do JSX normal, não mais um corte no meio da função.

## 404 e estados vazios: a maior parte já existia
Boa parte do que o Sprint 5 pedia (sala não encontrada, link de juiz inválido, compêndio sem resultado pro filtro, erro de criação de sala) já tinha sido implementado nos sprints anteriores por hábito, não por checklist. Faltava só um `not-found.tsx` com a cara do produto (o Next usa um 404 genérico sem ele) — adicionado.

## Deploy: repositório e Supabase hospedado ligados; Vercel ficou pro usuário terminar
`gh` CLI não estava instalado e nem `supabase login`/`vercel login`/o MCP do Vercel funcionam disparados por mim — todos exigem um fluxo de navegador que precisa de TTY real, que minha ferramenta de shell não tem (não é falta de instalação, as próprias CLIs recusam o modo automático fora de terminal interativo). O usuário rodou os logins no terminal dele; depois disso `npx supabase ...` e `git push` (via Git Credential Manager do Windows) funcionaram normalmente através de mim, porque o token/credencial fica salvo na configuração global do usuário, não precisa de TTY de novo.

Repositório criado manualmente pelo usuário em `github.com/vinibonito13/8-reinos` (sem `gh` CLI, só `git remote add` + `git push`). Projeto Supabase hospedado (`czzymhayfbegqmrcadcc`) já existia da tentativa de login anterior — linkado e com as 8 migrations aplicadas via `supabase db push`, sem precisar de senha de banco (o link usa o token da CLI). `SUPABASE_SERVICE_ROLE_KEY` do `.env.example` nunca foi usada em lugar nenhum do código — confirmado por busca antes de decidir não configurá-la em produção, é uma credencial a menos pra gerenciar.

O Vercel MCP continuou "não conectado" mesmo depois do usuário rodar `/mcp` — não investiguei mais fundo (não é um problema do código do projeto), e o caminho mais confiável que sobrou é o próprio dashboard do Vercel (importar o repo do GitHub, colar as duas variáveis públicas, deploy) — zero fricção de autenticação porque não depende de CLI nem de MCP.
