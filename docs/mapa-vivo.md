# Mapa vivo: tudo o que levantamos (2026-11-16)

Lista para priorizar depois. A ideia é executar com vários agentes ao mesmo tempo, então cada item é pequeno e independente: um item = uma tarefa. O tom continua **sombrio** (em 29/10 tiramos figurantes, navios, golfinhos, pássaros e bandeiras por parecerem "fofos").

Regras para tudo daqui (ver `docs/otimizacao.md`):
- repetido = instanciado, em blocos que o Three possa descartar fora da câmera;
- movimento no shader (vértice) sempre que der, e não em `useFrame` por objeto;
- recorte (`alphaTest`) em vez de transparência;
- nada de `visible=false` para o que surge no meio da partida;
- cada efeito com versão "baixo" (menos quantidade) ligada à qualidade escolhida.

Marque `[x]` quando fizer.

## 1. Vento
*Feito em 2026-11-22: `environment/shared/wind.ts` (um shader compartilhado: onda, rajada e personagens abrindo a grama), aplicado à grama, arbustos, flores, árvores mortas e pinheiros. O trovão do relâmpago ainda não tem som.*
- [x] Onda de vento num shader compartilhado (uniform de tempo + direção), reutilizado por todas as plantas.
- [x] Grama balançando (mais no topo, nada na raiz).
- [x] Flores sombrias balançando.
- [x] Arbustos balançando de leve.
- [x] Copas dos pinheiros balançando (só a parte de cima).
- [x] Rajadas: uma faixa de vento mais forte que atravessa o mapa de tempos em tempos, como uma onda na grama.
- [x] Folhas e pétalas soltas levadas pela rajada (poucas partículas). *(2026-12-07: `island/GustLeaves.tsx`, 70 folhas (22 no "baixo") que correm dentro da faixa de rajada perto de onde a câmera olha; recortadas, sem transparência.)*

## 2. Grama (ver a seção "Grama menos genérica" abaixo)
*Feito em 2026-11-22: `island/GrassTufts.tsx` virou lâminas (7 por tufo, 3 no "baixo"), da raiz escura à ponta clara, tom por lâmina. Falta LOD por distância e densidade por região.*
- [x] Lâminas de grama instanciadas no lugar dos tufos atuais.
- [x] Cor da raiz escura até a ponta mais clara, variando por região (musgo, palha, prado).
- [x] Densidade por mapa: muita no prado, rala na terra, nenhuma na estrada, na areia e na neve. *(2026-12-07: prado com tufos mais cheios, grama comum em manchas com chão nu entre elas; `island/clusters.ts`.)*
- [x] Blocos (chunks) com descarte fora da câmera.
- [x] Menos lâminas longe da câmera (LOD), sumindo aos poucos na distância. *(2026-12-07: `thinFar` em `wind.ts`: de 22 a 70 unidades as lâminas encolhem até a raiz, uma parte por vez, até sobrar 30%.)*
- [x] Grama que se abre e amassa onde os personagens pisam e passam.
- [x] Algumas flores pequenas e capim alto misturados nas bordas. *(2026-12-07: capim alto onde o verde encontra barranco, casa, rocha ou areia; flores em tons apagados nessas bordas e em manchas do prado, `island/WildFlowers.tsx`, uma chamada.)*

## 3. Névoa e atmosfera
- [x] Névoa rasteira se arrastando sobre a grama (faixas, não um véu uniforme).
- [x] Névoa mais densa nos vales e sobre o rio. *(2026-12-07: mapa 64×64 das baixadas e do riacho (`island/mistPockets.ts`) lido pela névoa baixa da pós-produção; a trilha fica limpa.)*
- [x] Vaga-lumes (poucos) perto dos postes, das flores sombrias e da mata, num único sistema de partículas.
- [x] Brasas subindo perto de fogueiras e tochas. *(2026-12-07: `shared/Embers.tsx`, uma chamada para todas as chamas da masmorra e da terra devastada. A ilha não tem fogueira acesa: as do kit ficaram fora.)*
- [x] Neve ou cinza fina caindo (já há partículas de reino: revisar para combinar). *(2026-12-07: `shared/FallingFlakes.tsx`: neve sobre os picos da ilha e cinza na terra devastada (no lugar das faíscas paradas); no inferno a neve vira cinza e cai mais rápido, no céu some.)*

