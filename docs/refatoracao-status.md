# Status da refatoração por pasta

Mapa de quais pastas já foram remodeladas, organizadas e revisadas, e quais ainda não.
A ideia é refatorar aos poucos, uma pasta por vez, sempre com os testes verdes e sem mudar nada no visual.
O histórico detalhado de cada etapa (o porquê das decisões) fica em [plano-refatoracao.md](plano-refatoracao.md).

**Legenda:**
- ✅ organizada: revisada, estrutura boa, só manter o padrão.
- 🟡 parcial: parte já foi feita, falta o que está anotado.
- 🔄 em andamento: alguém (pessoa ou agente) está mexendo agora.
- ⬜ não revisada: nunca passou por refatoração.

Linhas = código da própria pasta (sem subpastas e sem testes), contadas em 29/10/2026 (as linhas revisadas em 01/11 contam as subpastas).

## `frontend/src/game/` (regras, TypeScript puro)

| Pasta | Status | Linhas | Feito | Falta |
|---|---|---|---|---|
| `game/domain/` | ✅ | 5316 | Testes por tema (etapa 7). `engine.ts` virou roteador (etapa 6). Agrupada por tema em 01/11: `core/`, `board/`, `cards/`, `abilities/` e `characters/<nome>/` (mecânica, números de balanceamento e tipos de cada personagem). `types.ts` virou só a vitrine de tipos para `features/`. Em 07/11: código morto removido, um só `ABILITY_EFFECTS` exaustivo (`abilities/effects.ts`), sem ciclos em runtime, tipos importados do módulo de origem, fronteira no ESLint e `noUncheckedIndexedAccess` via `tsconfig.game.json`. Em 11/11 os três maiores arquivos foram divididos por mecânica: `cards/play.ts` 360 → `play`, `blocker`, `choice`, `effects`; `zarek/void.ts` 336 → `void`, `ground`, `place`, `seize`, `rifts`, `feed`; `fairy/winter.ts` 269 → `bloom`, `winter`, `snow`. | |
| `game/domain/handlers/` | ✅ | 501 | Mapa tipado por comando, registro `ABILITY_EFFECTS` (etapa 6). | |
| `game/domain/testing/` | ✅ | 154 | Helpers de teste compartilhados (etapa 7). | |
| `game/application/` | ✅ | 45 | `GameClient` e `LocalGameClient`, com README. | |

## `frontend/src/features/match/` (a partida)

