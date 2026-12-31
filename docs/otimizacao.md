# Otimização: pontos levantados (2026-11-16)

**Decisão (2026-11-16):** por enquanto fica só anotado. A passada completa vem depois, de uma vez, porque ainda vão entrar muitas animações pesadas e o jogo precisa continuar leve.

Enquanto isso, o que entrar de novo já segue as regras abaixo:

- objeto repetido é instanciado;
- recorte (`alphaTest`) em vez de transparência sempre que der;
- nada de um `useFrame` por objeto;
- o que já está montado no carregamento pode ficar com `visible=false`: o `SceneWarmup` compila o que está escondido (antes ficava debaixo do mapa, e era desenhado lá embaixo à toa); o que só monta no meio da partida passa pelo `WarmGroup`;
- suspeito novo vem pra esta lista.

O Daniel sentiu travadas quando o personagem corre e umas piscadas na tela no mapa da ilha. Ainda não medimos nada (sem devtools nesta máquina). Abaixo estão os suspeitos, do que provavelmente pesa mais para o que pesa menos. Antes de mexer em cada um, medir com o `__battleDiceGl.info` no console (programas, texturas, chamadas de desenho por quadro) e com o Performance do navegador.

## Já feito

- **Plaquinhas de número e medalhas de ícone:** uma malha instanciada só, com todas numa textura (antes eram ~200 malhas com textura própria). Só giram quando a câmera gira.
- **Postes:** duas malhas instanciadas (postes e lâmpadas) em vez de ~100 malhas.
- **Luz dos postes no chão:** um mapa pintado uma vez e somado no material, sem luz de verdade.
- **Dragões:** esperam no fundo do mar em vez de ficarem invisíveis. Um objeto invisível não é compilado antes da partida, e compilar o shader dele no primeiro salto trava um quadro (pode ser uma das "piscadas").
- **Face das casas na ilha:** não é mais pintada em 256 px por casa (não aparece), só um canvas mínimo.

- **Medidor (F9, 2026-11-19):** FPS, tempo de quadro, pior quadro, desenhos, triângulos, shaders, geometrias e texturas (`PerfMeter.tsx`). Referência antes da passada: entre 30 e 60 FPS na ilha.
- **Sombra da lua (2026-11-19):** cobre só um quadrado em volta do ponto para onde a câmera olha, do tamanho da distância da câmera, e anda de texel em texel para a borda não tremer (`SceneLights.tsx`). Falta conferir na tela.

- **Casas paradas não rodam nada (2026-11-19):** cada uma das ~200 casas só calcula brilho e elevação enquanto está animando (destacada, sob o cursor, alcançável); parada, sai do laço na primeira linha. O brilho de baixo apagado (sempre, na ilha) não é mais desenhado.
- **Qualidade em degraus (2026-11-19):** `scene/quality.ts`. Quatro degraus (resolução, depois antisserrilhado, depois detalhe do brilho); o `PerformanceMonitor` desce um quando os quadros pesam e sobe de novo quando sobra folga (no máximo 6 trocas, depois fica onde está). O F9 mostra o degrau.
- **Malhas instanciadas em blocos (2026-11-19):** `environment/shared/chunks.ts`. Pinheiros, grama, pontes, peças de kit e os modelos espalhados (pedras, arbustos, flores, casas) viram uma malha por quadrado de 16 unidades, e o Three pula os que estão fora da tela e fora da sombra.
- **Escondidos compilados no carregamento (2026-11-19):** o `SceneWarmup` mostra por um instante tudo o que está montado e escondido (Susanoo, correntes, dados, cajado, auras, trilhas dos reinos) para a compilação, e esconde de novo.
- **Placa de vídeo dedicada (2026-11-19):** os dois canvas pedem `powerPreference: "high-performance"`. No Windows, ainda vale escolher "Alto desempenho" para o navegador em Configurações → Sistema → Tela → Elementos gráficos.

- **Efeitos novos compilam em segundo plano (2026-11-19):** `scene/WarmGroup.tsx` envolve os efeitos do tabuleiro, os de sobreposição e os de cada personagem. Quando algo novo monta e a compilação cria um shader novo, só aquele grupo espera invisível alguns quadros (com a compilação paralela do navegador) em vez de travar o jogo todo. Se nada é novo (mais flechas de uma rajada), aparece na hora.
- **Sem texturas de face inúteis na ilha (2026-11-19):** a laje de musgo cobre a face da casa, então as ~200 texturas de face não são mais criadas lá.

