# characters: as fichas e os personagens em 3D

Tudo que desenha um personagem no tabuleiro (ou no menu): o modelo animado, os objetos que ele segura e os efeitos de cada habilidade.
Só visual: as regras ficam em `game/domain/`, e quem decide **quando** cada efeito aparece é `features/match/scene/effects/`.
Menu e partida usam esta pasta; ela não importa nenhum dos dois.

## As fichas

`sheets/<id>.ts` tem a ficha visual de um personagem (modelo, clipes, cores, efeitos, intro). `index.ts` monta o elenco (`CHARACTERS`, a ordem do seletor) e tem os ajudantes de jogador local; `types.ts` tem os tipos, incluindo `SceneryId`, a lista de palcos que `features/menu/stage/scenery` desenha.

Personagem novo = uma ficha em `sheets/` e uma linha em `CHARACTERS`.

## Clipes de animação

Os clipes (`CharacterClip` em `types.ts`) saem do `scripts/characters/build-characters.mjs`. Todo modelo tem `idle` e `run`; os outros são opcionais:

| Clipe                                        | Quando toca                                                                                                |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `intro`                                      | uma vez no menu, quando o personagem é escolhido                                                           |
| `tide`, `quake`, `flare`, `gust`, `converge` | as dobras do Tenzai (água, terra, fogo, vento) e a Convergência, com os tempos em `tenzai/entrance.ts`     |
| `showcase`                                   | em loop no menu depois da intro (sem ele, `idle`)                                                          |
| `cast`                                       | uma vez ao usar a habilidade                                                                               |
| `dash` / `land`                              | ao se jogar no avanço relâmpago e ao pousar dele                                                           |
| `shove`                                      | quando o Bjorn empurra quem atropelou                                                                      |
| `knocked`                                    | quando alguém é arremessado; todos pegam emprestado de um modelo (`SHARED_CLIPS` no manifest do build)     |
| `rest` / `sit`                               | `rest` em loop, sentado na cadeira, enquanto perde turnos; `sit` ao se sentar antes (compartilhados igual) |
| `brake`                                      | ao parar depois de correr, desacelerando até andar                                                         |
| `hop`                                        | quando a Fada para na própria neve, antes dela a levar adiante                                             |
| `victory`                                    | o pulo de quem venceu, uma vez só, no pódio; também é um gesto (compartilhado como o `knocked`)            |
| `triumph`                                    | em loop no pódio, depois do pulo, com os pés no chão (sem ele, `showcase` ou `idle`); compartilhado        |
| `defeat`                                     | em loop no pódio, para quem perdeu; também é um gesto (compartilhado)                                      |
| `laugh` / `wave`                             | gestos de todo mundo, no acampamento e na partida (compartilhados)                                         |
| `signature`                                  | o gesto só daquele personagem, feito no corpo dele (`emotes.ts` tem os nomes)                              |
| `help`                                       | arrastado para o inferno: braços para o alto, pedindo socorro (compartilhado)                              |
| `leap`                                       | o salto para dentro do Portal Místico (compartilhado)                                                      |
| `warm` / `chat`                              | no acampamento: mãos no fogo e conversa com quem está ao lado (compartilhados)                             |
| `guard` / `scoff`                            | da Têmis: ao dar o veredito ela se guarda, aponta a espada (`cast`) para o julgado e o dispensa com a mão  |
| `ignite` / `summon`                          | da Kage: tira a mão do olho e lança o fogo negro; afunda e puxa o Susanoo do chão                          |
| `strike` / `fume`                            | do Akane: golpeia o chão quando o fogo explode (Sangue Quente, Ímpeto) e bate o pé de raiva num dado baixo |

## Casaco e cabelo com molas (`core/strands.ts`)

O modelo que tem ossos `Coat_<tira>_<junta>` ou `Hair_<mecha>_<junta>` ganha molas: depois que o clipe posa o corpo, cada corrente segue o corpo com atraso, mantém o comprimento e é empurrada para fora das pernas (casaco) ou das costas e dos braços (cabelo). Quem não tem esses ossos não paga nada.

## O que cada um segura no próprio gesto (`accessories/GestureProp.tsx`)

`gesture`, na ficha do personagem, diz o que aparece só no `signature` dele e em que segundos: a moeda de ouro do Auric (`auric/GoldCoin.tsx`, com a conta do voo em `coinToss.ts`), a chama na ponta do dedo do Akane (`akane/FingerFlame.tsx`) a neve nas mãos da Fada (`fairy/SnowBreath.tsx`) e a balança na mão da Têmis (`themis/HandScale.tsx`, com a conta em `scaleSway.ts`). O sopro da chama e da neve é o mesmo `shared/Breath.tsx`. O visualizador e a partida montam o mesmo componente.

