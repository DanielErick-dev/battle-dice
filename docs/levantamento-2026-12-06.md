# Levantamento geral (06/12/2026)

Feito por cinco agentes (navegador, desempenho no código, assets e bundle, organização do código, jogo e UX) mais uma revisão de código das rodadas 4 a 11. Serve de checklist: `[x]` = feito nesta sessão.

Ponto de restauração antes de tudo: `git log refs/backup/2026-12-06-start` (a árvore inteira de antes, inclusive os arquivos novos).

## Balanceamento (2000 partidas de 4, esperado 25%)

Auric 58,0 · Bjorn 48,2 · Alquimista 43,8 · Monge 42,8 · Tenzai 39,9 · Fada 39,1 · Akane 39,0 · Kage 22,7 · Vinicius 17,4 · Seraphiel 15,2 · Zarek 15,1 · Escriba 14,7 · Cronos 14,2 · Guardião 13,1 · Bruxa 12,6 · Têmis 12,5 · Coringa 9,9 · Arqueira 9,2 · Alva 8,9 · Encantadora 7,9 · Necromante 6,5.

**Depois do conserto do bot (mesma amostra):** Auric 58,5 · Bjorn 48,7 · Alquimista 43,3 · Fada 42,4 · Monge 40,8 · Tenzai 37,6 · Akane 33,4 · **Zarek 22,3** · **Arqueira 21,7** · Kage 20,6 · Seraphiel 16,3 · Têmis 14,8 · **Coringa 14,8** · Guardião 14,1 · Vinicius 13,4 · **Necromante 10,9** · Escriba 10,7 · Bruxa 9,0 · Cronos 9,0 · Encantadora 6,6 · Alva 6,4. A tabela agora mostra usos da habilidade por partida (Têmis e Vinicius ficam em 0 porque são reativos/passivos).

**Leitura:** é uma corrida, então vence quem soma movimento ou segura os outros. Quem atrapalha um rival ajuda os outros dois.
- **Auric:** casas alagadas permanentes, surfe por trecho alagado e pedágio (+1 energia e +1 carga por rival encharcado) encurtam o ciclo dele toda rodada. Alavancas: a carga do pedágio, a permanência da água, o surfe.
- **Bjorn:** Indomável dura 3 turnos e recarrega em 2, então fica imune ~60% do tempo, e o atropelo está sempre ligado.
- **Parte dos fracos é o bot, não o kit** (veja "Bot").

## Bugs

**Achado no navegador (o mais grave):** quadrados escuros na câmera de tabuleiro, nos três mapas, e manchas brancas estouradas. As faíscas (`Sparkles` do drei) dividem por zero quando o ponto vira 1 pixel; o NaN se espalha pelo bloom. Provável causa das "piscadas" da ilha.
- [x] `features/shared/three/Sparkles.tsx` protege a divisão; os 30 usos passaram para ele.
- [x] Neblina distante cobria a ilha inteira de cinza na câmera de tabuleiro: agora começa depois do ponto para onde a câmera olha.
- [x] Nome do bot: "Tenzai · bot" (o log mostrava "J4 (Tenzai (bot))").
- [x] Nomes dos jogadores se sobrepõem quando todos estão na mesma casa (agora empilham na tela).
- [x] Andaimes e vigas da terra devastada aparecem brancos e chapados: as peças vinham sem normais e só a primeira parte (material) de cada uma era desenhada (`bakedParts`). Conferir na tela.

- [x] Sombra de contato fica no chão quando a figura some (arrastada pro inferno do Seraphiel) (`effects/footsteps.tsx`).
- [x] Pegadas aparecem debaixo de quem levita (Bruxa, Tenzai na Convergência) (`token/Footprints.tsx`).
- [x] Degrau 1 de qualidade: o AO "metade" roda em resolução cheia (`PostEffects.tsx`).
- [x] Adaptação de olho usa alvo Float: em placas sem `EXT_color_buffer_float` não funciona e enche o console (`atmosphere/ExposureEffect.ts`).
- [x] Material de pedra compartilhado recebe o shader molhado no lugar (`island/Furniture.tsx`).
- [x] Textura vaza cada vez que o habitat do Tenzai abre (`windPeak/Waterfall.tsx`).
- Voz do Bjorn aponta para um mp3 que não existe: **de propósito**, enquanto a gravação não chega ele ruge com o som sintetizado.