- **Nada desenhado debaixo do mapa (2026-11-19):** os corvos em espera e os dragões mergulhados ficavam a 60 unidades abaixo do chão, ainda dentro da vista da câmera (e os corvos com esqueleto sem descarte), sendo desenhados com sombra a cada quadro. Agora ficam escondidos.

- **Atlas das faces nos outros mapas (2026-11-22):** masmorra e terra devastada pintam as faces das casas numa textura só (`board/tile/face/faceAtlas.ts`), em vez de uma por casa. Conferir na tela se aparece alguma linha entre casas (sangramento de uma célula na outra).
- **Partida rápida (2026-11-22):** opção na tela de nova partida que encurta as esperas (avisos, caminhada, cartas) sem cortar as animações das habilidades (`quickTimings` em `shared/config.ts`).
- **Revisados em 2026-11-22:** os nomes acima dos bonecos já são sprites (não `Html`); o cenário quase não tem transparência; as faíscas (`Sparkles`) são aditivas, então a ordem não pisca.

- **Medição do Daniel (2026-11-22, ilha, degrau 0):** 40 FPS, 25 ms por quadro, pior quadro 209 ms, 281 desenhos, **3,1 milhões de triângulos**, 111 shaders, 1079 geometrias, 132 texturas.
- **LOD por distância (2026-11-22):** os blocos de cenário longe da câmera (mais de 30 unidades) trocam para versões leves feitas no build (`*Low` em `scripts/props/manifest.mjs`: pinheiro 16k → ~1,5k triângulos, casas 70k → ~6k, pedras, arbustos, árvores mortas e a grama de lâminas). Troca em `environment/shared/lod.ts`, com folga para não piscar na borda. Medir de novo no F9.

- **Levantamento de 06/12/2026**:
  - Faíscas (`Sparkles`) com divisão por zero viravam quadrados pretos e manchas brancas na câmera de tabuleiro: protegidas em `shared/three/Sparkles.tsx`.
  - Menu carrega só o habitat na tela (eram ~18 MB de todos); a partida baixa só os props do elenco (`characters/core/rosterProps.ts`) e os bichos só na ilha.
  - O céu (SkyLight) reaproveita a mesma textura de ambiente: antes, a cada ~1,5 s todo material recalculava o programa.
  - Figuras e corvos com esqueleto voltaram a ser descartados fora da tela, com uma esfera folgada (`shared/three/looseBounds.ts`).
  - LOD de verdade: arbusto longe 6594 → 434 triângulos, pinheiro 2831 → 1781, pedra 2283 → 1064 (limite de erro do simplificador em `scripts/props/manifest.mjs`).
  - Raios de luz param com o sol/lua fora da tela; plantas que brilham não projetam sombra; só barcos rodam laço por quadro.
  - Uma cópia de geometria por modelo de prop, não por instância (`characters/core/sharedDerived.ts`); `TileMesh` e o cenário memorizados (não re-renderizam a cada passo).
  - Texturas emissivas quase pretas da cidadela e do círculo ritual: 2048² → 512² (~40 MB de memória de vídeo).
  - Os modelos dos personagens eram baixados e decodificados **duas vezes** (~4,8 MB): o `SceneWarmup` passava a lista inteira ao `useGLTF`, que guarda o cache sob a lista. Agora carrega um por um, na mesma chave das figuras. As asas só baixam com a Fada ou o Seraphiel na partida. Menu: 27 → 5 MB.
  - Lajes da ilha numa malha só (`PathSlabs` + máscara `slabMask`): ~820 → ~630 desenhos na câmera de tabuleiro. Bancos instanciados.
  - Atmosfera com oitavas por degrau (uniform, sem recompilar) e cenário esparso no degrau automático mais barato.
  - Cadeiras ~17 mil → ~7 mil triângulos e torii 110 mil → 55 mil (`error: 0.03` no `scripts/props/manifest.mjs`).
  - Na primeira troca para a câmera de tabuleiro ainda compilam 9 programas (materiais com vento de outros valores e 3 que desenham num alvo linear). Testado e descartado: compilar o aquecimento num alvo fora da tela (pior: o desenho real usa a variante da tela) e compilar cópias das versões de longe (sem efeito).
  - **Falta:** piscina de partículas e KTX2 (precisa instalar o conversor).