## 4. Céu e luz
- [x] Nuvens passando na frente da lua.
- [x] Luz do mapa escurecendo e clareando junto com as nuvens.
- [x] Relâmpago distante de vez em quando, que clareia o mapa por um instante (com trovão abafado depois).
- [x] Sombras das nuvens deslizando pelo chão (no chão, na estrada e nas lajes; mais fortes de dia).
- [x] **Ciclo do mundo (2026-11-29):** um dia inteiro a cada 12 min de partida, começando às 20h30, com pancadas de chuva (`environment/world/`). De dia a lua vira sol, e estrelas, vaga-lumes e lampiões somem. Na chuva caem gotas, o chão fica molhado e mais escuro e brilhante, as poças de luz dos postes crescem e toca o som da chuva com pingos. Para testar: com o F9 aberto, `[` e `]` mudam a hora e `R` liga ou desliga a chuva.
- [x] **Rodada realista (2026-11-30), a conferir na tela:**
  - **Atmosfera na pós-produção (`scene/atmosphere/`):** sombras de nuvem que valem para tudo, inclusive personagens, névoa baixa nos vales e sobre a água (mais densa de noite, de madrugada e depois da chuva) e névoa de distância que brilha na direção do sol. No F9, `A` liga e desliga.
  - **Poças:** aparecem conforme o chão encharca e somem quando seca, no chão, na estrada e nas lajes, com anéis de pingo enquanto chove (`shared/puddles.ts`).
  - **Encardido:** o chão escurece no pé de rochas, árvores, postes e bancos, e em volta das lajes (`shared/groundContact.ts`).
  - **Lajes:** relevo de foto de rocha, manchas e musgo, todos em coordenadas do mundo, para nenhuma laje ficar igual à outra (`shared/stoneWear.ts`).
  - **Luz do céu:** o céu vira mapa de ambiente, reconstruído a cada 1,5 s quando as cores mudam (`realm/SkyLight.tsx`). As luzes de preenchimento ficaram com 60% da força.
  - **Cor de cinema:** curva suave, sombras frias, altas luzes quentes e grão de filme. No F9, `C` liga e desliga.
  - **Mar:** ondas Gerstner que acalmam no raso, a profundidade tirada do terreno (`island/seabed.ts`), areia vista pelo raso, espuma de arrebentação, espuma na linha d'água e nas cristas, e reflexo escuro da ilha perto da costa.
  - **Grama:** 10 fios por tufo, alguns mais altos, manchas de palha seca e fios mortos misturados.
- [x] **Segunda rodada realista (2026-11-30), a conferir na tela:**
  - **Nuvens no céu:** usam o mesmo campo das sombras no chão e são iluminadas pela hora: brancas de dia, douradas e rosadas no pôr do sol, escuras de noite e cinza na chuva.
  - **Luz na névoa:** a névoa brilha para o lado do sol e nas brechas das nuvens.
  - **Desfoque de movimento:** só da câmera. No F9, `B`.
  - **Olho se adaptando:** a exposição ajusta só parte do caminho. No F9, `E`.
  - **Translucidez:** folhas e grama brilham contra a luz.
  - **Chuva:** personagens, rochas e vegetação ficam escuros e brilhosos, com filetes de água escorrendo.
  - **Cor da luz pela hora:** amanhecer rosado, hora dourada e meio-dia branco.
  - **No ar:** poeira e pólen de dia, bandos de pássaros sobre o mar e borrifo nas pedras da costa.
  - **Inércia do corpo:** inclina na arrancada, joga para trás na freada e tomba nas curvas.
  - **Não feito:** física de cabelo e capa (os rigs do Meshy não têm esses ossos) e IK de pé (as figuras pisam sempre em lajes planas).
- [x] **Terceira rodada realista (2026-11-30), a conferir na tela:** pegadas úmidas no chão molhado, anel de espuma onde a onda quebra, neblina de madrugada sobre o mar, relâmpago que move a luz e as sombras, arco-íris depois da chuva, fumaça que se curva com o vento, folhas tremulando nas rajadas, respiração e balanço de peso parado, sombra suave sob cada figura e desfoque leve e permanente ao longe. Também corrigido: a atmosfera e o desfoque de movimento não recebiam a câmera e sugavam a tela. Fica de fora a ondulação de alguém entrando na água, porque as figuras não pisam na água.

