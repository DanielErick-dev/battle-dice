# Levantamento de 08/12/2026

Feito sozinho enquanto o Daniel estava fora. Tudo aqui dá para fazer e conferir sem ele (navegador na RTX 3050 dele). Cartas, regras novas, música e modelos novos ficam de fora.

Varredura inicial: `/`, `/jogar`, `/personagens`, `/configuracoes`, partida na terra devastada e uma rota inexistente. Nenhum erro no console; a 404 aparece como deveria.

## Lista

- [x] **Dependências:** *Feito:* next 16.5.1 e os outros dentro da faixa; `npm audit fix` (sem `--force`) levou o `cross-spawn` a 7.1.2 (falha só no Windows, vinha pelo drei, eslint e shadcn): 0 vulnerabilidades. TypeScript 7 e ESLint 10 continuam travados (`typescript-eslint` pede TS < 6.1). O prettier 3.10.2 reformatou um teste.
- [x] **Partida inteira só com bots no navegador:** *Feito:* 4 bots no 2× na ilha, do começo à tela de vitória (Bjorn). Nenhum erro de JavaScript. 22–34 fps durante a partida (com testes rodando ao mesmo tempo na máquina) e 60 na tela final; pior quadro ~100 ms, um de 253 ms perto do fim. Shaders 208 → 223 no meio da partida e depois param. Um 404: `/audio/voices/bjorn/bjorn-untamed.mp3`, a fala do Bjorn ainda não gravada (o código já cai num rugido sintetizado; some quando o áudio entrar).
- [x] **`Html` do drei** *Visto:* só sobraram dois, a etiqueta da casa (só com o mouse em cima, um por vez) e a vida da muralha do Tenzai (só enquanto ela existe). Custo desprezível, ficou como está (item 7 da otimização).
- [x] **Modo festa de ponta a ponta:** *Feito:* TV em `/mesa` e dois celulares (abas 390×844) pelo `BroadcastChannel`: entraram com nome, pegaram cada um seu lugar, a TV começou e os celulares jogaram 6 vezes alternando a vez. Nenhum erro.
- [x] **Sobras de refatoração que pediam teste visual:** agenda da intro do menu (`Presentation`) como lista pura com teste (*feito*: `introSchedule.ts`, 6 testes); `WitchHollow` 355 → 135 (*feito*: `Cauldron.tsx`, `layout.ts`, `glow.ts`); `PlayerToken` (335 linhas). *Conferido na tela:* intros da Têmis (espada cravada e pega de volta), da Alquimista (derrama e fumaça), do Tenzai (sobe para o lótus) e o habitat da Bruxa (caldeirão, fogo, vapor). O `PlayerToken` ficou como está: um laço por quadro com ~25 refs, dividir rende pouco e arrisca a ordem dos passos.
- [x] **Lighthouse** no menu (modo dev, então sem nota de desempenho): acessibilidade 95, boas práticas 100, SEO 100. Única falha: contraste do botão laranja principal (branco sobre `#f54900` dá 3,59:1; a regra pede 4,5:1 nesse tamanho). **Feito (2026-12-09):** botões sólidos laranja com texto branco passaram para `orange-700` (5,2:1); o hover clareia para `orange-600`. Gradientes e fundos translúcidos ficaram como estavam.