- **Passada de 07/12/2026 (itens abertos):**
  - **Piscina de efeitos:** os efeitos de uso repetido ficam montados e escondidos a partida toda e só recomeçam quando chega um gatilho novo (`useTriggerAge` em `shared/three/useAge.ts`, lógica em `triggerClock.ts`, testada): impacto de golpe (`ImpactBurst`), explosão de habilidade (`AbilityBurst` + `SwordImpact`, também no atropelo do Bjorn, no arremesso e na aterrissagem do Monge), espinhos da armadilha escondida (`HiddenTrapBurst`, cone único escalado) e portal dos reinos (`RealmGate`, um por reino do tabuleiro). Antes, cada uso criava geometrias, materiais e (no `SwordImpact`) uma textura de canvas 256² nova, e o `WarmGroup` chamava `compileAsync` a cada montagem; agora são compilados no carregamento. A textura de rachaduras é uma só para todos. O `WarmGroup` e o `SceneWarmup` usam `compileWithHidden` (`scene/compileHidden.ts`): o escondido também compila. Visual igual (as lascas do impacto continuam sorteadas a cada uso).
  - **Carregamento em etapas:** a cortina espera o que os primeiros quadros mostram: modelos, cadeiras e props vestidos (arco, asas, coroas, varinha, cajado, enxada, espada, Susanoo) (`firstFrameFiles` em `ui/screen/characterAssets.ts`; antes as cadeiras e os props vestidos corriam por fora e podiam aparecer depois). Os props que só uma habilidade mostra (flechas, cristais, ossos, colunas, espectro, chama/rocha do Tenzai) baixam depois que a cortina sobe (`preloadRareProps` em `characters/core/rosterProps.ts`, chamado no `useSceneCurtain`; na TV, já no lobby). **Medição:** o tempo até a cortina subir no swiftshader variou de 116 s a 230 s entre execuções iguais (7 navegadores de outros agentes rodando ao mesmo tempo, carga 20), então não dá para comparar antes/depois em segundos; o que mudou de forma verificável é a ordem: os props raros chegam na hora em que a cortina sobe, não mais junto com o tabuleiro. Os props distantes do cenário (bichos, `*-low`) ficam em `environment/` e não foram mexidos nesta passada.
  - **Bots:** medido em 120 partidas de 4 (34.645 decisões, Node): média 0,024 ms, mediana 0,014 ms, p99 0,19 ms, p99,9 0,47 ms, pior 6,1 ms (um caso isolado). Bem abaixo de alguns ms: **sem Web Worker**. A espera de "pensar" do bot agora divide pela velocidade da reprodução (2× e pulo), como os passos (`botThinkMs` em `model/bots.ts`, testado).
  - **9 programas na primeira câmera de tabuleiro:** hoje são 7 (medido 2×). Terceira tentativa: mostrar a câmera de tabuleiro durante a cortina (6 s e depois 40 s) e voltar. Com 40 s, a troca real continuou adicionando os mesmos 7, então **descartado** (nada entrou no código). O que são: 1 material com vento `sway 0.25` (só existe longe), 2 por geometria com/sem `uv` (as versões `*Low` do LOD não têm o mesmo conjunto de atributos que as altas, e trocar a geometria troca o programa), 1 com outra máscara de parâmetros e 3 `srgb-linear` (dois do `BakedMaterial` dos GLBs), desenhados num alvo linear. Como reaparecem mesmo depois de vistos, a pista é que alguma coisa os cria e libera de novo; o próximo passo é em `environment/shared/lod.ts` (dar às versões leves os mesmos atributos, ou mantê-las montadas) — área do outro agente.
  - **KTX2:** dá para fazer sem `toktx`: o pacote `ktx2-encoder` (Basis em wasm) roda no Node. Script `scripts/gltf/ktx2.mjs <glb>` (cor em ETC1S, normal em UASTC, com mipmaps). Protótipo no baú (`board/chest.glb`): 352 → 322 KB no download, e a textura de cor 1024² sai de ~5,6 MB de memória de vídeo (RGBA com mipmaps) para ~0,7–1,4 MB (transcodificada para o formato da placa). O `KTX2Loader` é ligado uma vez no carregador compartilhado do drei (`shared/three/ktx2.ts`, `<Ktx2Support />` no `BoardScene`; transcodificador em `public/basis/`). **07/12 (tarde): todos os 142 GLBs convertidos** (209 texturas). Mapa de normais em UASTC com RDO + Zstandard; cor e metal/rugosidade em ETC1S. Download total 78 → 96 MB (o UASTC é maior que o webp), memória de vídeo 4–8× menor. O carregador é ligado antes de qualquer preload, mesmo fora do canvas (`enableKtx2()` em `preloadProps`/`preloadCharacterModel`; sem renderer, um contexto WebGL descartável diz quais formatos a placa aceita). Os três scripts de build terminam com `encodeKtx2`, então reconstruir um modelo já sai em KTX2. Conferido no navegador: partida em dois mapas e menu (Guardião e Akane) sem erro e iguais ao webp.

