# Assets 3D: padrão de nomes e pipeline

## Onde ficam

| Pasta                                    | O que é                                                                                                                 | No git? |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | ------- |
| `Downloads/battle-dice-personagens/`     | Arquivos brutos do Meshy (pesados, ~3 GB)                                                                               | Não     |
| `frontend/public/models/characters/`     | Um GLB por personagem, com todos os clipes, comprimido (2 a 3,5 MB)                                                     | Sim     |
| `frontend/public/models/props/<codeId>/` | Objetos estáticos comprimidos (~200–500 KB), uma pasta por personagem com os mesmos nomes da fonte (`themis/chair.glb`) | Sim     |

## Padrão da pasta de origem

**O nome da pasta é o id do personagem no código** (o mesmo de `features/characters/sheets/` e do GLB final).

```
battle-dice-personagens/
└── zarek/
    ├── idle.glb  run.glb        ← obrigatórios
    ├── intro.glb cast.glb …     ← clipes opcionais, nome = nome do clipe no jogo
    ├── parts/                   ← pedaços usados em sequências (fall.glb, stand-up.glb)
    ├── props/                   ← objetos estáticos (chair.glb, wings.glb, sword.glb)
    └── reference/               ← imagens de referência (concept.jpeg)
```

Regras:

- Arquivos em **inglês, minúsculas, com hífen**: `stand-up.glb`, `arms-up.glb`.
- Clipes que o jogo conhece: `dance` (o Grande Baile da Afrodite), `kiss` (o beijo soprado dela, feito no Blender), `refuse` (o "não" dela com o dedo, também do Blender), `idle`, `run`, `intro`, `showcase`, `cast`, `dash`, `land`, `shove`, `knocked`, `rest`, `hop`, `brake` (de correr para andar na última casa do trajeto; desligado no jogo, sem fonte por enquanto), `sit` (sentar no trono antes do `rest`), `guard` e `scoff` (reações da Têmis), `strike` (Akane golpeando o chão), `fume` (pisada furiosa do Akane num 1 ou 2), os gestos do Tenzai `quake` (terra), `tide` (água), `flare` (fogo), `gust` (vento), `converge` (Convergência) e os compartilhados com todos a partir dele: `vault` (pular a muralha), `punch` (socar a muralha) e `ouch` (espinho). O `victory` (a comemoração no pódio) também é de todos: vem de `zarek/victory.glb`, e quem tiver o próprio `victory.glb` usa o seu.
- Tudo o que o Daniel baixa cai solto em `Downloads/`; o Claude identifica cada arquivo (medindo o clipe), renomeia e guarda na pasta certa.
- **Corpo novo com as animações antigas:** quando um personagem troca de modelo, o export novo vira `<id>/body.glb`, os clipes antigos vão para `parts/` e o manifesto ganha `body: "body"`, `retargetParts: true` e uma sequência por clipe (`idle: ["idle"]`, `run: ["run"]`…). Os clipes passam a usar só as rotações dos ossos, com a altura do quadril ajustada ao corpo novo. Ossos que só o corpo antigo tinha são ignorados. Exemplo: o Tenzai (`zephyr`), que trocou de corpo três vezes: o soco, o "ai" e o pulo da muralha vêm de `parts/`; o `idle`, o `run`, a intro, as quatro dobras, a Convergência e o gesto próprio já são do corpo atual. O `vault` é um clipe parado no lugar (quem leva o boneco por cima da muralha é a caminhada), e por isso não voa pra frente e volta.
- O que não é usado é apagado. Não deixamos pastas `extras/` ou `antigo/`.

## Ids dos personagens

| Id                | Nome no jogo                            |
| ----------------- | --------------------------------------- |
| `zarek`           | Zarek, o Cavaleiro do Vazio             |
| `enchantress`     | Afrodite                                |
| `morwen`          | Morwen (a Bruxa Carmesim)               |
| `alchemist`       | Alquimista Esmeralda                    |
| `monk`            | Monge Ancião                            |
| `archer`          | Arqueira Élfica                         |
| `jester`          | Coringa Carmesim                        |
| `necromancer`     | Necromante                              |
| `scribe`          | Escriba da Carne                        |
| `warden`          | Guardião das Sombras                    |
| `kage`            | Kage Rubra                              |
| `fairy`           | Fada Cristalina                         |
| `zephyr`          | Tenzai (ex-Zéfiro)                      |
| `themis`          | Têmis                                   |
| `akane`           | Akane                                   |
| `bjorn`           | Bjorn Presa-Gélida                      |
| `auric`           | Auric                                   |
| `seraphiel`       | Seraphiel                               |
| `seraphielFallen` | Seraphiel caído (forma, não personagem) |
| `cronos`          | Cronos                                  |
| `alva`            | Unidade Alva                            |
| `vinicius`        | Vinicius (o primo do Daniel, de zoeira) |