## 5. Água
- [x] Espuma onde o rio bate nas pedras. *(2026-12-07: pedras no riacho (`riverStones`), desenhadas junto com as rochas; colar de espuma e esteira rio abaixo no shader do mar, `ocean/waterFeatures.ts`.)*
- [x] Espuma nas pilastras das pontes. *(2026-12-07: as pontes ganharam pilares até o leito, desenhados com os postes, sem chamada nova.)*
- [x] Reflexo tremido da luz dos postes na água. *(2026-12-07: até 10 postes perto do riacho, refletidos pelas ondinhas; apagam de dia junto com os postes.)*
- [x] Reflexo da lua no rio, além do mar. *(2026-12-07: um brilho mais largo e quebrado que o caminho do mar, mais forte nas faixas da correnteza.)*
- [x] Respingo e ondas em anel quando algo cai ou pula na água (já existe no dragão: reaproveitar). *(2026-12-07: `splashWater(x, z, tamanho)` em `shared/waterSplash.ts`, anéis e gotas numa chamada cada; usado pelos dois dragões, pronto para efeitos que caiam na água.)*

## 6. Fauna sombria
- [ ] Corvos pousados que levantam voo quando um personagem passa perto. *Feito em parte (2026-11-19): pousados na beira da estrada, olham em volta, bicam, grasnam e saltitam. Para voar falta um modelo de corvo de asas abertas (o atual tem as asas presas ao corpo no esqueleto).*
- [x] Morcegos rondando as montanhas (`island/Fauna.tsx`, asas animadas pelos ossos).
- [x] Olhos brilhando na mata escura, que somem quando a câmera chega perto. *(2026-12-07: `island/WoodEyes.tsx`, 14 pares entre os pinheiros, só de noite, piscando; somem a menos de ~9 da câmera.)*
- [x] Dragão com coluna procedural (abaixo).

### Dragão com coluna procedural
*Resolvido de outro jeito (2026-11-22): o Leviatã novo (Tidewyrm) já veio com esqueleto; a cauda de 12 ossos e o pescoço ondulam por código (`island/leviathan.ts`).*
- [ ] No build, gerar ~12 ossos em fila ao longo do corpo do modelo do Meshy e pintar cada vértice no osso mais próximo (pesos suaves entre dois ossos).
- [ ] No jogo, a cabeça segue a trajetória e cada osso segue o da frente com atraso (o corpo serpenteia).
- [ ] Onda passando pelo corpo enquanto nada; cauda chicoteando no salto.
- [ ] Mergulho de cabeça e saída de cabeça, com respingo nos dois.

## 7. O mapa reage aos personagens
- [ ] **Coveiro da armadilha (próximo, pedido em 2026-11-19):** quem cai na armadilha de espinhos da ilha é levado de volta por um coveiro sombrio com um carrinho de mão (modelos do Meshy: *gravedigger* + *wheelbarrow*). A armadilha (`SpikeTrap.tsx`) já sobe quando alguém pisa.
- [x] Poeira levantando no passo de quem corre. *(2026-11-29: `RunDust`, menos com chão molhado.)*
- [x] Grama amassando por onde passam (some aos poucos). *(2026-11-29: até 24 pontos pisados, a grama se levanta em 7 s; `wind.ts`.)*
- [x] Folhas voando quando alguém passa correndo. *(2026-11-29: só na ilha e com o chão seco; `RunDust`.)*
- [x] Postes piscando quando uma habilidade sombria é usada. *(2026-11-29: Vazio, espectros, Queda, Arrasto, maldição, cemitério, EMP, corrupção; `lampFlicker.ts`.)*
- [ ] Pegadas na areia e na neve. *(Adiado: os bonecos andam sobre as lajes, não na areia.)*
- [x] Água espirrando ao atravessar as pontes molhadas (chuva, se um dia houver). *(2026-11-29: com o chão molhado, a poeira dos passos vira respingo.)*

## 8. Variedade (contra a repetição)
- [ ] Mais modelos de árvores pequenas, pedras e troncos (Meshy), como o Daniel já pediu.
- [x] Cada cópia com tamanho, rotação e tom de cor um pouco diferentes (cor por instância). *(2026-11-29: `shared/variation.ts` nos arbustos e pedras espalhados.)*
- [x] Agrupar em "manchas" naturais (moitas juntas, clareiras vazias) em vez de espalhar por igual. *(2026-12-07: `clump` em `island/clusters.ts`, com semente própria.)*
- [x] Troncos caídos, cogumelos sombrios e raízes expostas na mata. *(2026-12-07: troncos, cogumelos que brilham e pedras com musgo ao pé de metade dos pinheiros longe da trilha, com os modelos Meshy que já existiam. Falta: raízes expostas, que precisam de modelo.)*

