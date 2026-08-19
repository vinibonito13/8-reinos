# Decisões — Sprint 0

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
- `[PREENCHER]` do prompt original: o Daniel joga quando arbitra? Se sim, juiz precisa poder ocupar assento (autoridade sobre o próprio pick vira confiança de mesa, não regra de software). Se não, mantenho juiz e assento mutuamente exclusivos — mais simples e mais defensável. **Assumindo mutuamente exclusivos até resposta**, por ser a opção mais simples e reversível.
