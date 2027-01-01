# Banco de ideias

Ideias que ainda não viraram decisão. Quando uma for aprovada, mova para o plano ou para a ficha do personagem.
Marque a origem quando vier de fora (ex.: _Gemini_).

## Céu (o reino está "sem graça")

Hoje há só 4 bênçãos fixas e 3 relíquias, sem decisões. Candidatas:

- **Altar de Oferenda:** paga uma carta ou energia e escolhe 1 de 3 bênçãos.
- **Fonte dos Desejos:** escolhe 1 de 3 cartas.
- **Escada de Jacó:** sai do céu mais cedo, mas mais à frente.
- **Sino Celestial:** revela as armadilhas escondidas.
- **Juízo Divino:** o oponente marcado sofre a próxima armadilha em dobro.
- **Balança:** a recompensa cresce quanto mais atrás o jogador estiver.
- **Dado Dourado:** a próxima rolagem é 4–6.
- **Oráculo:** vê a rolagem e aceita ou rola de novo.
- **Nuvem:** pula para uma casa do céu à escolha.
- **Anjo da Guarda:** um companheiro absorve o próximo dano.

## Personagens

- **Alquimista:** muitas vezes não tem carta para transmutar. Opções: ingredientes da mão OU do descarte; 2 de energia como ingrediente; "Pedra Filosofal" (uma armadilha à frente vira bênção).
- **Coringa:** mais apostas e o seletor de 3 apostas aleatórias (hoje só existe o Roubo de Cartas).
- ~~**Necromante:** na Ressurreição, as cartas sobem do chão em fogo verde-azulado.~~ _Feito em 24/12/2026 (`necromancer/RisenCards.tsx`), falta ver na tela._
- **Fada / Inverno Eterno:**
  - O Bjorn ganha vantagem no gelo?
  - A onda de gelo pega primeiro quem está atrás (favorece o líder). Isso é intencional?
  - Mostrar o progresso na interface ("❄ 7/12").
- **Seraphiel:** perde a Coroa Seráfica se cair de outro jeito? (hoje a Queda sempre dá a coroa infernal).
- **Fada:** flocos de neve saindo do cetro até as armadilhas (falta o clipe de cast "mão para frente").
- **Tenzai (ex-Zéfiro):** o kit dos 4 elementos está feito (ver `regras.md` §13). Falta: modelo novo no Meshy, intro dobrando os quatro elementos antes de pousar, clipes de dobra de água/ar, as runas no corpo acendendo na Convergência e a arte pintada das 5 cartas.
- **Falas de habilidade** para todos (ex.: Kage gritando "Amaterasu"). Testar o ElevenLabs. Arquivos em `public/audio/voices/<id>/<id>-<fala>.mp3`.
- **Coroas na cabeça:** por enquanto só os anjos usam coroa.

## Visual

- **Caminhos do céu e do inferno:** refeitos em código em 2026-12-18 (curvas, platô de lava, passeio de mármore). Falta o teste na tela; se ainda faltar vida, trocar arcos, templo e costelas por modelos do Meshy/Tripo.
- Uma cadeira por personagem (a fada, o Seraphiel e o Anjo Caído já têm a sua).
- **Tabuleiro como mapa:** trocar o tabuleiro quadrado por uma paisagem (estilo mapa), para não ficar um tabuleiro no meio do nada. Depois de terminar as cadeiras e os elementos dos habitats.

- **Tom do jogo mais sombrio (Daniel, 2026-10-29):** o mapa e a sombra do Vazio estão com cara "fofa/infantil". O Vazio vagando parece uma sombrinha fofa; deveria ser algo escuro e ameaçador (trocar por um modelo do Meshy, sem forma feita em código). O mapa em geral também deveria ser mais escuro e sombrio. **Mapa: feito em 2026-10-29** (noite nublada e fria, cores escuras, sem figurantes, navios, golfinhos, pássaros, bandeiras, flores, cogumelos e plantações). **Falta:** o modelo do Vazio.

- **Mapa vivo e dragão com coluna procedural (Daniel, 2026-11-16):** a lista completa, item por item, está em `docs/mapa-vivo.md`.