## 9. Animação dos personagens (técnicas que comentamos)
- [ ] IK nos pés: o pé encontra o chão nas ladeiras e degraus em vez de atravessar.
- [ ] Física secundária: capa, cabelo, cauda e asas balançando por simulação leve.
- [x] **Transição sem corte seco (2026-11-29):** a troca de clipe começa do peso que cada um tem no momento (`core/clipBlend.ts`). Antes, trocar no meio de uma transição dava um tranco. As pernas da corrida também desaceleram junto com o boneco quando ele freia, para o pé não deslizar. Ainda não há clipe de andar para misturar com a corrida.
- [x] **Impacto ao levar golpe (2026-11-29):** congela por uma fração de segundo, pisca branco, é jogado para trás e volta balançando como mola. No chão sai uma onda, poeira e um clarão no peito. Quem solta um golpe grande (Supernova, Combustão, Julgamento...) também congela no impacto. A tabela de força de cada efeito fica em `token/impact.ts`.

## 10. Superfícies e luz (o lado "realista")
- [x] Materiais com relevo (normal map) nas pedras, na estrada e nas lajes, para a luz desenhar textura. *(2026-12-07: as lajes já tinham; estrada, pisos da masmorra e da terra devastada e as rochas usam a própria textura como relevo.)*
- [x] Chão com textura em mais de uma escala (detalhe de perto, manchas de longe). *(2026-11-29: fotos de grama, areia e terra com relevo, duas escalas.)*
- [x] Oclusão de ambiente: escurecer onde as coisas encostam no chão (base das pedras, árvores e postes), pintada no chão para não pesar. *(Ilha desde 30/11; 2026-12-07: também na masmorra e na terra devastada, `shared/floorMaps.ts`.)*
- [x] Luz rebatida falsa: um leve tom quente no chão perto dos postes e das fogueiras (a poça já existe; revisar). *(2026-12-07: revisado; a masmorra e a terra devastada ganharam poças de luz quente tremendo em volta das tochas e fogueiras.)*

## 11. Pós-processamento (realismo, como os shaders do Minecraft)
Já existem bloom, vinheta e tone mapping (`scene/PostEffects.tsx`). Cada item novo fica ligado à qualidade gráfica e desliga no "baixo". Medir no F9 antes e depois.
- [x] **Sombra de contato (N8AO, 2026-11-29):** escurece onde as coisas encostam no chão. Só nos dois degraus de qualidade mais altos (meia resolução no segundo). F9 + `O` liga e desliga para comparar o FPS.
- [x] **Tone mapping AgX** no lugar do ACES (2026-11-29): cores mais naturais. F9 + `T` alterna entre os dois; falta o Daniel escolher.
- [x] **Raios de luz** do sol e da lua (2026-11-29): saem do disco no céu e as montanhas e árvores cortam os raios. Na chuva o disco escurece e os raios quase somem. Só nos dois degraus mais altos. F9 + `G` liga e desliga.
- [x] **Sombras suaves** (2026-11-29): a borda da sombra é desfocada pelo próprio filtro do three.js (mais macia sob a lua e na chuva, mais firme no sol do meio-dia). Não é PCSS de verdade (a sombra não fica mais dura perto do pé), mas não custa quase nada.
- [x] **Profundidade de campo nos close-ups** (2026-11-29): o fundo desfoca só quando a câmera chega mais perto que o "Perto" (efeitos, vitória, holofote). Só no degrau mais alto. F9 + `F` liga e desliga.
- [ ] **Profundidade de campo nas intros** do menu: o palco do menu não tem pós-processamento; precisaria de um só para ele.

## Grama menos genérica

Hoje a grama são tufos escuros espetados, todos iguais. A técnica usada em jogos como Ghost of Tsushima, numa versão leve:

1. **Lâminas, não tufos:** cada lâmina é uma tira fina e curva de 3 a 5 vértices. Desenhamos dezenas de milhares numa só chamada (instanciadas).
2. **Tudo no shader:** a curva, o balanço do vento e a cor (raiz escura → ponta clara, variando por região) são calculados na placa de vídeo, sem custo para o JavaScript.
3. **Densidade por mapa:** a mesma função do terreno (`groundAt`) diz quanto de grama vai em cada ponto. Muita no prado, rala na terra batida, nenhuma na estrada.
4. **Perto denso, longe ralo:** o mapa é dividido em blocos. Os perto da câmera têm muitas lâminas, os longe têm poucas, e os fora da tela nem são desenhados. O chão já tem a cor da grama por baixo, então o longe continua parecendo gramado.
5. **Interação:** a posição dos personagens vai para o shader, e as lâminas perto deles se inclinam para fora.
6. **Qualidade:** no "baixo", um quarto das lâminas e sem interação.

Para conferir antes de fazer: medir o custo com ~50 mil lâminas no "alto" (`__battleDiceGl.info`) e garantir que não piora o lag já anotado.