## Gerando os arquivos do jogo

Dentro de `frontend/`:

```bash
S=/mnt/c/Users/danzz/Downloads/battle-dice-personagens
node scripts/characters/build-characters.mjs --source $S [--only zarek]
node scripts/characters/far-bodies.mjs [--only zarek]   # os triângulos para longe: rode sempre depois do de cima
node scripts/props/build-props.mjs --source $S [--only frostThrone]
# --out <pasta> grava fora de public/models (para comparar um build sem sobrescrever)
```

- **Personagens:** `scripts/characters/manifest.mjs` lista os personagens e as sequências.
- **Props:** o mapa `PROPS` em `scripts/props/manifest.mjs` diz o arquivo de origem e quantos vértices manter.

### Sequências (no manifest)

Montam um clipe a partir de pedaços em `parts/`, tocados em sequência:

| Sintaxe        | Significado                                          |
| -------------- | ---------------------------------------------------- |
| `fall`         | toca `parts/fall.glb` inteiro                        |
| `lunge@0.4`    | começa em 0,4 s                                      |
| `write@0-3.85` | só de 0 a 3,85 s                                     |
| `stand-up*1.4` | 1,4× mais rápido                                     |
| `:reverse`     | de trás para frente                                  |
| `:grounded`    | mantém o corpo no chão                               |
| `:soft`        | tira os trancos do movimento (as danças da Afrodite) |

Exemplo: `knocked: ["fall@0-1.3:grounded", "stand-up@1.5-6.4*1.4:grounded"]`.

Quando o modelo de um personagem é trocado e as peças de `parts/` foram feitas no corpo antigo, `retargetParts: true` no manifest aproveita só as rotações delas e ajusta a altura do quadril ao corpo novo (sem isso, o corpo novo herda as medidas dos ossos antigos e deforma).

### Blender (para o que o código não resolve)

O Blender 4.0 está instalado no WSL (`/usr/bin/blender`). O importador de GLB dele precisa do numpy, que fica numa pasta à parte. Use sempre assim:

```bash
PYTHONPATH=~/.local/share/blender-py blender -b --python script.py -- <argumentos>
```