- **Modo luta com os personagens do Battle Dice (Daniel, 2026-11-16):** jogo de luta 2.5D nosso (no estilo dos jogos de luta de navegador que o Daniel jogava, mas com personagens, arte e cenários próprios). Os modelos 3D vistos de lado, e os golpes vêm das animações prontas do Meshy. Depois do MVP e das cartas armadilha; pode ser projeto à parte ou um modo dentro do Battle Dice (ex.: duelo quando dois caem na mesma casa).
  - **Fase 1, local:** dois jogadores no mesmo teclado ou controle, mais um bot de treino. De 4 a 6 personagens (os com mais animações), 2 ou 3 cenários dos habitats.
  - **Controles (por jogador):** `K` pula (duas vezes = pulo duplo), `L` arranca correndo, `J` soco (repetido = combo), `U`/`I`/`O` especiais, `P` transformação. Variações por comando: `↓ + U`, `→ → + U` (correndo + especial) etc. dão versões diferentes do especial.
  - **Especiais tirados das habilidades do tabuleiro:** a muralha do Tenzai bloqueia projéteis, a chuva de flechas da Arqueira cobre uma área, o Vazio do Zarek puxa o adversário. A transformação vira a forma máxima (Convergência do Tenzai, Ápice do Vazio do Zarek, Seraphiel caído).
  - **Barras:** vida, e energia que enche batendo e apanhando. O especial final e a transformação gastam energia.
  - **Sensação:** caixas de acerto por quadro, micropausa no impacto, empurrão no golpe e tremida de câmera. Ajustar jogando muito.
  - **Fase 2, online:** exige rollback (netcode de jogo de luta), bem mais difícil que o online por turnos. Aproveitar o backend FastAPI.

## Pendências do Daniel (22/11)

- ~~**Tela de carregamento sem graça:** e a barra enche e volta pro zero várias vezes, então não dá para saber se está acabando. Uma barra só, do começo ao fim, e algo mais vivo na tela (dicas já existem; arte, personagem animado, tabuleiro se montando).~~ _Feito em 11/12/2026:_ o `useProgress` do drei conta cada lote de arquivos do zero, e a cortina provisória (antes do tabuleiro existir) dava lugar a outra que recomeçava. Agora uma barra só (`ui/hud/curtainProgress.ts`, com testes): segue os contadores acumulados do carregador desde que a cortina subiu, rasteja sozinha entre lotes e enquanto os shaders compilam, nunca volta, para em 95% e só chega a 100% quando a cortina sobe; a cortina seguinte continua de onde a anterior parou. Em cima, um dado em CSS girando devagar sobre um brilho que pulsa. Falta ver na tela.
- ~~**Música:** hoje é um crepitar de fogueira, mas quase não há fogueira no mapa. Trocar por algo mais místico e sombrio.~~ _Feito em 24/12/2026: música lenta e sombria (`audio/score.ts`), e o crepitar só toca na masmorra e na terra devastada. Falta o Daniel ouvir._
- ~~**Ciclo do mundo:** amanhecer, dia, entardecer e noite passando ao longo da partida, e às vezes chuva (como no Minecraft). A névoa já muda de lugar sozinha; o próximo passo é o céu e a luz mudarem também.~~ _Feito em 29/11/2026 (ver `mapa-vivo.md`)._

## Problemas para resolver

- ~~**Casa pequena com 3 ou 4 personagens:**~~ _Feito em 08/12/2026:_ quando alguém está sentado numa casa dividida, todos ficam numa fileira atravessada na estrada, a 1,9 de distância (a largura de um trono), indo até a beira; com 5 ou mais, o espaço e os tronos diminuem juntos (`crowdChairScale` em `shared/board/boardLayout.ts`). Visto no navegador com 3 sentados e 1 em pé.

## Modos e longo prazo

- **Hot-seat local** de 3–4 jogadores (a engine já aceita N jogadores; falta a interface).
- **Multiplayer online**: feito em 18/12/2026 ([backend](../backend/README.md)). Falta publicar na AWS.
- **Níveis do Organizador (decidido em 19/12/2026):** hoje o nível do Daniel abre coisas para todos. Já feito para personagens (Alva no 5, Seraphiel no 10). **Decidido em 24/12/2026:** com o login pelo Organizador, cada pessoa desbloqueia com o **próprio** nível (lado do jogo pronto; falta o do Organizador). Depois: itens visuais e, mais provável, **monstros e cartas armadilha**.
- **Organizador:** coleção de cartas e deck builder com moedas, roletas e carta diária, compartilhado com o projeto Yu-Gi-Oh. Ele alimenta os `decks` do `createGame`.
- **Decks por personagem.**
- **App de celular para o modo festa (2026-11-19):** um app próprio no lugar da página no navegador. Evita que o modo escuro do navegador escureça as cores (como no Samsung Internet) e permite vibração, tela sempre acesa e entrar na sala sem digitar o endereço. Dá para começar como PWA (página instalável) e depois empacotar com Capacitor ou React Native.
- **Visão do projeto:** "Yu-Gi-Oh com RPG e tabuleiro".