- **Passada de 08/12/2026:**
  - Medido na RTX 3050 do Daniel (Chrome pelo WSLg, 1280×720, dpr 1, degrau 3): ilha com 4 jogadores a 40–46 fps, 207 desenhos, ~1,1 milhão de triângulos (contando a sombra).
  - O marco da Kage na ilha usava o palco torii do menu (55 mil triângulos, textura 2048, 1,35 MB). Agora usa `kageStageLow` (9 mil, textura 512, 0,22 MB): −130 mil triângulos com sombra. Os outros marcos ficam entre 3 e 25 mil.
  - Atlas de faces na masmorra conferido na tela: sem linha entre as casas.
  - Transparências: sem piscada vista na ilha e na masmorra (capturas paradas, não um vídeo); trocar os brilhos aditivos por recorte mudaria o visual (bordas duras) sem ganho medido, então ficou como está.

## Suspeitos, por prioridade

1. ~~**Sombra do mapa inteiro a cada quadro.**~~ (feito, opção a) A luz da lua (`SceneLights`) projeta sombra num quadrado do tamanho do tabuleiro todo (`shadowExtent`), com mapa de 2048 px. Isso redesenha quase toda a cena de novo a cada quadro: pinheiros, pedras, arbustos, postes e personagens. Opções: (a) a câmera de sombra segue o foco da câmera com uma área bem menor, o que deixa a sombra mais nítida e mais barata; (b) sombra estática (`shadowMap.autoUpdate = false`), atualizada só quando algo muda, com os personagens usando uma sombra falsa (um disco escuro no chão).
2. **Efeitos que aparecem pela primeira vez no meio da partida.** _Feito (2026-11-19): o montado e escondido compila no carregamento; o que monta no meio da partida espera a compilação em segundo plano (WarmGroup). Conferir no F9 se ainda há travada na primeira vez de algum efeito. Conferido em 11/12/2026 (4 bots com habilidades carregadas, Kage, Alva, Auric e Zarek, contando os shaders compilados em cada quadro lento): a única travada grande (até 1,3 s no WSL) é a **troca de nível de qualidade**, que recompila o pós-processamento inteiro (EffectMaterial). Efeitos novos compilam no máximo 1 ou 2 programas por vez (armadura da Kage, água alagada do Auric, entrada no inferno), em quadros de ~200–300 ms no WSL, perto do ruído normal dessa máquina. Próximo passo, se o Daniel sentir travada no PC dele: trocar de nível sem desmontar efeitos (manter montado e zerar a opacidade, como o DoF já faz)._ Qualquer material novo (habilidade, carta, portal ativado) compila o shader na hora e trava um quadro. Dá para pré-compilar todos os efeitos do elenco da partida durante o carregamento, montando-os escondidos debaixo do mapa como os dragões.
3. ~~**Bloom com 8 níveis + multisampling 4 no "alto".**~~ (feito: degraus) São várias passadas em tela cheia. Testar 5 níveis e multisampling 2, ou ligar o "baixo" automaticamente quando o FPS cair (medir o tempo de quadro e trocar de qualidade sozinho).
4. ~~**Um `useFrame` por casa.**~~ (feito: saem cedo quando paradas) As ~200 `TileMesh` rodam um `useFrame` cada (brilho, elevação), e alguns ornamentos têm o seu. Trocar por um único laço que só atualiza as casas que estão animando (alcançáveis, destacadas, sob o ponteiro).
5. **Transparências.** Estrada (`TrailRoad`), brilhos aditivos, portais e faíscas (`Sparkles`, 29 usos) são desenhados em ordem por distância a cada quadro, e misturas erradas dão piscadas. Preferir recorte (`alphaTest`) onde der, como já fizemos nas plaquinhas.
6. ~~**Malhas instanciadas grandes nunca saem da tela.**~~ (feito: blocos de 16) Grama, arbustos, pedras e flores têm uma esfera envolvente do tamanho da ilha, então são sempre desenhadas, mesmo fora da câmera. Dividir em blocos (por exemplo 4×4) deixa o Three descartar os blocos fora da vista.
7. **`Html` do drei** (nomes acima dos personagens, vida da muralha, etiqueta da casa): cada um reposiciona um elemento da página a cada quadro. Poucos, mas cada um custa layout do navegador.
8. ~~**Resolução:**~~ (feito: primeiro degrau a cair) `dpr` vai até 1,5 no "alto". Em tela grande isso é 2,25× os pixels. Baixar para 1,25 ou usar `PerformanceMonitor` do drei para ajustar sozinho.
9. **Texturas e memória:** cada casa ainda cria a sua textura de face nos outros mapas (512 px até 120 casas, 256 acima). Num tabuleiro grande dá para usar um atlas, como nas plaquinhas.

