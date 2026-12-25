# Levantamento 11/12/2026: o que dá para fazer sem o Daniel

Foco do dia: animações, cartas e habitats. Enquanto o Daniel cuida do kit da Encantadora, estes itens não dependem de decisão nem de teste visual dele. Quando o resultado é visual, eu confiro no navegador.

Legenda: ⬜ a fazer · 🔄 em andamento · ✅ feito

## 1. Animações (código, sem clipes novos)
- ⬜ **Conjuração genérica em código** para quem não tem clipe de cast (Encantadora, Cronos, Coringa, Necromante, Arqueira): braço à frente, inclinação e brilho na mão, tocados ao jogar carta ou usar habilidade.
- ✅ (já feito em 29/11, `token/impact.ts`) **Reação a golpe:** recuo e tremida do boneco ao ser empurrado ou ao cair numa armadilha (hoje só o efeito aparece).
- ✅ (24/12, no pódio, movendo o corpo inteiro e não os ossos; falta ver na tela) **Comemoração e derrota** no fim da partida, montadas com os ossos (pulo e braços para cima; cabeça baixa).
- ⬜ **Física secundária leve** (capa, cabelo, cauda), item do `mapa-vivo.md`.
- ⬜ **IK nos pés** nas ladeiras e degraus (`mapa-vivo.md`).
- ⬜ **Coluna procedural do Leviatã/dragão** (ossos gerados no build, corpo serpenteando, mergulho com respingo; `mapa-vivo.md`).
- ✅ (24/12, falta ver na tela) **Ressurreição do Necromante:** cartas subindo do chão em fogo verde-azulado (`ideias.md`).

## 2. Cartas
- ✅ **Moldura e verso das cartas sem arte pintada:** *11/12: cena arcana em SVG atrás do desenho (fumaça, raios de luz, círculo de runas, volume e contorno), nome em Cinzel, moldura dourada na arte. Ver todas em `/tmp-cartas` (rota provisória, apagar antes do commit).*
- ✅ **Animação de jogar carta** (agente, 11/12; o voo até o alvo não foi visto na tela): a carta voa da mão até o alvo no tabuleiro e se desfaz em partículas da cor do dono.
- ✅ **"Partida rápida" acelerando a revelação da carta** (agente, 11/12): a animação inteira segue `drawRevealMs`.
- ⬜ **Esqueleto técnico das exclusivas que faltam** (Bruxa, Monge, Arqueira, Coringa, Necromante, Cronos, Vinicius): pastas, tipos e lugar no baralho prontos, para quando o Daniel mandar as ideias. *As regras em si precisam dele.*

## 3. Habitats do menu
O do Coringa (`cardTable`) é todo feito em código. O da Encantadora agora é o santuário do Meshy (`crimsonSanctuary`, 2026-12-12). O da Bruxa (`witchHollow`, só o caldeirão é modelo) é quase todo em código, sem um palco do Meshy como os do Guardião, Seraphiel, Bjorn e Escriba.
- ⬜ Procurar nos Downloads modelos já baixados que sirvam e organizar em `battle-dice-personagens/<id>/props`.
- ⬜ Enquanto não chegam modelos: deixar mais ricos os palcos feitos em código, começando pelo da Encantadora, que vai ser refeita hoje.
- ✅ (24/12, `menu/stage/moteLooks.ts`; falta ver na tela) **Partículas por personagem** no lugar das que sobem iguais em todos os palcos (o Daniel não gostou de serem as mesmas para todo mundo): pétalas, cinzas, folhas, fagulhas.
- ⬜ **Profundidade de campo nas intros** do menu (`mapa-vivo.md`).

## 4. Pendências técnicas
- ✅ `frontend/AGENTS.md` foi para o gitignore e saiu do git.
- ✅ `refatoracao-status.md`: os scripts já estavam feitos (08/12).
- ✅ Travadas na primeira vez de um efeito: medido (ver `otimizacao.md` item 2). A grande vem da troca de nível de qualidade, não dos efeitos.
- ✅ Tela de carregamento (agente, 11/12; falta ver na tela): uma barra só, do começo ao fim, e algo vivo na tela (`ideias.md`).

