# Arquitetura do Battle Dice

Visão geral de como o jogo é montado hoje (dezembro de 2026). Atualize este arquivo sempre que uma camada mudar.

## Camadas

```
frontend/src/
├── game/                    ← REGRAS DO JOGO (TypeScript puro, sem React, sem Three.js)
│   ├── domain/              ← estado, comandos, eventos, cada mecânica num arquivo
│   └── application/         ← "porta" entre a interface e quem manda no jogo (GameClient)
├── features/                ← APRESENTAÇÃO (React)
│   ├── match/               ← a partida
│   │   ├── model/           ← traduz eventos em animação (playback) e monta a MatchView
│   │   ├── hooks/           ← ligam o store e o áudio ao React (useMatch, useGameAudio, useMatchAudio)
│   │   ├── ui/              ← HUD, cartas, banners, menus de escolha (HTML/CSS)
│   │   │   └── abilities/   ← registro: o que "Usar" faz em cada habilidade que pergunta algo
│   │   ├── scene/           ← mundo 3D (React Three Fiber): tabuleiro, personagens, efeitos
│   │   └── audio/           ← som sintetizado: efeitos, música, ambiente, falas
│   ├── characters/          ← fichas (`sheets/<id>.ts`) e visuais 3D de cada personagem; usado por menu e partida
│   ├── shared/              ← base neutra: `config.ts` (tempos, relógio do turno), `presets/` (tabuleiros e mapas), `audio/` (motor e síntese), `text/` (texto das habilidades), `board/` (geometria do tabuleiro), `three/` (texturas de canvas, `useAge`)
│   ├── menu/                ← seleção de personagem com as intros
│   ├── party/tv/            ← modo festa: a TV (`/mesa`) hospeda a sala e mostra a partida como espectadora
│   ├── party/controller/    ← modo festa: o celular (`/controle`) como controle, sem 3D
│   ├── account/             ← quem está logado neste navegador (convidado, login, cadastro, Organizador)
│   ├── online/              ← salas, partida online, perfil e replay (`/online`, `/sala`, `/perfil`, `/replay`)
│   ├── unlocks/             ← personagens bloqueados pelo nível do Organizador
│   ├── wardrobe/            ← trajes de cada personagem: abrir jogando, escolher, vestir
│   ├── codex/               ← tela Personagens (`/personagens`): estilo, habilidade, cartas e dicas de cada um
│   └── settings/            ← configurações
├── app/                     ← rotas do Next.js (/, /jogar, /partida, /mesa, /controle, /online, /sala, /entrar, /perfil, /replay, /configuracoes, /personagens, /cartas)
├── components/ui/           ← peças visuais genéricas (button) no estilo shadcn/ui
└── lib/                     ← utilitários
```

**Direção das dependências em `features/`:** `menu` e `match` importam `characters`, que importa `shared`. `characters` e `shared` não importam `menu` nem `match`, e `match` não importa `menu`. `menu` e `settings` não importam `match`. `party` importa `match` (reusa o `MatchTable` e o `MatchStore`); ninguém importa `party`. `codex` importa `menu` e `match` (o palco do personagem e as cartas); ninguém importa `codex`. `online` importa `match`, `menu` e `account`; ninguém importa `online`. `account` só importa `lib` e `shared`. `menu` mostra quem está logado (`account/ui/ProfileBadge`). `unlocks` importa `account`, `characters` e `settings`; `menu`, `match`, `online` e `codex` o usam, e o mesmo vale para `wardrobe`. O código da sala fica em `shared/party/`, para o menu e o celular usarem.

O ESLint (`LAYERS`, em `eslint.config.mjs`) recusa imports na direção errada.

**Regra de ouro:** `game/` não importa nada de `features/`. As regras do jogo não sabem que existe 3D, som ou React. O ESLint garante isso: em `src/game/**` só valem imports relativos (e `vitest` nos testes); qualquer pacote, alias `@/` ou camada de apresentação dá erro, e `game/domain/` também não pode importar `game/application/`. Isso permite:

- testar todas as regras com vitest, sem navegador;
- rodar o mesmo código no servidor: o `engine/` (Node) empacota essas regras e o FastAPI o consulta a cada jogada;
- trocar a interface inteira sem tocar nas regras.

## O fluxo de uma jogada

```mermaid
flowchart LR
  A[Jogador clica<br/>'Rolar dado'] --> B[GameCommand<br/>rollDice]
  B --> C[GameClient.send]
  C --> D[engine.applyCommand<br/>estado + comando]
  D --> E[novo GameState<br/>+ lista de GameEvent]
  E --> F[playback/eventToSteps<br/>evento → passos animados]
  F --> G[MatchView<br/>o que está na tela agora]
  G --> H[scene/ 3D<br/>ui/ HUD<br/>audio/]
```