- **Palco do menu (31/12):** cada quadro desenha o palco três vezes: a tela, o reflexo do `MirrorDais` e a sombra de contato. Os corpos novos têm de 41 a 56 mil triângulos. Falta medir e baixar a qualidade sozinho em placa fraca, como a partida já faz. O espelho do drei também não libera os 4 alvos de 512×512 ao trocar de personagem.
- **Enfeites pesados (31/12):** cidadela do Zarek (78,7 mil triângulos), coroa do Seraphiel caído (45,9 mil, entra na partida), cervo da Arqueira (45,6 mil) e árvore do Akane (39,5 mil, duas em cena).

## Como medir

- `__battleDiceGl.info.render.calls` e `.triangles` no console, parado e correndo.
- `__battleDiceGl.info.programs.length`: se cresce no meio da partida, é compilação de shader (travada).
- Aba Performance: gravar 5 s com o personagem correndo e ver se o tempo vai para scripts (`useFrame`), para a GPU ou para layout (Html).

## Fluidez: ideias gerais (2026-11-16)

Além do peso da cena, o que faz o jogo _parecer_ fluido. Também fica para depois, um item = uma tarefa.

### Técnico (quadros estáveis)

- [x] **Qualidade adaptativa de verdade:** hoje o `PerformanceMonitor` só desce para "baixo" uma vez e não volta. Fazer em degraus (resolução, depois bloom, depois sombra, depois quantidade de grama e partículas), subindo de novo quando sobrar folga.
- [x] **Pré-compilar tudo do elenco no carregamento:** (feito de outro jeito: WarmGroup) efeitos, cartas e habilidades dos personagens da partida montados escondidos debaixo do mapa, para nenhum shader compilar no meio do jogo.
- [x] **Nada de estado do React por quadro:** (revisado em 2026-11-19: nenhum caso por quadro) o que muda todo quadro vai por `ref` e `useFrame`, nunca por `setState` (cada `setState` re-renderiza a árvore). Revisar HUD e efeitos.
- [x] **Sem criar objetos dentro de laços por quadro** (revisado em 2026-11-19: só sobraram dois casos leves, na Akane e no Monge) (`new Vector3`, arrays, `clone()`): reaproveitar objetos para o coletor de lixo não dar soluços.
- [x] **Piscina de partículas e efeitos:** (07/12: impacto, explosão de habilidade, armadilha escondida e portal) reaproveitar os mesmos objetos de explosão, respingo e faísca em vez de montar e desmontar a cada uso.
- [x] **Bots e cálculos pesados fora da tela principal:** (07/12: medido, 0,02 ms por decisão; Worker desnecessário) se a jogada dos bots ou a simulação pesar, rodar num Web Worker para não travar a animação.
- [x] **Carregamento em etapas:** (07/12: personagens, cadeiras e props vestidos antes da cortina; props de habilidade depois. Cenário distante: falta, é de `environment/`) carregar primeiro o tabuleiro e os personagens da partida, e o resto (props distantes, efeitos raros) logo depois, em segundo plano.
- [x] **Texturas comprimidas para a placa de vídeo (KTX2/Basis):** (07/12: todos os GLBs convertidos e conferidos na tela; ver acima) ocupam muito menos memória do que webp depois de abertas e sobem mais rápido.
- [x] **Medir sempre:** um contador de FPS e de tempo de quadro escondido (tecla de atalho) para jogar de olho no desempenho.