## Pós-MVP (pedidos de 2026-10-26)

- **Mais perto do Yu-Gi-Oh** no estilo de jogo.
- ~~**Até 8 jogadores** por partida.~~ Feito em 02/11/2026.
- ~~**Ampulheta de 1 minuto por jogada:**~~ Feito em 02/11/2026 (60 s por vez, 3 pausas, pode desligar na nova partida).
  - só desce enquanto **nada está acontecendo** (o jogador pensando). Para durante rolagens, movimentos e ativações de cartas;
  - passou de 1 minuto, o jogador **perde a vez automaticamente**;
  - cada jogador pode **pausar a partida 2 a 3 vezes** no máximo.
- **Cartas armadilha** (estilo Yu-Gi-Oh):
  - colocadas **viradas para baixo**; só quem jogou sabe qual é, o oponente vê que existe uma carta mas não o que ela faz;
  - ficam num **slot de armadilhas dentro do próprio mapa**, um por jogador, ao lado de onde as cartas dele são exibidas (separado da mão), com **limite próprio**;
  - exemplo: **Efeito Reverso**, o que o oponente tacar em você volta contra ele;
  - começar com poucas cartas armadilha.
- **Cartas mágicas** viradas para cima (depois das cartas armadilha).
- **Invocação de monstros.**

## Organizador libera coisas no jogo (Daniel, 19/12/2026)

- **Personagens trancados** (os primeiros: Seraphiel no nível 10 e Unidade Alva no 5): alguns só abrem para quem avança no Organizador. O mesmo vale para outras partes do jogo.
- **Conta para jogar online:** registra a pessoa e guarda o histórico.
- **Registro das partidas:** log de cada uma. Melhores momentos ficaram de fora por enquanto (Daniel, 19/12/2026).
- ~~**Tela de campeão:** quem venceu na frente e os outros atrás, cada um com o seu personagem.~~ Feito em 19/12/2026; falta a animação de vitória.

## Times: dupla ou trio (Daniel, 25/12/2026)

- Jogar em **dupla ou trio**, formando times: deixa a partida mais estratégica.
- **Sem fogo amigo:** o que um faz de ruim não afeta o parceiro. Exceção em aberto: jogadas estratégicas (mover um parceiro encantado, por exemplo); Daniel acha que não vale a pena.
- **Cartas para aliados**, que só existem quando há times na partida. Exemplo simples: "um amigo avança 3 casas".
- A definir antes de começar: como o time vence (um chega ou todos chegam), a ordem das vezes e quem conta como oponente em cada habilidade.

## Pódio com emoção e emotes (Daniel, 25/12/2026)

- _(feito em 25/12)_ **Animações no pódio** (feitas no Blender): o primeiro lugar pula de alegria, o segundo fica com cara de tristeza.
- _(feito em 25/12)_ **Emotes na partida:** alguns por personagem, para provocar os outros. Exemplo: a Afrodite manda alguém para o Inferno e, enquanto a pessoa olha para ela, manda um beijinho.

## Roleta diária (Daniel, 31/12/2026)

Uma roleta que cada jogador gira uma vez por dia e ganha alguma coisa: um traje, um acessório, um emote. Depende do inventário de trajes por personagem, que vem antes. O sorteio precisa ser do servidor, para não dar para girar de novo limpando o navegador.

## Ficou em aberto das listas antigas (apagadas em 31/12/2026)

- **Filme da tela de carregamento** (`public/videos/charge`): o Daniel acha o atual abaixo do nível e sente falta de som. Direção dele (25/12): gerar em pedaços com IA e juntar num vídeo só, com trilha; ele começou os clipes no Gemini.
- **Conjuração em código** para quem não tem gesto de carta: braço à frente, leve inclinação e brilho na mão.
- **Profundidade de campo nas entradas do menu**; pés nas ladeiras e capa/cabelo com física leve estão em [mapa-vivo.md](mapa-vivo.md).
- **`game/` como pacote** (npm workspace com tsconfig sem DOM e testes próprios): deixar por último, porque mexe em todos os imports.