- Modelo com faces demais e muitas costuras de textura (o simplificador do build não consegue reduzir): reduza no Blender primeiro, com o modificador Decimate. O resultado vai para a mesma pasta com o sufixo `-lite`, e o manifest aponta para ele. Exemplo: a rosa da Afrodite, `rose.glb` (3 milhões de faces) → `rose-lite.glb` (16 mil).
- Prop com esqueleto e sem clipe (o espectro do Vazio): use `skinned: true` no manifest de props para manter os ossos. Quem mexe nos ossos é o código (`characters/zarek/wraithBones.ts`).
- Nuvens do céu: `scripts/blender/clouds.py` renderiza quatro nuvens volumétricas com o sol do jogo. `scripts/blender/clouds-sheet.py` junta as quatro em `public/textures/realm/clouds.webp` (dois por dois).
- Chamas do inferno: `python scripts/blender/fire-sheet.py public/textures/realm/flames.webp` simula o fogo em 3D e monta os 32 quadros em ciclo (precisa de numpy, scipy e Pillow; leva uns 2 minutos). O simulador de fogo do Blender não funciona nesta instalação.
- Clipes feitos por código, no corpo de cada um: `gesture.py` é a base (alcançar com braços e pernas, virar o tronco, fechar os dedos, gravar o clipe). `podium.py` faz `victory`, `triumph`, `defeat`, `laugh` e `wave`; `match_clips.py` faz os da partida e do acampamento (`help`, `leap`, `warm`, `chat`, e os do lobo: `dragged`, arrastado de bruços, e `getUp`, o levantar com dificuldade); `tenzai.py` faz as quatro dobras dele (água em tai chi, terra na pisada, fogo em chute e socos, vento no giro), a entrada que emenda as quatro (`intro`) e a Convergência (`converge`), com os tempos em `tenzai/entrance.ts`; `monk.py` faz a habilidade e a entrada do Monge; `signature.py` faz o gesto próprio de cada personagem. Uso: `<script>.py -- <idle.glb> <saida.glb> <clipe>`. Os clipes antigos que eles substituíram continuam em `parts/`. Corpo sem ossos nos dedos (Vinicius, Morwen): em vez de um clipe, ganha juntas no build (`mittens` no manifest) e o objeto na mão manda fechar (`core/mitten.ts`).
- **Clipes da Afrodite:** `scripts/blender/enchantress.py -- <idle.glb> <saída.glb> <clipe>` faz todos os dela, menos o correr da Meshy: `idle` (o da Meshy com as mãos endireitadas), `ball-cast` (o Baile Carmesim: um giro que termina com o feitiço lançado), `ball-dance` (o Grande Baile: reverência, valsa, pirueta dupla e pose final), `handbag-walk` (a entrada: o "Hot walk" da biblioteca da Meshy, ação 106, em `parts/hot-walk.glb`, com o gesto dele no cabelo, os pés presos ao chão e a mão chegando aos lábios, onde o `kiss` continua a partir do quadro 17), `kiss` (o beijo soprado) e `refuse` (o "não" com o dedo). Os pés são planejados à parte (`Footwork`): o pé apoiado fica parado no chão enquanto o corpo gira e anda. A caminhada segue o `introWalk` da ficha dela: mudou um, mude o outro. As saídas vão para `enchantress/parts/`, e o `refuse` para `enchantress/refuse.glb`. Confira sempre o clipe inteiro numa folha de quadros, de frente e de lado, antes de usar.
- Mão do Arrastar ao Inferno: `hell-hand.py -- <saida.glb>` esculpe e põe ossos na mão queimada.
- Filme da tela de espera: `CHROME=<chrome> node scripts/film/render.mjs` (uns 10 minutos na placa de vídeo; precisa de ffmpeg). Mudou o modelo de alguém? O filme só muda se for refilmado.
- Trilha do filme (`public/audio/charge.mp3`): composta em código, sem amostras de ninguém: `node scripts/film/score.mjs` (uns 30 segundos; precisa de ffmpeg). Repete a cada 30,5 s; mudou o andamento ou o número de compassos, atualize `SCORE_LOOP_SECONDS` em `match/audio/curtainMusic.ts`.