Quem segura algo num corpo com dedos lê a mão com `useFist` (`core/fist.ts`): o meio do punho, para onde vão os dedos, o polegar e a palma, tudo tirado das juntas. Não use posições fixas no osso da mão, porque cada esqueleto gira esse osso de um jeito.

## Jutsus da Kage (`kage/`)

O Despertar Ocular toca os selos (`cast`) e depois o gesto do que ela escolheu: `ignite` acende o fogo negro quando a mão sai do olho, `summon` puxa o Susanoo do chão. Os tempos (`kindleMs`, `summonMs`) ficam em `shared/config.ts` e seguem os quadros marcados em `scripts/blender/kage.py`: mudou um, mude o outro. O `withJutsu` (`match/model/playback/kage.ts`) só encena quando o efeito vem da habilidade; carta que acende fogo ou dá armadura segue direto. O Susanoo (`Susanoo.tsx`) tem clipes próprios e golpeia quem ele repele. O fogo negro (`BlackFire.tsx`) é um shader em cartões instanciados, sem modelo. As kunais (`SashKunai.tsx`) são pêndulos presos aos ganchos `Sash_<n>` da faixa, e a do meio vai para a mão no gesto dela.

## Como o `CharacterModel` troca de clipe

A troca não usa o `crossFadeFrom` do three.js, que sempre recomeça do peso cheio: trocar de clipe no meio de uma transição dava um tranco. O `ClipBlend` (`core/clipBlend.ts`) leva cada clipe do peso que ele tem agora até o novo, todos na mesma curva (a soma continua 1). Um clipe em loop que ainda estava sumindo (voltar a correr logo depois de parar) continua de onde estava em vez de recomeçar. As props `speed` (o congelamento de um golpe, a corrida freando) e `flash` (o branco do golpe) são lidas a cada quadro. Cada boneco tem a própria cópia dos materiais, para o flash não acender outro boneco com o mesmo modelo.

### Pés no chão

Os rigs do Meshy põem a origem na altura dos tornozelos: na pose parada, as solas (botas, saltos) ficavam de 2 a 5 cm abaixo do chão. O `CharacterModel` mede uma vez por modelo o ponto mais baixo da malha no primeiro quadro do `idle` (numa cópia posada) e levanta o boneco nessa medida.

## Água do Auric (`auric/FloodWater.tsx`)

Cada casa alagada é uma poça, não uma placa: borda irregular diferente em cada casa (ruído e giro por posição), rasa e transparente na beirada, funda e escura no meio. O material é o `MeshStandardMaterial` da cena com um trecho de shader, então reflete o céu (o `scene.environment`), os postes e o sol, com ondulação que corre pelo mundo e reflexo mais forte em ângulo raso (Fresnel). Todas as poças são um único desenho instanciado.

## Feitiços da Afrodite (`enchantress/`)

Os efeitos dela no tabuleiro moram aqui; o registro (`match/scene/effects/enchantress.tsx`) só decide quando aparecem. Para saber onde cada boneco está e onde ficam a mão direita e o peito dele, os efeitos recebem um `FigureAnchors`. O `PlayerToken` publica esses dados em `figurePositions` e `figureJoints`, e `anchors.ts` lê com `handOf`/`heartOf`; quando o boneco não está montado, usa a altura padrão em cima da casa. A corda (`CharmThread`) é uma malha de verdade: `cord.ts` calcula a linha (da mão dela até o nó, depois as voltas no peito do encantado) e a pele em volta, com teste, e reescreve os mesmos buffers a cada quadro. `cordMaterial.ts` pinta a seda trançada com um fio de ouro e os pulsos de luz que correm para o encantado; a aura é a mesma malha crescida pelas normais. Frouxa ela pende e balança; quando ela puxa (o Baile), estica, vibra e solta mais faíscas e pétalas. O beijo (`BlownKiss`), o círculo do Baile (`BallCircle`), os coraçõezinhos dos encantados (`CharmedHearts`) e o Coração Emprestado (`BorrowedHeart`) usam cores acima de 1 para pegar o bloom. Os tempos do beijo ficam em `kissTiming.ts`: a reprodução, o efeito e o banner leem dali. A bolsa da intro (`Handbag.tsx`) vai presa ao osso da mão direita.

