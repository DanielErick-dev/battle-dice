# characters: as fichas e os personagens em 3D

Tudo que desenha um personagem no tabuleiro (ou no menu): o modelo animado, os objetos que ele segura e os efeitos de cada habilidade.
Só visual: as regras ficam em `game/domain/`, e quem decide **quando** cada efeito aparece é `features/match/scene/effects/`.
Menu e partida usam esta pasta; ela não importa nenhum dos dois.

## As fichas

`sheets/<id>.ts` tem a ficha visual de um personagem (modelo, clipes, cores, efeitos, intro). `index.ts` monta o elenco (`CHARACTERS`, a ordem do seletor) e tem os ajudantes de jogador local; `types.ts` tem os tipos, incluindo `SceneryId`, a lista de palcos que `features/menu/stage/scenery` desenha.

Personagem novo = uma ficha em `sheets/` e uma linha em `CHARACTERS`.

## Clipes de animação

Os clipes (`CharacterClip` em `types.ts`) saem do `scripts/characters/build-characters.mjs`. Todo modelo tem `idle` e `run`; os outros são opcionais:

| Clipe             | Quando toca                                                                                                |
| ----------------- | ---------------------------------------------------------------------------------------------------------- |
| `intro`           | uma vez no menu, quando o personagem é escolhido                                                           |
| `showcase`        | em loop no menu depois da intro (sem ele, `idle`)                                                          |
| `cast`            | uma vez ao usar a habilidade                                                                               |
| `float`           | em loop enquanto levita (sem ele, `idle`)                                                                  |
| `dash` / `land`   | ao se jogar no avanço relâmpago e ao pousar dele                                                           |
| `shove`           | quando o Bjorn empurra quem atropelou                                                                      |
| `knocked`         | quando alguém é arremessado; todos pegam emprestado de um modelo (`SHARED_CLIPS` no manifest do build)     |
| `rest` / `sit`    | `rest` em loop, sentado na cadeira, enquanto perde turnos; `sit` ao se sentar antes (compartilhados igual) |
| `brake`           | ao parar depois de correr, desacelerando até andar                                                         |
| `hop`             | quando a Fada para na própria neve, antes dela a levar adiante                                             |
| `guard` / `scoff` | da Têmis: ao dar o veredito ela se guarda, aponta (`cast`) para o julgado e debocha quando volta nele      |
| `strike` / `fume` | do Akane: golpeia o chão quando o fogo explode (Sangue Quente, Ímpeto) e bate o pé de raiva num dado baixo |

## Como o `CharacterModel` troca de clipe

A troca não usa o `crossFadeFrom` do three.js, que sempre recomeça do peso cheio: trocar de clipe no meio de uma transição dava um tranco. O `ClipBlend` (`core/clipBlend.ts`) leva cada clipe do peso que ele tem agora até o novo, todos na mesma curva (a soma continua 1). Um clipe em loop que ainda estava sumindo (voltar a correr logo depois de parar) continua de onde estava em vez de recomeçar. As props `speed` (o congelamento de um golpe, a corrida freando) e `flash` (o branco do golpe) são lidas a cada quadro. Cada boneco tem a própria cópia dos materiais, para o flash não acender outro boneco com o mesmo modelo.

## Neve da Fada (`fairy/snowBlanket.ts`)

A neve das casas encantadas e do Inverno Eterno é um manto, não uma caixa: fina no meio do caminho, amontoada sobre o meio-fio (cobre as pedras da borda) e escorrendo até o chão por fora. A altura depende só da posição na largura do caminho e da posição no mundo (o ruído dos calombos), então duas casas vizinhas se encontram no meio do vão sem emenda. Ao derreter, só a parte acima da casa abaixa, e o caminho fica com uma camada fina em vez de afundar na pedra.

## Cristais do soco do Bjorn (`bjorn/ImpactCrystals.tsx`)

Na intro, onde o punho dele bate no altar brotam dois cristais do Meshy (`frostCluster`, `frostSpire`), repetidos em tamanhos menores. Diferente da geada e das lanças de gelo, eles não derretem quando a intro acaba: ficam no habitat.

## Carregar só o que a partida usa

- **Props do elenco** (`core/rosterProps.ts`): cada personagem lista os props só dele (arco, Susanoo, coroas, balança…). A partida e a TV chamam `preloadRosterProps` com o elenco, como as cadeiras. Não coloque `preloadProps` no topo de um módulo de personagem: ele roda no import e baixa para toda partida. Ficam globais só as asas (qualquer um ganha a bênção) e o fogo negro (o Vazio do Zarek também lança).
- **Geometria compartilhada** (`core/sharedDerived.ts`): o que é derivado de um modelo (a cópia encaixada do `useFittedProp`, a tampa do baú) é feito uma vez por modelo e liberado quando a última instância desmonta. Nunca altere essa geometria no lugar: clone antes.

## Pastas

| Pasta           | O que tem                                                                                                                                                                                                                                                                                                                             |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `core/`         | O genérico, usado por todos: `CharacterModel` (carrega o `.glb` e toca os clipes), `clipPlayback` (velocidade e "toca uma vez" de cada clipe, testado), `bones` (achar um osso do rig Mixamo), `inHand` (prender um objeto na mão), `props` (registro dos objetos de cada personagem), `worldPlacement`, `figure`, `figureMaterials`. |
| `accessories/`  | Peças que vários personagens podem usar: asas (`Wings`), coroa (`HeadCrown`), cadeira de descanso (`RestChair`).                                                                                                                                                                                                                      |
| `shared/`       | Ferramentas de desenho sem personagem dono: texturas de canvas (`canvas`, `softDisc`, `parchment`, `runeCircle`, `ice`), números pseudoaleatórios estáveis (`hash`), `easing`, brilho aditivo (`additive`, `glowColor`), descarte de recursos (`disposal`), marcas no chão (`PickedTileMark`, `tileCover`), `NameTag`.                |
| `<personagem>/` | Uma pasta por personagem com tudo que só ele usa (ex.: `zarek/` com o Vazio, `scribe/` com a intro de sangue, `alchemist/` com o frasco).                                                                                                                                                                                             |

## Regras da pasta

- Arquivo de personagem pode importar de `core/`, `shared/` e `accessories/`; o contrário nunca.
- Se dois personagens precisam da mesma coisa, ela sobe para `shared/` (ou `accessories/`, se é uma peça visível).
- A conta (trajetórias, tempos, formas) vai para um `.ts` puro com teste ao lado (ex.: `bjorn/frostSlamLayout.ts`, `themis/verdictTimeline.ts`); o `.tsx` só monta a cena e anima.
- Nada de `<pointLight>` nos efeitos: adicionar luz recompila todos os materiais e trava o jogo. Use brilho aditivo.
- Meta: arquivos com até ~250 linhas. `ScribeIntro`, `SealScroll` e `TidalWave` ainda passam um pouco.