## Precisa do Daniel (fora desta lista)
- Kit, cartas e trunfo da Encantadora: rascunho "Marionetista" em `encantadora-kit.md`, com 4 perguntas abertas no fim. Depois vêm as outras exclusivas.
- Modelos e clipes do Meshy (cast da Fada, modelo do Vazio, modelo do Tenzai, corvo de asas abertas, coveiro).
- Arte pintada das cartas, falas (créditos do ElevenLabs acabaram) e números de balanceamento.

## Revisão técnica (agentes, 11/12)
- ✅ Vozes (corrigido por agente, 11/12; falta ouvir na tela): Kage falando no fogo do Zarek, Bjorn no atropelo da Akane, voz da intro continuando ao trocar de personagem, falas sobrepostas, primeira fala atrasada (sem pré-carga), índice errado no relatório de NaN. Agora uma fala por vez, nenhuma ao pular, pré-carga quando a cortina sobe. Limite: falas de habilidade roubada (Guardião) não são pré-carregadas.
- ✅ Testes diretos para 12 módulos de regras que não tinham (agente, 11/12): 135 testes. Achou um bug, já corrigido: a casa de avanço parava uma casa antes quando uma fenda do Zarek abria no caminho (`stepsTo` em `board/paths.ts`).
- ✅ Daniel decidiu: o Arrastar ao Inferno sem ninguém ao alcance fica inativo (botão apagado, carga guardada). Antes ele quebrava as próximas 2 armadilhas.
- ❓ Para o Daniel: `regras.md` diz que o Vazio pode absorver "aparição" do Guardião, mas o código deixa as aparições de fora (para continuarem invisíveis). Qual vale?

## Para o Daniel ver amanhã (12/12)
- Responder as perguntas de `encantadora-kit.md`. Depois disso eu implemento.
- Responder a pergunta do Vazio e das aparições (acima).
- Testar na tela, porque nada disso foi visto em partida de verdade: cartas no estilo RPG, a cortina de carregamento com o dado, as vozes, a carta voando até o alvo (com o personagem sentado, levitando e no celular) e o botão apagado do Arrastar ao Inferno.
- Pendências de commit: está tudo sem commit. Antes de commitar, apagar `frontend/src/app/tmp-cartas/`. As 4 verificações passaram (1707 testes).

## Encantadora (12/12): Meshy
Hoje ela só tem `idle` e `run`. Os arquivos vão para `Downloads/battle-dice-personagens/enchantress/` (clipes) e `props/` (rosa).

**Da biblioteca do Meshy (categoria Dancing, sem gastar prompt):** testar **Indoor Swing**, **Jazz Danc** e **Magic Genie** para a intro e o Baile. Como os clipes de levantar, conferir a altura do quadril depois de baixar.

**Por texto (Motion Prime), se a biblioteca não servir.** Curtos, um gesto só, com a duração:
1. Intro, 5 s: `A woman spins slowly with arms raised` (*Uma mulher gira devagar com os braços erguidos*)
2. Baile (cast no jogo), 3 s: `A woman pulls both hands toward her chest` (*Uma mulher puxa as duas mãos para o peito*): o gesto de puxar os fios
3. Encanto, 2 s: `A woman blows a kiss` (*Uma mulher manda um beijo*)
4. Grande Baile, 4 s: `A woman twirls hands like a puppeteer` (*Uma mulher gira as mãos como uma marionetista*)

**Os fios ficam no código**, não no clipe: linhas vermelhas finas saindo dos dedos dela até a rosa na cabeça de cada encantado, puxadas no momento do Baile.

**Props (texto para 3D):**
- Rosa: `A single red rose with a short stem, low poly` (*Uma rosa vermelha com caule curto, low poly*). Ela vai na cabeça de cada encantado e na carta.
- Opcional, cadeira: ela ainda usa `roseThrone`; se quiser trocar, `A crimson velvet throne with rose vines` (*Um trono de veludo carmesim com ramos de rosas*).