- **Gestos de habilidade e entradas:** `scripts/blender/casts.py` faz o `cast` (e a entrada) de quem não veio com um do Meshy: Morwen, Necromante, Alva, Coringa, Escriba, Guardião e Seraphiel (as duas formas). Uso: `casts.py -- <idle.glb> <saída.glb> cast|intro <id>`. A saída vai para `<id>/cast.glb` ou `<id>/intro.glb`; a entrada do Necromante vai para `necromancer/parts/raising.glb`, e a antiga continua em `necromancer/antiga/`.
- **Cabelo solto dos braços:** o esqueleto da Meshy prende o cabelo comprido nos braços, e ele abria feito asa quando eles subiam. `scripts/characters/hair.mjs` acha o cabelo pela cor e pela distância do braço e o devolve ao peito e à cabeça na montagem. Quem precisa disso tem `armHair` no `manifest.mjs` (Arqueira).
- **Saia comprida:** o esqueleto da Meshy prende cada metade do pano da frente numa perna, e ele esticava no meio quando elas abriam. `scripts/characters/skirt.mjs` reparte esse pano suavemente entre as duas. Quem precisa disso tem `legSkirt` no `manifest.mjs` (Arqueira).
- **Rosto deformado:** a redução de vértices corta por igual no corpo todo e entorta a pintura dos olhos, da boca e da testa. Com `keepFace: true` no `manifest.mjs`, o rosto fica como veio da Meshy e só o resto do corpo é reduzido (`scripts/characters/face.mjs`). A mesma opção dá ao rosto um pedaço próprio da pintura, com pele em volta (`facePaint.mjs`): sem isso a roupa escura vizinha vaza e aparece um risco na bochecha. Se a Meshy pintou um olho inteiro e cortou o outro em pedaços, `eyes` no manifest copia o olho bom, espelhado, para o outro lado (`twinEyes.mjs`). Use em todo corpo realista, com `vertices` um pouco maior.
- **Corpo escuro ou detalhado demais:** no `manifest.mjs`, `liftShadows` clareia só os tons escuros da textura e `vertices` muda o limite de vértices do personagem.
- **Movimento fluido (`living=True` no `act` do `gesture.py`):** o corpo atravessa as poses sem parar em cada uma, puxado pelo quadril, e respira. É o padrão para clipe novo. A exceção é golpe com hora marcada (a enxada do Vinicius): o quadril se adianta e o golpe sai do tempo do efeito. Os pés ficam na largura em que o personagem fica parado no `idle.glb`.
- **Jutsus da Kage:** `scripts/blender/kage.py -- <idle.glb> <saída.glb> <clipe>` faz os clipes dela, com selos de mão: `cast` (quatro selos), `ignite` (Amaterasu), `summon` (invocar o Susanoo), `intro` e `signature` (o golpe com a kunai).
- **Clipes do Auric, do Akane e da Fada:** `auric.py` (`cast`, `intro`, `signature`), `akane.py` (`snap`, `signature`) e `fairy.py` (`wand-intro`, `wand-point`, `signature`), com o mesmo uso. O `gesture.py` descobre para onde a palma olha em repouso pelos ossos dos dedos: cada esqueleto da Meshy deixa as mãos viradas para um lado. Os tempos da moeda, da chama e da neve ficam em `gesture`, na ficha do personagem (`characters/sheets/`): mudou o clipe, mude lá.
- **Entrada do Vinicius:** `vinicius.py` (`intro`), com o mesmo uso. O cabo da enxada passa pelas duas mãos, e os segundos dos golpes ficam em `introHoe`, na ficha dele: mudou o clipe, mude lá.
- **Bichos esculpidos por código:** `scripts/blender/beasts/` tem o lobo, a aranha e o sapo da Morwen, o cervo da Arqueira (`stag.py`) e o quintal do Vinicius (`chicken.py -- <saída.glb> rooster|hen|chick`). `sculpt.py` molda o corpo e `rigging.py` põe ossos, pose e clipes. A saída vai para `<id>/props/` e entra no manifest de props com `animated: true`.
- **Clipes da Têmis:** `themis.py` (`cast`, `guard`, `scoff`, `intro`, `signature`), com o mesmo uso, sempre com o punho direito fechado na espada. A função `blade` diz para onde a lâmina aponta; o `TILT` de lá e o `SWORD_TILT` do `JusticeSword.tsx` são o mesmo número: mudou um, mude o outro. Os tempos da entrada (`introSword`) e da balança (`gesture`) ficam na ficha dela.
- **Mão que nunca solta o que segura:** `grip: "<clipe>"` no `manifest.mjs` fecha a mão direita em todos os clipes que não são do próprio personagem, com os dedos do primeiro quadro do clipe indicado (a espada da Têmis).
- **Coroa alta:** `bodyTop` no `manifest.mjs` diz até onde vai o corpo sem a coroa (parte da altura do modelo). Sem isso o jogo mede a coroa junto e o personagem fica menor que os outros.
- **Dedos com nome trocado:** às vezes a Meshy acha os cinco dedos, mas erra os nomes (o anelar vira polegar) e deixa ossos `Bone_0xx` soltos. Antes de fazer os clipes, rode `node scripts/characters/name-fingers.mjs <entrada.glb> <saída.glb>` no `idle` e no `run`: ele descobre cada dedo pela posição, põe os nomes certos e cria a junta do meio que falta. Não precisa refazer o esqueleto.
- **Clipe feito em outro corpo:** com `retargetParts: true`, os clipes de `parts/` podem vir do corpo antigo do personagem. O `refitted` (`scripts/characters/pose.mjs`) copia a direção de cada braço e perna e o quanto o tronco, a cabeça e os pés giraram; sem isso a cintura afina e os dedos do pé entortam. O mesmo vale para os clipes que todos dividem. Clipe sem dedos ganha os dedos relaxados do `idle`.
- **Mãos mais escuras que o rosto:** `handSkin: true` no `manifest.mjs` leva a pele das mãos para a cor do pescoço (`handSkin.mjs`). A Fada usa.
- **Mecha pintada junto do rosto:** `fringe` no `manifest.mjs` diz a cor do cabelo, e as mechas ficam fora do pedaço de pintura reservado ao rosto (o Akane tem muitas).
- **Casaco e cabelo que balançam:** `coat` e `hairFall` no `manifest.mjs` dão ossos próprios ao casaco e ao cabelo. Sem isso o casaco se move como se fosse a perna. No jogo, `characters/core/strands.ts` balança esses ossos com molas e não deixa o pano atravessar as pernas nem o cabelo grudar no braço. `hooks` cria ganchos na faixa (`Sash_<n>`), onde as kunais ficam penduradas.
- **Saia aberta sobre as pernas (Afrodite):** a Meshy entrega saia e calça coladas numa peça só. Com `edge` dentro de `coat`, `openSkirt.mjs` separa o que é pano do que é perna, forra a perna onde as duas estavam coladas e deixa a saia balançar sozinha. `hairStrands` faz o mesmo com o cabelo, que ganha mechas com ossos. `velvet` tinge o veludo, que a Meshy pinta quase preto, borda as runas na barra e acende o que é mágico (runas, discos e sinais na pele).
- **Susanoo:** `scripts/blender/beasts/susanoo.py` põe esqueleto no modelo da Meshy e faz os clipes `idle`, `rise`, `strike` e `fade`. A saída é `kage/props/susanoo-rigged.glb`.
- **Feras da Morwen:** `scripts/blender/beasts/` esculpe, pinta, põe esqueleto e anima o lobo (`wolf.py`), a aranha (`spider.py`) e o sapo (`frog.py`). O corpo do lobo parte do "3D wolf" do OpenGameArt (CC0), guardado em `morwen/reference/`; a aranha e o sapo são feitos do zero. Os GLBs vão para `morwen/props/` e entram no jogo por `scripts/props/build-props.mjs` com `animated: true`, que guarda os clipes.