| Pasta | Status | Linhas | Feito | Falta |
|---|---|---|---|---|
| `match/` (raiz) | ✅ | | Fichas e `config.ts` saíram daqui (07/11). `boards.ts` e `maps.ts` foram para `shared/presets/` (07/11). `diceFaces.ts` revisado em 07/12: só o comentário encurtado. | |
| `match/model/` | ✅ | 1178 | `view.fx` separado do estado de jogo (etapa 3). `matchView/` dividida por tema (07/11). | |
| `match/model/playback/` | ✅ | 1720 | Um arquivo por tema, mapa tipado de eventos (etapa 1). | |
| `match/audio/` | ✅ | 991 | Tem README. Revisada em 07/11: nada a mudar. | |
| `match/hooks/` | ✅ | 149 | Revisada em 07/12: `useMatch`, `useGameAudio` e `useMatchAudio` sem bug nem código morto; nada a mudar. | |
| `match/ui/` | ✅ | 1130 | `MatchScreen` sem lógica de habilidade (etapa 2). Hooks e painéis em `screen/`, texto do log em `battleLog/` (07/11). | |
| `match/ui/abilities/` | ✅ | 433 | Registro `ABILITY_FLOWS` (etapa 2). | |
| `match/ui/cards/` | ✅ | 2257 | Arte desenhada em `art/`, com snapshot (07/11). Cartas com imagem em `CARD_IMAGES` voltam para a arte desenhada se a imagem falhar (11/11). Revisada em 07/12: contas da mão em `handRules.ts`, com teste (`missingPick`, `needsChoiceToPlay`, `canSacrificeEnergy`, `handOverlap`, `corruptedSlots`, que saiu do `CorruptedCard`, e `togglePick`, que era repetido nos três seletores); botões de sacrificar e fundir em `HandOffers.tsx` (`CardHand` 271 → 236); `cardBlockReason` ganhou teste; comentários de várias linhas encurtados. | O `PhoneHand` do modo festa repete a ordem das escolhas de `missingPick` e o `togglePick` (pasta de outro agente, não mexida). |
| `match/ui/hud/` | ✅ | 2006 | Texto do banner em `effectCopy/`, com snapshot (07/11). Revisada em 07/12: etiquetas de estado do `PlayersPanel` viraram a lista pura `playerBadges.ts`, com teste (`PlayersPanel` 288 → 154); contas de rodadas do Apagão e da Inversão em `spellRounds.ts`, e o `PlayersPanel` deixou de repetir a conta da Inversão; `cn` sem efeito removido de `CorruptedTray` e `SunkenKingdom`; comentários de várias linhas encurtados. | Bug corrigido em 07/12: no `DicePanel`, com Olho do Oráculo e bônus, multiplicador ou metade, o dado apagado era escolhido pelo total já modificado (os dois apagavam ou nenhum); agora apaga todos menos o maior (`keptDie.ts`, com teste). |
| `match/scene/` (raiz) | ✅ | | Raiz separada em `board/`, `camera/`, `token/` e `vfx/` (07/11). Efeitos fora do `PlayerToken`/`BoardScene` (etapa 4). `PlayerToken` 571 → 243 linhas: movimento e pose viraram funções puras e testadas em `token/` (29/10). `BoardScene` 379 → 252 (07/11): luzes em `SceneLights`, contas do tabuleiro em `board/boardState.ts`, câmera em `camera/cameraCues.ts`, etiquetas em `token/tokenCues.ts`. Exports sem uso removidos (11/11, fora `environment/` e `realm/`). Em 06/12 `BoardScene` 384 → 233: casas em `board/BoardTiles.tsx`, figuras em `token/PlayerTokens.tsx`, efeitos em `effects/EffectLayer.tsx`. | `PlayerToken` voltou a 335 linhas (um laço por quadro com ~25 refs): dividir só com teste visual. |
| `match/scene/board/` | ✅ | | Casas em `board/tile/` (07/11): `TileMesh` 447 → 193, com `theme/`, `face/` e `ornaments/` (um enfeite por arquivo). Em 07/12 `DiceThrow` 242 → 169: quiques, faces, força do impacto e sumiço em `diceMotion.ts`, testado; comentário do `TileLinks` no lugar certo. | |
| `match/scene/camera/` | ✅ | 550 | `CameraRig` 383 → 267 (07/11): ajustes em `rigTuning.ts`, tomadas em `shots.ts`, tipos em `types.ts`. O laço de quadro ficou inteiro no componente. | |
| `match/scene/token/` | ✅ | 538 | Criada em 29/10: `motion.ts` (caminho e segmentos) e `pose.ts` (qual clipe toca), com 41 testes. Em 07/11 `pose.ts` 376 → 212: tipos em `poseModel.ts`, tempos em `poseTimings.ts`, `sequenceStep` em `clipSequence.ts`. | `stepPose` ainda tem ~160 linhas (a ordem dos atos importa, não foi mexida). |
| `match/scene/effects/` | ✅ | 801 | Registro de efeitos por lugar (etapa 4). | |
| `features/characters/` (ex-`match/scene/character/`) | ✅ | | Fichas em `sheets/` e pasta movida para fora da partida (etapa 5, 07/11). `clipPlayback.ts` testado (29/10). Separada em 01/11: `core/` (modelo, ossos, props, mão), `accessories/` (asas, coroa, cadeira), `shared/` (texturas, hash, brilho) e uma pasta por personagem; contas puras com teste (`frostSlamLayout`, `limbBolts`, `levitation`, `verdictTimeline`). Tem README. | `ScribeIntro`, `SealScroll` e `TidalWave` ainda com ~340 linhas. |
| `match/scene/environment/` | ✅ | 2558 | Mapas escurecidos e sem figurantes (29/10, só visual). Ilha em `island/` (07/11): `Island.tsx` 403 → 56. Revisada em 11/11: uma pasta por mapa (`island/`, `dungeon/`, `wasteland/`) mais `sky/`, `ocean/` e `shared/`; `settlements.ts` 312 → 181 (catálogo em `townPieces.ts`), shaders do céu e do oceano em arquivos próprios, estradas pintadas por mapa. Contas repetidas nos três planos (esconder casas, distância à trilha, sorteio com peso, limites) num só `shared/trailPlan.ts`, com teste; `roadRibbon.ts` testado. `useKitPiece` e entradas de catálogo sem uso apagadas. Planos conferidos byte a byte antes e depois. Tem README. Em 06/12: mapas de chão da ilha em `island/groundMaps.ts` (`Island.tsx` 278 → 224), `island/presence.ts` (global) virou `AmongTreesContext` em `shared/detail.ts`, peças de kit com todas as partes (`bakedParts`). | |
| `match/scene/realm/` | ✅ | 1291 | `RealmTrackView` 330 → 180 (07/11). Revisada em 11/11: `CorridorWalls` 254 → 25 (`corridor/`: uma parede por realm, pilar, rachadura e `layout.ts`), `RealmParticles` 252 → 43 (`particles/`), `RealmGate` 204 → 106 (`gate/`, os dois portais numa tabela), mistura de reinos em `mix/` (`stepRealmMix` puro). Um só `UV_VERTEX` em `glsl.ts`. Contas puras com teste: `arrival`, `corridor/layout`, `particles/layout`, `gate/timeline`, `realmMix`. Tem README. | |
| `match/scene/atmosphere/` | ✅ | | Criada em 11–12/2026: céu, nuvens, névoa, poças e exposição como efeitos de pós (`AtmosphereEffect`, `GradeEffect`, `ExposureEffect`); `focusReach` testado. Ruído GLSL de `shared/three/glslNoise.ts` (06/12). | |
| `match/scene/environment/world/` | ✅ | | Relógio do mundo (dia, noite, chuva) e paleta, ambos testados (`clock`, `palette`). | |
| `match/scene/vfx/` | ✅ | 58 | `FrostAura` 409 → 190 em `frostAura/` (07/11): shader, números e cristais, materiais e textura da estrela separados. Revisada em 07/12: sem listas, closures e `setValues({ opacity })` novos a cada quadro (`EnergyAura`, `FrostAura`, `ImpactBurst`, `TrapSmash`, `RunDust`); `approach`/`approachLinear` e `parkMiller` dos helpers comuns no lugar de cópias; `leafFlight` em arquivo próprio com teste; `RunDust` não gera mais matriz com NaN/infinito para folhas e nuvens que ainda não nasceram (invisíveis antes e depois); a viga do Arcane Blast calcula a posição uma vez só; comentários de bloom no lugar certo. | |

