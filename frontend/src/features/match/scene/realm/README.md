# scene/realm: o céu e o inferno

Quando alguém entra num portal, a partida ganha um **reino**: o infernal (fogo, lava) ou o celestial (luz, mármore).
Esta pasta desenha a passagem para o reino, o caminho dele ao lado do tabuleiro e a mudança de clima do mundo todo.

## Entrada

| Arquivo               | O que faz                                                                                                                                                                                         |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `RealmAtmosphere.tsx` | Envolve a cena. Mistura o mundo aos poucos com o reino de quem a câmera segue e repinta o fundo, a névoa e as luzes de preenchimento (são as luzes da cena, não luzes novas)                      |
| `RealmTrackView.tsx`  | O caminho do reino: as casas sobem da lava ou descem do céu, uma a uma a partir do portal (no céu, ligadas por uma fita de energia); o cenário cresce junto; tudo afunda quando ninguém está nele |
| `RealmGate.tsx`       | O portal se abrindo (monte com uma `key` nova a cada entrada): um poço com fogo subindo, ou uma coluna de luz caindo sobre um selo                                                                |
| `RealmParticles.tsx`  | Brasas subindo, ou poeira de luz e raios de sol, em volta da arena                                                                                                                                |
| `glsl.ts`             | Pedaços de shader compartilhados: `NOISE_GLSL` (ruído e fbm, usado também pelo céu e pelo oceano) e `UV_VERTEX`                                                                                   |

## Pastas

| Pasta        | O que tem                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `mix/`       | A **mistura de reinos** (`RealmMix`: quanto de inferno e de céu aparece agora, de 0 a 1). `realmMix.ts` (`stepRealmMix`, que anda a mistura a cada quadro, e `blendRealm`, que mistura três cores por ela, com teste), `useRealmMix.ts` (o contexto que o céu, o oceano e as partículas leem) e `palette.ts` (as cores do céu e das luzes por reino)                                                                              |
| `track/`     | As peças do caminho que acompanham cada casa: `arrival.ts` (quando cada casa chega e quanto o cenário subiu, com teste), `TrackSparkles.tsx` e `ribbonShader.ts` (a fita de energia)                                                                                                                                                                                                                                              |
| `scenery/`   | O cenário em volta das casas. `InfernalLand.tsx`: platô de basalto, rochas, costelas gigantes e o lago de lava (`LavaLake.tsx`). `CelestialWalk.tsx`: passeio de mármore com arcos, templo, ilhas flutuantes e nuvens (`Clouds.tsx`). As contas são puras e testadas: `centreLine.ts`, `hellLand.ts`, `heavenPlan.ts`, `heavenShapes.ts`, `ribs.ts` e `ribbon.ts`. `Placements.tsx` desenha as cópias de uma peça numa chamada só |
| `gate/`      | `shaders.ts` (fogo, poço, coluna de luz e selo) e `timeline.ts` (abre, segura e fecha; com teste)                                                                                                                                                                                                                                                                                                                                 |
| `particles/` | `Drift.tsx` (uma nuvem de partículas subindo), `LightShafts.tsx` (raios de sol), `layout.ts` (onde cada partícula e cada raio começam, com teste) e `shaders.ts`                                                                                                                                                                                                                                                                  |

## Como a mistura funciona

A `RealmAtmosphere` guarda a mistura numa `ref` e a atualiza dentro do `useFrame`, sem re-renderizar.
Quem precisa dela (o céu, o oceano, as estrelas, as partículas) chama `useRealmMix()` e lê `mix.current` no próprio `useFrame`.
As cores são misturadas com `blendRealm` direto nos uniforms e materiais, nunca nas constantes de `palette.ts`.

## Cuidados