## Espectro do Vazio (`zarek/VoidWraith.tsx`)

O Meshy entregou o espectro com esqueleto e sem clipe. Quem anima é o código: `wraithBones.ts` diz qual osso numerado é qual, e o `shared/three/rig.ts` (o mesmo da fauna da ilha) gira cada um em torno de um eixo do próprio boneco, por cima do que já girou no quadro (o pai antes do filho). Ele tem 1,7× a altura de um boneco.

## Neve da Fada (`fairy/snowBlanket.ts`, `fairy/snowMaterial.ts`)

A neve das casas encantadas e do Inverno Eterno assenta sobre a laje: rasa no meio do caminho, amontoada contra o meio-fio (o mato da borda aparece por cima dela) e escorrendo para o chão até acabar numa borda irregular. `snowDepth` diz a profundidade em cada ponto, a partir da distância até o lado e a ponta da laje e da posição no mundo (os montes que o vento deixou), então a neve de duas casas vizinhas continua uma na outra. O `snowMaterial.ts` faz o resto no shader: desfia a borda onde ela é rasa, azula as covas, dá o grão e acende alguns cristais conforme a câmera anda. Ao derreter (`thickness`), a neve fica mais rasa e o chão volta a aparecer aos poucos. O mesmo material cobre quem ela prende (`SnowBind`).

## Cristais do soco do Bjorn (`bjorn/ImpactCrystals.tsx`)

Na intro, onde o punho dele bate no altar brotam dois cristais do Meshy (`frostCluster`, `frostSpire`), repetidos em tamanhos menores. Diferente da geada e das lanças de gelo, eles não derretem quando a intro acaba: ficam no habitat.

## Carregar só o que a partida usa

- **Props do elenco** (`core/rosterProps.ts`): cada personagem lista os props só dele (arco, Susanoo, coroas, balança…). A partida e a TV chamam `preloadRosterProps` com o elenco, como as cadeiras. Não coloque `preloadProps` no topo de um módulo de personagem: ele roda no import e baixa para toda partida. Ficam globais só as asas (qualquer um ganha a bênção).
- **Geometria compartilhada** (`core/sharedDerived.ts`): o que é derivado de um modelo (a cópia encaixada do `useFittedProp`, a tampa do baú) é feito uma vez por modelo e liberado quando a última instância desmonta. Nunca altere essa geometria no lugar: clone antes.

## Pastas

| Pasta           | O que tem                                                                                                                                                                                                                                                                                                                                        |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `core/`         | O genérico, usado por todos: `CharacterModel` (carrega o `.glb` e toca os clipes), `clipPlayback` (velocidade e "toca uma vez" de cada clipe, testado), `bones` (achar um osso do rig Mixamo), `inHand` (prender um objeto na mão), `props` (registro dos objetos de cada personagem), `worldPlacement`, `figure`, `figureMaterials`.            |
| `accessories/`  | Peças que vários personagens podem usar: asas (`Wings`), coroa (`HeadCrown`), cadeira de descanso (`RestChair`).                                                                                                                                                                                                                                 |
| `shared/`       | Ferramentas de desenho sem personagem dono: texturas de canvas (`canvas`, `softDisc`, `parchment`, `runeCircle`, `ice`), números pseudoaleatórios estáveis (`hash`), `easing`, brilho aditivo (`additive`, `glowColor`), descarte de recursos (`disposal`), pétala de rosa (`petal`), marcas no chão (`PickedTileMark`, `tileCover`), `NameTag`. |
| `<personagem>/` | Uma pasta por personagem com tudo que só ele usa (ex.: `zarek/` com o Vazio, `scribe/` com a intro de sangue, `alchemist/` com o frasco).                                                                                                                                                                                                        |

## Regras da pasta

- Arquivo de personagem pode importar de `core/`, `shared/` e `accessories/`; o contrário nunca.
- Se dois personagens precisam da mesma coisa, ela sobe para `shared/` (ou `accessories/`, se é uma peça visível).
- A conta (trajetórias, tempos, formas) vai para um `.ts` puro com teste ao lado (ex.: `bjorn/frostSlamLayout.ts`, `themis/verdictTimeline.ts`); o `.tsx` só monta a cena e anima.
- Nada de `<pointLight>` nos efeitos: adicionar luz recompila todos os materiais e trava o jogo. Use brilho aditivo.
- Meta: arquivos com até ~250 linhas. `ScribeIntro`, `SealScroll` e `TidalWave` ainda passam um pouco.