## Outras features

| Pasta | Status | Linhas | Feito | Falta |
|---|---|---|---|---|
| `features/menu/` (raiz) | ✅ | 0 | README. Não importa mais `match`: tabuleiros, mapas, áudio, texto das habilidades e relógio do turno vieram para `features/shared/` (07/11). | |
| `features/menu/stage/` | ✅ | 987 | Revisada em 07/12: `Presentation` 337 → 241, o que vai preso aos ossos (adereços e efeitos da intro) foi para `FigureAttachments.tsx` junto com o `WhileHovering`. `RisingMotes` usa o `radialDisc` de `characters/shared/softDisc` em vez de pintar o próprio; `WindGusts` libera a GPU com `useDisposables`; conta morta na quantidade de partículas removida. Em 08/12 a agenda da intro virou a lista pura `introSchedule.ts` (6 testes) e o componente só agenda cada evento; conferido na tela (Têmis, Alquimista, Tenzai). | |
| `features/menu/stage/scenery/` | ✅ | 9404 | Habitats carregados sob demanda com `React.lazy` (06/12). Kit em `kit/` (texturas, geometria, chão, movimento, peças prontas, com testes). Em 01/11 cada habitat virou uma pasta: componente principal + `textures.ts` + `layout.ts` + um arquivo por peça. A arte da partida entra só por `kit/matchAssets.ts`. Em 08/12 `MorwenHollow` 355 → 135 (`Cauldron.tsx`, `layout.ts`, `glow.ts`), conferido na tela. |  |
| `features/menu/ui/` | ✅ | 549 | Revisada em 07/12: contas dos assentos e o link de "Começar" saíram da `MatchSetupScreen` para `seatSetup.ts`, com teste (o link sai igual, letra por letra). Classes repetidas viraram `optionClass` (`BoardAndMapPicker`) e `SECONDARY_LINK` (`HomeScreen`). Comentário da tela que estava preso na constante errada. Bug corrigido: recarregando `/jogar` os bots começavam vazios (o `useState` lia os assentos antes da hidratação); agora o padrão é calculado até alguém mexer. Em 08/12 o link da partida e o da sala saem de `matchHref`/`roomHref` em `shared/savedMatch.ts`; `setupHref` só escolhe qual. | Os dois `Toggle` (configurações e nova partida) são visuais diferentes: não juntar sem teste visual. |
| `features/menu/audio/` | ✅ | 90 | Revisada em 07/12: nada a mudar (o motor aguenta o remonte do modo dev). | |
| `features/settings/` | ✅ | 98 | Revisada em 07/11. Não importa mais `match` (07/11). | |
| `features/shared/collections/` | ✅ | 17 | Criada em 11/11, ao ligar `noUncheckedIndexedAccess` no frontend todo: `itemAt`, `cycle` e `pick`, com teste; junto veio `three/uniform.ts`. | |
| `features/party/` (`tv/`, `controller/`) | ✅ | | Modo festa (11/2026): TV hospeda a sala, celular é o controle. Revisada em 07/12: `PhoneHand` 306 → 208 (folha da carta em `PhoneCardSheet.tsx`), `PhoneMatch` 311 → 259 (dado e vibração em `PhoneTurnPanel.tsx`, estados calculados uma vez). Modelos (`connection`, `seats`, `tileOptions`…) já testados, sem mudança. Em 08/12 a tela "Abrindo a sala…" virou `OpeningRoom`, o `PhoneHand` usa o `handRules` e a mesa das cartas sai de `cardTable` (`matchView/queries.ts`), comum com o `HandColumn`. | |
| `features/codex/` | ✅ | 181 | Tela Personagens (`/personagens`). Revisada em 07/12. Em 08/12 a habilidade da segunda forma vem da ficha (`fallenAbility`, só o Seraphiel tem) e as abas ganharam `tabpanel` com `aria-controls`. | |
| `features/shared/three/` | ✅ | | Peças 3D comuns, com testes: `Sparkles` (protege a divisão por zero do drei), `looseBounds`, `glslNoise`, `wetness`. | |
| `components/ui/` | ✅ | | `badge` e `card` sem uso apagados (07/11). | |
| `app/` | ✅ | ~160 | Páginas de erro, 404 e sem WebGL (06/12, `shared/ui/NoticeScreen.tsx`). `/partida?retomar=1` continua a partida salva. Em 07/12 as rotas foram revisadas: a leitura de `bots=2,3`, repetida em `/partida` e `/mesa`, virou `botSeats.ts`, com teste. | |
| `lib/` | ✅ | 49 | Revisada em 07/11. | |