- **O fogo segue o caminho, não a câmera.** Lava e chamas acendem com a presença do caminho (`presence`, em `RealmTrackView`); antes seguiam a mistura de cores do reino e apagavam a cada troca de turno. Os relâmpagos do mundo ficam mudos dentro dos reinos.
- **Sem luzes novas.** A luz da lava já existe (com intensidade 0 fora do inferno); o resto brilha com emissivo e bloom.
- **Escala nunca zero:** o cenário cresce a partir de 0.001 (`landRise`), para o bloom não espalhar NaN.
- **Nada esconde uma casa:** uma peça alta só entra se passar em `hidesTile`, que segue o ângulo normal da câmera. Arcos e costelas são finos e ficam de fora dessa regra.
- **Perto do tabuleiro pequeno:** rochas e ilhas flutuantes ficam a no máximo 6 unidades do caminho, para não invadir o mapa.

## O traçado

As curvas e a altura das casas vêm de `features/shared/board/realmPath.ts`: o inferno desce em zigue-zague e o céu sobe num S largo.
As casas têm a mesma ordem e a mesma quantidade de antes; só mudou onde cada uma fica.

As casas dos reinos usam `upright` no `TileMesh`: a laje segue a curva, mas a runa e o número ficam sempre de pé para a câmera (o caminho vem na direção dela, e seguir a curva os viraria de lado).

## O chão do inferno

As casas do inferno não são lajes cortadas: com `hewn="basalt"`, o `TileMesh` troca a laje por uma `CragSlab` (em `board/tile/`), um pedaço de basalto quebrado, com a borda lascada, o topo gasto e o pé abrindo no chão. Cada casa quebra de um jeito (a forma sai do número dela, em `crag.ts`, com teste). A runa e o número são pintados num plano transparente por cima, e o meio da laje fica sem rachadura acesa para eles se lerem bem (`aCalm`).

A lava em volta é do próprio platô: `hellLand.ts` guarda em cada vértice a que distância ele está do meio do caminho e da fresta mais próxima entre duas casas (`aWay`), e `molten.ts` acende ali dois córregos, um de cada lado, e uma fissura em cada fresta. Eles abrem e fecham por trechos, com uma casca que anda por cima, e queimam a rocha em volta.

A única casa boa (a carta Dívida do Inferno) fica sob um feixe de luz que desce do teto (`DebtBeam`, em `board/tile/ornaments/RelicCard.tsx`). As armadilhas são ferros forjados cravados no basalto (`spikeBed.ts`, com teste).

## O chão do céu

Com `hewn="marble"` a laje vira uma `MarbleSlab`: mármore talhado, com a quina gasta. As ilhas flutuantes têm grama de foto por cima e rocha embaixo, e as nuvens de perto ganham relevo (`environment/ocean/cloudRelief.ts`).

## As chamas

`FireSprites.tsx` desenha todas as chamas do inferno numa chamada só. Cada uma toca, no próprio ritmo, os 32 quadros de um fogo simulado em 3D (`public/textures/realm/flames.webp`, ver `docs/assets.md`). `hellFires.ts` escolhe onde elas nascem (altas onde não escondem casa, baixas na frente de uma) e calcula a luz delas na rocha, guardada nos vértices do platô: nenhuma luz de verdade.

## Os materiais

`surface.ts` pinta um material padrão do three em coordenadas do mundo, então duas peças iguais nunca ficam idênticas. Usam ele:

- **`molten.ts`:** basalto (a foto de rocha da ilha, escurecida) em placas, com lava nas frestas, cinza em cima e a luz do lago no pé das paredes. As mesmas placas, derivando, formam o lago. Também faz o osso velho das costelas.
- **`marble.ts`:** mármore branco com veios. O que fica virado para cima usa a foto de piso do Poly Haven (`public/textures/realm/paving.webp`, CC0, sem o bege); a parte de baixo é rocha bruta.
- **Nuvens:** quatro nuvens volumétricas renderizadas no Blender com o sol do jogo (ver `docs/assets.md`), espalhadas como imagens viradas para a câmera.

O lago só existe no inferno e só em volta do platô; o mar além dele continua água.