## Bot (`game/domain/bots/simpleBot.ts`)

Tenta escolhas numa ordem fixa e fica com a primeira aceita; a escolha vazia quase sempre ganha.
- [x] Necromante nunca ressuscita (não manda `cardUids`).
- [x] Arqueira sempre mira armadilhas, nunca o líder.
- [x] Zarek nunca solta o Vazio (`placeVoid`/`seize`).
- [x] Coringa nunca usa a "fortuna".
- [x] Kage sempre escolhe armadura; Tenzai sempre o dado de fogo.
- [x] Simulação mostra quantas vezes cada habilidade foi usada (teria pegado o Necromante na hora).

## Desempenho

Medição de referência (Daniel, 22/11, degrau 0, RTX 3050): 40 FPS, 281 desenhos, 3,1 milhões de triângulos, 111 shaders.

**Pós-processamento**
- DoF nunca fica ocioso: **de propósito**, o desfoque leve permanente no degrau 0 foi pedido pelo Daniel (rodada 11).
- [x] Raios de luz rodam com o sol/lua fora da tela.
- [x] Atmosfera: ~19 ruídos por pixel. Agora as oitavas são um uniform (`atmosphereOctaves`: 4, 4, 3, 2 nos degraus), sem recompilar.
- Efeitos montam/desmontam ao trocar de degrau: **fica**, recompila só o pós-processamento e o monitor trava após 6 trocas; mexer sem GPU real é arriscado. Antes: (recompila tudo); mudar o multisampling recria o compositor.

**Cena**
- [x] Céu (SkyLight) troca a textura de ambiente a cada ~1,5 s, o que força todo material a recalcular o programa.
- [x] Figuras e corvos com esqueleto nunca são descartados fora da tela (`frustumCulled=false`), e desenham sombra.
- [x] Pinheiros em alta até 30 unidades; o `shrub-low` tem a mesma geometria do `shrub` (o LOD não economiza nada).
- [x] Bancos: agora um desenho instanciado para todos (`Benches`).
- [x] Plantas que brilham (cogumelos, flores) não projetam mais sombra; troncos e pedras continuam.
- [x] ~200 desenhos só das lajes do caminho: na ilha viraram uma malha só (`PathSlabs`); a casa erguida ou acesa sai dela por uma máscara (`slabMask`) e é desenhada pelo próprio `TileMesh`. Câmera de tabuleiro: ~820 → ~630 desenhos.
- [x] A cena inteira re-renderiza a cada passo da caminhada (nenhum `memo` em `match/scene`).
- Vagalumes de dia e poeira de noite desenhados com opacidade 0: fica assim, escondê-los faria o shader compilar no meio da partida na virada do dia.
- [x] Grama, chuva, névoa e partículas agora ficam esparsas também no degrau automático mais barato (`sparseScenery`); a sombra já descia pela suavidade.

- [x] Geometria encaixada dos props (`useFittedProp`) era copiada por instância (cada baú, ampulheta, arbusto): agora uma cópia por modelo, compartilhada (`characters/core/sharedDerived.ts`); a tampa do baú também.

- [x] Personagens baixados duas vezes por partida (`SceneWarmup`); asas baixadas para quem não usa.
- [x] `BoardScene` dividido (casas, figuras, camada de efeitos); ruído GLSL num gerador só (`shared/three/glslNoise.ts`).