## Scripts e assets

| Pasta | Status | Feito | Falta |
|---|---|---|---|
| `frontend/scripts/characters/` | ✅ | 08/12: `build-characters.mjs` 551 → ~200; contas dos quadros-chave em `channels.mjs` (com teste) e pose do esqueleto em `pose.mjs`; clipes parados no lugar foram para o `manifest.mjs`. Saída conferida byte a byte com a versão antiga (zarek, archer, zephyr, monk). | |
| `frontend/scripts/props/` | ✅ | A saída segue a pasta de cada personagem (29/10). Passo dos NPCs removido do `build-kits.mjs` (29/10). 08/12: lista dos props em `manifest.mjs`, consertos de malha em `meshOps.mjs`, `ktx2.mjs` e o leitor de GLB comum em `scripts/gltf/`; `--out` nos três builds. Saída idêntica byte a byte (4 props com `cropZ`, `sloppyError`, `out` e `emissive`, e o kit da masmorra). | |
| `public/models/characters/` | ✅ | Um `.glb` por personagem, com o id do código. Ids renomeados para o nome do personagem (`themis`, `zarek`, `necromancer`…) em 29/10. | |
| `public/models/props/` | ✅ | Uma pasta por personagem, com os mesmos nomes da fonte (29/10). | |
| `public/models/island/` | ✅ | Kits dos mapas. `npcs/` (2,3 MB sem uso) apagado em 29/10. | |
| `docs/` | ✅ | Docs em português, com índice no README. | Manter em dia a cada mudança. |