### Sensação (game feel)

- [x] **Resposta imediata ao clique:** (2026-11-19: todo botão encolhe e clareia no toque, regra global em `globals.css`) o botão e a carta reagem na hora (brilho, som, leve encolhida), mesmo que a ação ainda esteja processando.
- [x] **Transições em vez de cortes:** (2026-12-06: as janelas de escolha que ainda saltavam, a pausa e o "Vez de" do painel do dado agora entram com fade e leve zoom/deslize; com "reduzir movimento" no sistema, só o fade) câmera, painéis e trocas de turno sempre deslizam com aceleração e desaceleração suaves (easing), nunca saltam.
- [x] **Câmera com folga:** (2026-11-19: segue a figura em movimento, não a casa) segue o personagem com um leve atraso e amortecimento, e prevê para onde ele vai, em vez de grudar nele.
- [x] **Animações que se emendam:** (2026-12-06: um clipe de uma vez pedido de novo enquanto ainda sumia voltava ao quadro 0 ou à pose de bind; agora toca numa cópia gêmea e os dois se misturam. Saídas de gestos grandes, como soco, dobra de elemento e ser derrubado, misturam em 0,45 s) toda troca de clipe com mistura (já temos em boa parte); revisar as que ainda cortam seco.
- [x] **Acelerar a partida:** (2026-12-06: botão 2× no topo da partida e em Configurações → Partida; acelera junto a fila da reprodução, o relógio da cena 3D (clipes, efeitos, câmera) e as animações CSS das cartas. "Pular habilidades já vistas" em Configurações: a primeira vez passa inteira, depois corre a 6×; o botão "Pular" aparece sobre o dado durante qualquer habilidade) botão de velocidade 2× nas animações longas e opção de pular a animação de habilidade já vista.
- [x] **Ritmo do turno:** (2026-12-06: o resultado do dado aparece quando ele para, 1,15 s em vez de 1,3 s; depois de uma caminhada simples a vez passa em 0,3 s em vez de 0,7 s, porque a freada já mostrou onde parou. A câmera já ia para o jogador enquanto o dado rola. `noticeMs` ficou como está: é tempo de leitura, ajustar vendo) tirar esperas mortas entre um evento e outro; sobrepor o que pode acontecer junto (o dado rolando enquanto a câmera já vai para o personagem).
- [x] **Som sincronizado:** (2026-12-06: os passos saem dos pés de quem corre, no mesmo compasso da poeira da corrida, e não mais um por casa; os atrasos do trovão do Ímpeto, da chuva de flechas, das falas e da assinatura das cartas acompanham a velocidade 2×/pular) passos, impacto e magia no quadro exato da animação; um som atrasado faz parecer travado mesmo a 60 FPS.
- [x] **Pequenos impactos:** (2026-12-06: golpes fortes param a cena inteira por 55 a 80 ms, `scene/timeWarp.ts`; a tremida da câmera saiu para `camera/shake.ts`. No degrau leve a tremida cai pela metade e não há hit-stop; com "reduzir movimento" no sistema, nenhum dos dois) tremida curta de câmera, pausa de poucos milissegundos no golpe (hit-stop) e partículas no impacto deixam as ações com peso.
- [x] **Telas de carregamento vivas:** (2026-11-19: dicas dos personagens da partida e das regras, trocando a cada 4,5 s, `hud/loadingTips.ts`) dica ou animação enquanto carrega, para a espera não parecer travamento.