1. **Comando** (`domain/core/commands.ts`): a intenção do jogador, como `rollDice`, `playCard`, `activateAbility` ou `discardCard`.
2. **Engine** (`domain/core/engine.ts` → `applyCommand`): função pura. Recebe o estado atual e o comando e devolve o **novo estado** mais os **eventos** do que aconteceu (`diceRolled`, `playerMoved`, `abilityBlocked`…). Nada é alterado no lugar; cada jogada gera um estado novo.
3. **GameClient** (`application/gameClient.ts`): a interface entre a tela e o "dono" do jogo. Hoje é o `LocalGameClient`, que roda a engine no navegador e grava os comandos aceitos (o `ReplayGameClient` refaz a partida a partir dessa gravação). No online é o `RemoteGameClient`, falando por WebSocket com a sala no FastAPI, **com o mesmo contrato**. A tela não vai perceber a diferença.
4. **Playback** (`features/match/model/playback/`): o estado novo chega de uma vez, mas a tela precisa _contar a história_ em ordem: o dado gira, o boneco anda casa por casa, a armadilha dispara. Cada evento vira uma lista de `PlaybackStep { apply, durationMs }`, executados em fila pelo `matchStore`. Os handlers ficam um arquivo por tema (`turn.ts`, `cards.ts`, `fairy.ts`, `seraph.ts`…), e o `index.ts` junta tudo num mapa `evento → handler`.
5. **MatchView** (`model/matchView/`): o "estado da tela", ou seja, a posição mostrada de cada boneco, qual efeito está tocando e qual banner aparece. É ela que a cena 3D e o HUD leem. Fica atrás do `GameState` até o playback alcançá-lo.

### Por que separar GameState de MatchView?

O `GameState` diz **a verdade** (o jogador está na casa 42). A `MatchView` diz **o que o público vê agora** (o boneco ainda está andando, na casa 39). Sem essa separação, os bonecos se teletransportariam.

## Domínio: uma pasta por tema

| Pasta                | O que tem                                                                                                                                                                                                                                              |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `core/`              | `state.ts` (`GameState`, `Player`), `engine.ts` (`createGame`, `applyCommand`: o roteador), `commands.ts`, `events.ts`, `draft.ts`, `turn.ts` (fim de turno, rodadas), `energy.ts`, `playerStatus.ts` (proteções, `aimWard`), `random.ts`, `dice.ts`   |
| `handlers/`          | um handler por comando                                                                                                                                                                                                                                 |
| `board/`             | tabuleiro e presets (`board.ts`, `generator.ts`), andar e alcance (`paths.ts`, `reach.ts`), o que barra quem anda (`barriers.ts`), parar numa casa (`landing.ts`), o que cobre uma casa (`cover.ts`), armadilhas, céu e inferno (`realms.ts`), bênçãos |
| `cards/`             | catálogo, jogar (`play.ts`), bloqueios, escolhas, efeitos (`effects.ts`), cartas exclusivas, mão, baralho, fusão                                                                                                                                       |
| `abilities/`         | ids, carga e alvo das habilidades; as habilidades simples                                                                                                                                                                                              |
| `characters/<nome>/` | a mecânica própria de cada personagem, com seus números e tipos (`zarek/void.ts`, `fairy/winter.ts`, `kage/flames.ts`…), um arquivo por mecânica                                                                                                       |
| `bots/`              | `simpleBot.ts`: o jogador do computador (escolhe lances legais testando nas regras) e a simulação de balanceamento (`npm run balance`)                                                                                                                 |
| `stats/`             | `matchStats.ts`: as estatísticas e os prêmios do fim de partida, somados a partir dos eventos; `standings.ts`: a classificação final                                                                                                                   |
| `types.ts`           | vitrine: reexporta os tipos para `features/`                                                                                                                                                                                                           |

Detalhes no README de `frontend/src/game/domain/`.

O sorteio (dado e embaralhamento) mora no próprio estado (`state.rng = { seed, counter }`): `createGame` exige a semente e `applyCommand(estado, comando)` não guarda nada, então a partida se refaz pelo log de comandos. Os testes usam um dado "viciado" pelos helpers de `testing/`.

## Assets 3D

Padrão de nomes, pastas e como gerar os GLBs: [assets.md](assets.md).

## Testes e verificações

Rodar dentro de `frontend/` a cada mudança:

```bash
npm run typecheck && npm run lint && npm test && npm run build
```

O `tsconfig.json` liga `noUncheckedIndexedAccess` no frontend todo, testes incluídos: ler uma lista por índice pode dar `undefined`. Em `game/` o código usa `at` (`core/invariant.ts`) ou `randomItem` (`core/random.ts`), que falham na hora se a regra garantida não valer; em `features/` vale o mesmo com `itemAt`, `cycle` e `pick` (`features/shared/collections/items.ts`) e, para uniforms de shader, `uniform` (`features/shared/three/uniform.ts`). Fora isso, prefira tratar a falta de verdade (`?.`, `??`, retorno antecipado, iterar a própria lista) a usar `!`. O `tsconfig.game.json` só serve ao gerador do schema.

Os testes vivem ao lado do código (`*.test.ts` e `*.test.tsx`). O grosso deles cobre `game/domain/`; `playback.test.ts` e `matchStore.test.ts` cobrem a camada de animação.

As telas de conta, online e menu são testadas num navegador simulado (jsdom + Testing Library): o arquivo começa com `// @vitest-environment jsdom` e usa `src/testing/screen.tsx`, que traz um servidor de mentira (`server`), o login (`logIn`) e o `show`. O palco 3D e a mesa entram como dublês: o visual continua sendo conferido na tela. `npm run test:coverage` mostra o que falta cobrir.