## Como usar

1. Escolha uma pasta ⬜ ou 🟡 e marque 🔄 com a data.
2. Refatore sem mudar comportamento nem visual. Rode `npm run typecheck && npm run lint && npm test && npm run build`.
3. Atualize a linha da tabela (status, linhas, feito e falta) e, se for uma etapa grande, registre no diário do [plano-refatoracao.md](plano-refatoracao.md).

## Revisão de 2026-12-31: o que ficou para depois

Quatro revisões (geral, performance, código e arquitetura) não acharam defeito grave. O que valia fazer na hora foi feito; falta:

- **Versão das regras na partida online:** a partida gravada e a aba aberta não sabem de que versão são. Depois de um deploy que muda o estado, uma partida em andamento pode parar de aceitar jogadas. Fazer antes de hospedar.
- **Limite de tentativas atrás do link público:** todos os amigos contam como um só endereço, e o WebSocket não limita comandos. Fazer antes de hospedar.
- **Corpos leves para longe:** os personagens realistas têm ~47 mil triângulos; uma versão de 10 a 12 mil ajudaria com quatro na mesa.
- **Neve encantada da Fada:** até 6 desenhos por casa; juntar como o `WinterIce` já faz.
- **Relógio da ampulheta:** ainda redesenha a mesa uma vez por segundo; levar os segundos para dentro do painel.
- **Scripts de personagem:** funções de malha, esqueleto e pintura repetidas entre `coat`, `hairFall`, `hairStrands`, `sleeves` e `velvet`; juntar em módulos comuns, conferindo os GLBs byte a byte.
- **Adereços na ficha do personagem:** unir os campos `holds*`/`intro*` de `CharacterDefinition` em listas com `kind`, como `GestureBeats`.
- **Tempos dos clipes:** copiados à mão do Blender para as fichas; o ideal é o script gravar um JSON que a ficha importa.
- **Tipos da API REST:** o WebSocket já é gerado do TypeScript; os tipos de `features/online/api.ts` ainda são escritos à mão.
- **Espelho do piso no menu:** o borrão do `MeshReflectorMaterial` (drei) guarda duas imagens de 512 px que não dá para liberar por fora, uns 4 MB por troca de personagem; o resto já é liberado (`MirrorDais`). Resolver escrevendo o nosso espelho, se um dia incomodar.