## Falta (anotado em 2026-11-19)

- **Medir no PC do Daniel** com o F9, depois de colocar o Chrome em "Alto desempenho" no Windows: FPS parado e correndo, pior quadro, degrau de qualidade, e se o número de shaders sobe no meio da partida.
- ~~**Atlas de faces nos outros mapas**~~ (feito em 22/11, conferido na tela em 08/12).
- ~~**Transparências** (item 5)~~: revisado em 08/12, sem piscada vista; ficou como está.
- ~~**Carregamento em etapas, texturas KTX2 e piscina de partículas**~~ (07/12, ver acima).
- **Sensação de jogo (feita em 2026-12-06, falta ver na tela):** 2× e pular já vista, hit-stop, passos pelos pés e ritmo do turno. Falta ajustar vendo: `noticeMs` (1,3 s de leitura dos avisos), a força do hit-stop e o volume dos passos. ~~A "Partida rápida" ainda corta a revelação da carta (`drawRevealMs`) sem acelerar a animação CSS dela.~~ Feito em 11/12/2026: a carta revelada leva a própria duração (`CardDrawView.durationMs`, vinda do `drawRevealMs`) e o `DrawOverlay` passa para a animação pela variável CSS `--draw-ms`.

## Levantamento de 12/12 (realismo e performance)

Já feito nesta rodada: fio do encanto com buffer fixo (antes recriava o buffer da GPU a cada quadro), água do Auric em alfa pré-multiplicado com sombra e montada desde o início, cores HDR nos efeitos aditivos da Afrodite, espectro do Vazio sem recalcular o esqueleto inteiro a cada osso.

Próximos, em ordem de ganho:

- [x] Luzes pontuais dos efeitos: (18/12) só restavam duas na partida. A do farol da chegada virou um brilho pintado na laje. A do fogo do inferno (`RealmAtmosphere`) ficou: apagada, ainda é calculada em todo pixel, mas tirá-la muda a cara do inferno e precisa ser visto na tela.
- [x] Peças da masmorra e do deserto em lote (`shared/pieceBatches.ts`, 18/12): um `BatchedMesh` por material. Contado com os kits reais, no mapa inteiro: masmorra de 186 desenhos para 1, deserto de 293 para 16, mesmos triângulos (a passada de sombra cai na mesma proporção).
- [x] Alagamento como máscara de pedra molhada (escurece e brilha a laje) em volta das poças. (13/12)
- [x] Mato da ilha menos artificial: arbustos e flores remalhados no Blender (`scripts/blender/decimate.py`), flores com versão leve de longe, arbustos verde-oliva com sombra na raiz (`rootShade` no vento), grama em tufos. (13/12)
- [x] Chão entre o mato: (18/12, falta ver na tela) verdes mais quentes e manchas de terra com a foto de terra por baixo (`soilAt` em `island/ground.ts`).
- [x] Sombras dos bonecos com LOD: (18/12) a mais de 40 unidades da câmera fica só a sombra de contato (`token/shadowLod.ts`).
- ~~Discos de sombra no chão instanciados~~: descartado em 18/12. Pouparia no máximo 7 desenhos e teria de repetir a regra de quem está escondido, com risco de entregar o Guardião invisível.
- [x] Pontos do dado: (18/12) de 21 malhas para 2, juntadas numa geometria só por cor.
- [x] Cordas das pontes em um desenho só. (18/12)
- ~~Etiquetas `Html` trocadas por sprites~~: revisado em 18/12. Só restam a da casa sob o mouse e a do muro do Tenzai, nenhuma fixa na tela.
- [ ] Um `useFrame` por sistema em vez de um por objeto (partículas, fios, corações).
- [ ] Aquecer (compilar) os efeitos que montam tarde, como já é com a água.
- [x] Anel do boneco suave: (18/12) as bordas somem pelo alfa dos vértices (`token/ringGeometry.ts`).
- ~~`soleLift` medido no build~~: medido em 18/12, custa de 4 a 8 ms por modelo, uma vez no carregamento. Não compensa.
- [x] Rig compartilhado em `shared/three/rig.ts`; os ossos do espectro ficaram em `zarek/wraithBones.ts`. (18/12)