**Download e memória**
- [x] Menu baixa os 25 habitats (~18 MB) qualquer que seja o personagem na tela.
- [x] Partida baixa ~7,7 MB de props de personagens que não estão na partida; os bichos da ilha baixam também nos outros mapas.
- [x] Duas texturas emissivas 2048² quase vazias (cidadela, círculo ritual): ~42 MB de memória de vídeo à toa.
- [x] Geometria pesada: cadeiras 16–30 mil → ~7 mil (as com muita costura de UV ficam em 13–29 mil), torii 110 mil → 55 mil, conferidos lado a lado sem diferença visível. A coroa do caído (46 mil) e a cidadela (79 mil) ficam: o simplificador normal para nas costuras e o "sloppy" embaralha o UV da coroa (as folhas prateadas somem).
- [ ] Texturas KTX2 (corta 4–8× a memória de vídeo): **precisa do Daniel**: o conversor (`toktx`, do KTX-Software da Khronos) não está no apt e instalar pede senha de sudo; depois, cada ponto que carrega GLB precisa registrar o `KTX2Loader` (um wrapper do `useGLTF`).
- O pipeline de GLB já é bom: meshopt, malhas quantizadas, webp, nada acima de 2048, nenhum asset sem uso.
- JS da partida: ~890 KB gzip.

## Organização do código

- [x] Um só ruído GLSL compartilhado (`shared/three/glslNoise.ts`: as 5 novas com prefixo e semente própria, as 5 antigas em `GLSL_NOISE`).
- [x] Um só módulo de matemática (`characters/shared/easing.ts`, com `smoothstepBetween`) (`smoothstep` 5×, `easeOut` 4× + 14 inline, `clamp` 2×, hash 2D 3×).
- [x] Dividir arquivos que incharam: `BoardScene` 384 → 233, `Island` 278 → 224, `PlayerToken` 335 → 296 (`bodyPose.ts` testado), `cardText` 537 → 79, `CardHand` 467 → 271, `MatchScreen` 416 → 148 (`screen/MatchTable.tsx`), `MatchSetupScreen` 374 → 221, `Fauna` 293 → 11 (`Bats`, `Crows`, `crowPerch`), `Furniture` 286 → 116. Telas conferidas no navegador.
- [x] Testes que faltam (palette novo; moonCover/shadowRadius já tinham; groundContact precisa de canvas, fica): `world/palette.ts`, `shared/groundContact.ts`, `sky/weather.ts` (`strikeSeed`, `moonCover`), `shadowRadius`.
- [x] Código morto (removidos os exports realmente sem uso e `kit/GrassTufts.tsx`; `leva` já tinha saído): 43 exports sem uso, `kit/GrassTufts.tsx`; `leva` nas dependências sem uso.
- [x] Comentários de várias linhas: 47 encurtados para uma linha; os 17 `eslint-disable` já tinham motivo.
- [x] `island/presence.ts` era uma variável global mutável: virou `AmongTreesContext`.
- [x] READMEs e `refatoracao-status.md` desatualizados (pastas novas: `atmosphere/`, `world/`, `party/`, `codex/`).

## Jogo e UX (para um MVP profissional)

**Rápidos**
- [x] Partida solo: assentos 2+ já como bot.
- [x] Esconder "Habilidades carregadas" (modo de teste) fora do desenvolvimento.
- [x] Página de erro (`app/error.tsx`, `not-found.tsx`) e aviso de navegador sem WebGL.
- [x] Teclado: Espaço rola o dado, Esc fecha.
- [x] Salvar e continuar partida (o estado já é JSON com o sorteio dentro).
- [x] Volume de som e música: dois controles deslizantes em Configurações (`busVolume` em `audioEngine.ts`).
- [x] Texto: reticências e maiúsculas iguais em todo lugar.

**Grandes (decisão do Daniel)**
- Tutorial ou primeira partida guiada; tela "Como jogar" com glossário das casas.
- Ícones de status explicados por toque (hoje só `title=`, invisível no celular e na TV).
- "Cartas" e "Loja" ("Em breve") na tela inicial.
- Bot com um passo de previsão (a lógica por personagem já começou: ver "Bot" acima).
- Multiplayer: bots e relógio do turno ainda rodam no navegador; motor do jogo ainda não é pacote; `backend/` não existe.
- Música nova e tela de carregamento (a barra enche várias vezes).