## Kit de cenário (KayKit Medieval Hexagon, CC0)

As construções e enfeites da ilha (casas, taverna, moinhos, castelo, muralhas, tendas, barris…) vêm do pacote gratuito **KayKit : Medieval Hexagon Pack** de Kay Lousberg (www.kaylousberg.com), licença CC0 (uso livre, crédito opcional). Os arquivos brutos ficam em `battle-dice-personagens/island/kaykit/` (mesmas pastas do pacote: `buildings/`, `decoration/`).

As peças usadas viram um único `public/models/island/kaykit.glb` (uma textura compartilhada, cada peça é um nó com o nome do arquivo):

```
node scripts/props/build-kits.mjs --source <Downloads>/battle-dice-personagens/island --only kaykit
```

Para usar outra peça: acrescente o nome dela no pacote certo de `PACKS` em `build-kits.mjs`, rode de novo e registre o tamanho no catálogo do mapa (`scene/environment/island/townPieces.ts`, `dungeon/plan.ts` ou `wasteland/catalog.ts`).

## Kits da Kenney (CC0)

A costa, o mar e o campo usam peças do **Pirate Kit** e do **Nature Kit** da Kenney (www.kenney.nl), licença CC0: navios, barco a remo, cais, pedras de praia, palmeiras, flores, arbustos, pedras, cogumelos, troncos, plantações, fogueira e a ponte de madeira. Os arquivos brutos ficam em `battle-dice-personagens/island/kenney/` (`pirate/` e `nature/`, como vêm no zip).

O mesmo script monta os dois kits (`public/models/island/kaykit.glb` e `kenney.glb`):

```
node scripts/props/build-kits.mjs --source <Downloads>/battle-dice-personagens/island [--only kaykit|kenney]
```

## Mapas (masmorra, terra devastada) e figurantes

O mesmo script também monta:

- `dungeon.glb`: **KayKit Dungeon Remastered** (paredes, pilares, tochas, barris, baús, moedas, estandartes), em `island/kaykit-extra/`.
- `wasteland.glb`: **Kenney Retro Urban, Car, Graveyard e Survival** (ruínas, carros, árvores mortas, cercas, barracos, cestos de fogo), em `island/kenney/`.
- Os figurantes animados (`npcs/`, KayKit Character Packs) foram apagados em 2026-10-29: os mapas ficaram sem figurantes.

Também estão baixados, ainda sem uso: Kenney Castle Kit, Fantasy Town Kit, Modular Dungeon Kit, Mini Dungeon e KayKit City Builder Bits.
