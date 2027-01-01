# Regras do Battle Dice

O livro de regras completo: como a partida funciona, o que cada casa, carta e proteção faz, e a ficha de cada um dos 21 personagens.

Tudo aqui foi conferido no código das regras (`frontend/src/game/domain/`, revisado em novembro de 2026). Se o código mudar, este arquivo precisa mudar junto. Quando um texto da tela e o código discordarem, **vale o código**, e a divergência deve ser corrigida.

## Sumário

1. [Visão geral](#1-visão-geral)
2. [O tabuleiro](#2-o-tabuleiro)
3. [Cartas](#3-cartas)
4. [Proteções e a regra do BLOQUEADO](#4-proteções-e-a-regra-do-bloqueado)
5. [Personagens](#5-personagens)
6. [Glossário](#6-glossário)

---

## 1. Visão geral

### Objetivo

Todos começam na casa **1** (INÍCIO). Vence quem chegar primeiro à última casa (CHEGADA). Não é preciso tirar o número exato: quem passaria da chegada para nela. A partida acaba na hora, seja qual for o movimento que te levou até lá (dado, carta, avanço, a neve da Fada).

Uma partida local tem de **1 a 8 jogadores**, e o mesmo personagem pode ser escolhido mais de uma vez. Jogando sozinho, várias habilidades mudam de comportamento (cada ficha diz como).

### Vez, turno e rodada

- **Sua vez** é o momento em que você joga.
- **Rodada** (que o jogo também chama de **turno**) é uma volta completa da mesa: todo mundo joga uma vez.

As durações e cargas são contadas nas **suas** vezes: um efeito "por 3 rodadas" desconta 1 a cada vez sua que termina, e a carga da habilidade sobe 1 a cada vez sua que começa. Como cada um joga uma vez por rodada, dá no mesmo, com duas exceções:

- **Vez extra** (casa de vez extra, Apoteose, Engrenagem do Tempo sem alvo) conta como mais uma vez sua: carrega, dá energia e desconta durações.
- **Vez extra + vez perdida:** se você ainda tinha uma vez extra e, nesta jogada, ficou preso (perde a vez, neve, gelo), a vez extra **é gasta como a primeira vez perdida** e a vez passa para o próximo.
- **Preso antes de rolar:** se uma carta ou habilidade te leva para um perde a vez, neve ou gelo antes da rolagem, a sua vez **acaba na hora**, sem rolar o dado.
- **Vez perdida** (perde a vez, neve, correntes, Engrenagem do Tempo) não conta para nada: não carrega a habilidade, não dá energia e não desconta armadura, bênçãos nem o seu fogo negro. Tudo fica congelado até você voltar a jogar.

> Exemplo: "fica pronta em 3 turnos" quer dizer "na sua 3ª vez de jogar". "Armadura por 3 rodadas, contando esta" quer dizer a vez em que você a ergueu e as duas seguintes.

### O que você faz na sua vez

Antes de rolar o dado, em qualquer ordem e quantas vezes as regras deixarem:

1. **Jogar cartas**: **1 carta por vez** (o Coração Emprestado da Afrodite não conta).
2. **Usar a habilidade**, se estiver carregada. Usar a habilidade não encerra a vez.
3. **Fundir cartas** (3 cópias iguais viram 1 carta fundida, ver [Fusão](#fusão)). Fundir é grátis e não conta como a carta da vez.
4. **Sacrificar energia**: pague **5** de energia e compre **1** carta do seu baralho (o descarte é reembaralhado se ele acabar). Pode repetir enquanto tiver energia; não dá com a mão cheia nem sem nenhuma carta no baralho e no descarte.
5. **Passar uma carta para um colega de time**, só em partidas de time: ver [Times](#times-duplas-e-trios).

Por fim você **rola o dado**: anda, resolve a casa onde parou e a vez passa. **Rolar é o que encerra a vez.** Jogar uma carta ou usar a habilidade nunca encerra.

Algumas escolhas pausam o jogo até serem respondidas: descartar com a mão cheia, decidir se o Vazio do Zarek engole a armadilha, a escolha de Seraphiel no céu, a escolha das cartas da Pilhagem.

### Ampulheta e pausas

- Cada vez tem uma **ampulheta de 60 segundos**. Ela só corre enquanto o jogador está **pensando**: para durante rolagens, movimentos, efeitos e escolhas pendentes (descarte, Vazio, graça…).
- Se a areia acaba, o jogador **perde a vez** na hora, como se tivesse parado onde está (perde também um "jogue de novo" já ganho no turno).
- Cada jogador pode **pausar a partida 3 vezes**. A pausa congela a ampulheta até alguém clicar em "Continuar".
- A ampulheta pode ser desligada na tela de nova partida (opção "Ampulheta").
- **Online**, o tempo de cada um só começa quando o tabuleiro apareceu na tela dele. Uma tela que não carrega em 5 minutos perde a vez.

### Desistir

- A bandeira no alto da partida serve para desistir, **a qualquer momento**, mesmo na vez do outro.
- **Só um oponente** (ou só bots contra você): a partida acaba na hora. Vence o oponente que estiver mais na frente.
- **Online com 3 ou mais pessoas**: a partida segue, com um bot no lugar de quem saiu, e quem saiu não volta mais para ela.
- Na mesma tela, com 3 ou mais pessoas, não há como desistir: basta sair.

> no código: comandos `forfeitTurn` e `giveUp` (`handlers/turnCommands.ts`); a contagem e as pausas ficam na tela (`features/match/ui/hud/Hourglass.tsx`)

### O dado

- Um dado comum de **6** faces.
- Cartas de **lançamento** mudam o jeito de rolar (2 dados somados, 2 dados ficando com o maior, valor escolhido). Só uma pode esperar a rolagem de cada vez.
- Cartas de **bônus** somam casas e se acumulam entre si e com uma carta de lançamento (combo).
- Ordem do cálculo: dado (ou dados) → **+** bônus de cartas, Asas Celestiais, coroa de Seraphiel e Ímpeto do Akane → **×** Fúria Adormecida, se estiver em uso → **÷ 2**, arredondando para baixo, se quem rola estiver pegando fogo → **× 2** se o Dado de Combustão do Tenzai explodir.
- Todo efeito de carta no dado vale para a **próxima rolagem** e fica esperando até ela acontecer, mesmo que você perca vezes no caminho.

### Energia

| Regra           | Valor                                                                 |
| --------------- | --------------------------------------------------------------------- |
| Energia inicial | **1**                                                                 |
| Máximo          | **10**                                                                |
| Ganho natural   | **+1 a cada 2 vezes suas** (vezes extras contam; vezes perdidas, não) |

Energia paga as cartas. Também vem de casas de energia (+2), da Fonte de Luz (+1 por vez), da Erva Curativa e de alguns personagens. Ela se perde em armadilhas de dreno (−2), na maldição de dreno, no fogo negro, nos selos, nas aparições e no fogo escarlate do Akane (que também impede qualquer ganho enquanto queima).

### Carga da habilidade

- Cada personagem tem **uma** habilidade. A carga sobe **+1 no começo de cada vez sua**. Quando chega ao ciclo da habilidade, ela fica **pronta** e espera, sem acumular além disso, até você usá-la.
- Usar esvazia a carga, que recomeça do zero.
- A carga é segredo: os oponentes não veem quanto falta nem são avisados quando ela fica pronta. Só você e a sua dupla veem.
- A sua primeira vez já conta: uma habilidade de ciclo 3 fica pronta na sua **3ª vez** de jogar.
- Atalhos: a **casa de habilidade** dá +1 de carga; a **Inspiração Divina** carrega em dobro; a carta **Ascensão** deixa a habilidade pronta na hora (e, se a carga encher de novo na mesma vez, dá para usar outra vez).
- Três habilidades seguram a carga depois de usadas (Indomável, Engrenagem do Tempo e Zona de Incêndio; ver as fichas). Mesmo assim, a casa de habilidade sempre carrega.

| Ciclo | Habilidades                                                                                                                                                                                                           |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **2** | Fúria Indomável (só carrega depois que acaba)                                                                                                                                                                         |
| **3** | Bênção do Serafim, Aposta do Coringa                                                                                                                                                                                  |
| **4** | O Vazio (mais +1 por armadilha disparada, destruída ou presa), Veredito Silencioso (reativo, carga secreta), Roubo de Face, Domínio Abissal                                                                           |
| **5** | Fúria Adormecida, Chuva de Flechas, Erguer os Mortos, Contrato Envenenado, Florescimento Feérico, Zona de Incêndio, Pulso Eletromagnético, Domínio dos 4 Elementos, Baile Carmesim (mais +1 por rolagem de encantado) |
| **6** | Despertar Ocular                                                                                                                                                                                                      |
| **7** | Arrastar ao Inferno, Engrenagem do Tempo                                                                                                                                                                              |
| **8** | Grande Inversão                                                                                                                                                                                                       |

> no código: `abilities/charge.ts` (ciclos), `abilities/basic.ts`, `core/turn.ts` (fim da vez), `handlers/turnCommands.ts` (rolagem), `core/energy.ts` (energia)

---

## 2. O tabuleiro

### Movimento

- **Andar** (dado, Passo do Vento, casa de avanço) é ir casa por casa para a frente. A casa onde você **para** tem efeito. Passar por cima normalmente não faz nada, mas aparições, o atropelo do Bjorn e as flechas da Arqueira olham o caminho inteiro.
- **Quem anda esbarra; quem é levado, não.** Andar é dado, passo de carta, surfe do Auric, laço e brisa do Tenzai e o dado de quem está no Vazio. Quem anda para no que aparece primeiro no caminho. Na mesma casa, a ordem é: **muralha, cristal, sapo, chão**. No surfe, no laço, na brisa e no Vazio a pessoa para uma casa antes do obstáculo; no dado e nas cartas ela bate no cristal ou entra no sapo (da muralha, sempre fica uma casa antes).
- **Ser empurrado** é voltar casa por casa, mas a casa onde você cai **não tem efeito**.
- **Destinos não encadeiam.** O destino de um portal, de uma armadilha ou de um avanço nunca dispara outro efeito.
- Teleportes (Troca de Destinos, ser arrastado ao inferno) também não ativam a casa de chegada. O Portal Místico é a exceção: ele atravessa o portal de chegada.
- **Uma prisão por vez.** Dentro de um sapo ou do Vazio, a pessoa está **fora do tabuleiro**: não anda (nem por laço, brisa ou Passo de Brasa), não é alvo de ninguém, e a neve e as correntes que a seguravam ficam para trás.
- **Só vale o que está por cima.** Fogo, neve ou gelo, selo e marca do Vazio cobrem a casa: o que está embaixo não existe enquanto isso, nem para cartas que procuram armadilha ou portal.

### Tipos de casa

| Casa                         | O que faz                                                                                                                                                      |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Início / Chegada**         | Sempre lisas. Chegar à última vence.                                                                                                                           |
| **Portal**                   | Leva você para a frente, até o destino dele. No Torneio, os portais abrem um **reino** (céu ou inferno, ver abaixo), menos os **portais de atalho**.           |
| **Portal de atalho**         | Só no Torneio, **4** deles a partir da casa 30: te teleporta direto de **18 a 22 casas** para a frente, até o portal de saída (uma casa lisa). Não abre reino. |
| **Armadilha**                | Manda você de volta para a casa de destino. Algumas são **amaldiçoadas**: também descartam 1 carta aleatória da mão ou drenam **2** de energia.                |
| **Avanço**                   | Você anda até o destino, casa por casa. As aparições do caminho atacam, mas a casa de chegada não faz nada.                                                    |
| **Vez extra**                | Você joga de novo.                                                                                                                                             |
| **Perde a vez**              | Você perde a próxima vez.                                                                                                                                      |
| **Carta**                    | Você compra 1 carta do seu baralho.                                                                                                                            |
| **Energia**                  | **+2** de energia (até o máximo).                                                                                                                              |
| **Habilidade**               | **+1** de carga. Funciona até quando a carga está segurada (Indomável, Engrenagem do Tempo, Zona de Incêndio).                                                 |
| **Armadilha escondida**      | Parece uma casa lisa (ver abaixo).                                                                                                                             |
| **Maldição** (só no inferno) | Descarta 1 carta aleatória ou drena **2** de energia, sem mandar você de volta.                                                                                |
| **Bênção** (só no céu)       | Uma das quatro bênçãos do céu (ver abaixo).                                                                                                                    |
| **Relíquia** (só no céu)     | Você recebe aquela carta divina (uma cópia nova a cada vez).                                                                                                   |

#### Armadilhas escondidas

- Ficam em **zonas de armadilhas**, trechos do caminho principal com casas que parecem lisas. Ninguém sabe em qual casa elas estão.
- Quem **para** numa delas volta **5** casas e a armadilha se revela. Logo depois ela **muda de lugar** para outra casa livre da mesma zona, então decorar onde ela estava não adianta.
- Passar por cima não ativa.
- O Escudo Arcano bloqueia o efeito, mas a armadilha muda de lugar mesmo assim. Já o Susanoo da Kage Rubra **não** a impede: é um espinho que sobe do chão.

### Modos de jogo

#### Treino (20 casas)

Uma partida curta para aprender:

| Casa   | Efeito                             |
| ------ | ---------------------------------- |
| 3, 12  | Carta                              |
| 4, 16  | Energia (+2)                       |
| 5      | Portal do **inferno** (sai na 10)  |
| 8      | Armadilha → 6, drena energia       |
| 9 a 14 | Zona com **1** armadilha escondida |
| 15     | Portal do **céu** (sai na 19)      |
| 18     | Armadilha → 17, descarta carta     |

#### Torneio do Poder (200 casas)

Uma jornada longa, gerada por um sorteio de semente fixa: **o tabuleiro é igual para todo mundo, sempre**. Contagem real das casas:

| Tipo                           | Quantidade                                                                                             |
| ------------------------------ | ------------------------------------------------------------------------------------------------------ |
| Portais                        | **12**, que alternam inferno e céu (6 + 6). Nenhum antes da casa 25.                                   |
| Armadilhas                     | **13** (6 descartam carta, 4 drenam energia, 3 só mandam de volta), cada uma recuando de 5 a 18 casas  |
| Avanços                        | **12** (de 2 a 5 casas)                                                                                |
| Cartas                         | **27**, mais concentradas do meio para o fim (16 da casa 100 em diante), para a mão não secar no final |
| Energia                        | **16**                                                                                                 |
| Habilidade                     | **7**                                                                                                  |
| Vez extra                      | **7**                                                                                                  |
| Perde a vez                    | **6**                                                                                                  |
| Zonas de armadilhas escondidas | **3** zonas de 10 casas (45–54, 95–104, 145–154), com **2** armadilhas cada                            |

Os portais saltam de 8 a 20 casas para a frente. Toda casa de destino (de portal, armadilha ou avanço) é lisa.

### Times: duplas e trios

- De 2 a 4 duplas, ou 2 trios (até 8 jogadores). As vezes **se alternam entre os times**: A, B, A, B.
- **Vence o time de quem chegar primeiro**: um só na chegada basta.
- **Não há fogo amigo.** Colega não é oponente: não pode ser mirado por ataques, e os perigos que você deixa no chão (fogo, neve, fendas, selos, aparições) não pegam nele. O Bjorn também não o atropela. Na neve de uma Fada colega, a casa boa de baixo continua dando o que tem; a ruim, não.
- **Exceção:** o que um **rival** desvia ou força pode acertar um colega de quem atacou: o Escudo do Amor, a dança da Afrodite e o Espasmo do Escriba.
- **Segredos são do time:** colegas veem os selos, as armadilhas das sombras, a brisa e os disfarces um do outro. A mão continua só de cada um.
- **Desistir** só encerra a partida quando não sobra nenhum colega jogando; aí vence o time do rival mais bem colocado.
- **Passar uma carta:** na sua vez, antes de rolar, pague **1** de energia e entregue **1** carta da sua mão a um colega. É **uma por vez** e não conta como a carta da vez. Não dá se a mão dele estiver cheia (8), nem com um pergaminho do Escriba. Uma carta exclusiva só vai para um colega com o mesmo personagem. Os rivais veem que uma carta passou, mas não qual.
- A Alquimista não pega cartas do cemitério de um colega, e o Zarek não absorve o feitiço dele.
- No ranking online, partidas em que as contas estão todas no mesmo time (contra bots) são treino e não contam.

Só em partidas de time, 3 cartas a mais entram no baralho comum: **Empurrão Amigo** (um aliado avança 3 casas e a casa onde ele para tem efeito; vez extra se perde), **Fôlego Compartilhado** (+3 de energia e uma vez perdida de volta para um aliado) e **Grito de Guerra** (+3 na próxima rolagem de todo o time).

> no código: `core/teams.ts`, `cards/allies.ts`, `cards/gift.ts`; no servidor, `modules/rooms/teams.py`

### Reinos: céu e inferno

Um portal de reino não te teleporta direto. Ele abre um **corredor de 18 casas** fora do caminho principal:

- Ao parar no portal, você vai para a **1ª casa do corredor**, que não tem efeito nessa chegada. Dali em diante você anda pelo corredor com o dado, normalmente.
- **Existe um só inferno e um só céu por tabuleiro.** Todos os portais do inferno dão no **mesmo** corredor, e dois jogadores que entraram por portais diferentes andam pelas mesmas casas.
- **Cada um sai pelo próprio portal.** Ao passar da última casa do corredor, você volta ao caminho principal no destino do portal **por onde entrou**. Empurrado para trás da 1ª casa, você volta para a casa desse portal.
- **O reino é isolado do tabuleiro.** Quem está num reino não pode mirar em quem está no caminho principal (nem o contrário), e só alcança quem está no mesmo reino. Num reino diferente, o oponente nem aparece como alvo.

#### O inferno: só tira (menos uma casa)

17 das 18 casas fazem mal: maldições (descarte ou dreno de **2**), **perde a vez** e armadilhas que recuam de **2 a 4** casas dentro do corredor (algumas também amaldiçoadas). O padrão gira conforme o número do portal, então o inferno de cada tabuleiro é um pouco diferente. O Escudo Arcano bloqueia as armadilhas do inferno, mas não as maldições.

A casa que sobra, entre a 6ª e a 11ª (depende do número do portal), dá a carta **Dívida do Inferno**, uma cópia nova a cada vez (jogando sozinho, sem ninguém para mirar, dá uma compra comum).

##### A Dívida do Inferno

1. O jogo anota, em ordem, cada casa do inferno que te fez **perder uma carta**, **perder energia** (2) ou **perder a vez**. Vale mesmo que você não tivesse nada para perder ali. Recuar numa armadilha não entra na conta, só a maldição dela. O que uma proteção barrou também não entra.
2. Depois de sair, jogue a carta num oponente (3 de energia). A conta inteira passa para a alma dele, e a sua zera. Enquanto a carta não é jogada, a conta continua somando a cada ida ao inferno.
3. No **fim de cada turno dele**, ele paga **um** castigo, na mesma ordem em que você sofreu. As vezes que ele passa sem jogar não contam.
4. Sem carta ou sem energia para pagar, ele **recua 2 casas**, e a casa onde para não tem efeito. Aquele castigo conta como pago.

- **Ao mirar**, valem as proteções de sempre: Armadura, Susanoo, Égide, Indomável e Convergência barram, e quem está encantado não atinge a Afrodite. A carta é gasta. O Veredito da Têmis marca quem jogou, com a conta em dobro.
- **Depois de marcada, nada protege:** a marca está na alma. Escudo, Susanoo ou Erva Curativa usados depois não param a cobrança.
- Marcar quem já está marcado soma os novos castigos no fim da fila.

#### O céu: só dá

As 18 casas alternam as **quatro bênçãos** e as **três relíquias** (ver [Relíquias do céu](#relíquias-do-céu)). Toda casa vale a pena: nenhuma te leva para longe das outras.

**Bênçãos do céu** (duram **3 rodadas**; as de Seraphiel, **6**):

| Bênção                | Efeito                                                                                 |
| --------------------- | -------------------------------------------------------------------------------------- |
| **Asas Celestiais**   | **+2** casas em cada rolagem                                                           |
| **Auréola Sagrada**   | Armadilhas (escondidas também) e maldições não te atingem. "Perde a vez" ainda atinge. |
| **Inspiração Divina** | A habilidade carrega em dobro (+2 por vez)                                             |
| **Fonte de Luz**      | **+1** de energia no começo de cada vez sua                                            |

- **Enquanto você está no céu, as bênçãos esperam**: não funcionam e não se gastam. Elas começam a valer, e a contar, quando você volta ao caminho.
- A vez em que você recebe a bênção não desconta.
- Bênçãos iguais **somam rodadas** num só contador: duas Fontes de Luz de 3 viram uma de 6. O efeito não dobra (Asas seguem +2 por rolagem).

> no código: `board/` (`board.ts`, `generator.ts`, `realms.ts`, `blessings.ts`, `hiddenTraps.ts`, `traps.ts`, `landing.ts`)

### Ordem das coisas ao parar numa casa

Para quem quer o detalhe exato, nesta ordem:

1. **Enquanto anda**: o atropelo do Bjorn, o Ímpeto do Akane e as aparições do Guardião das Sombras agem casa por casa.
2. **Ao parar**:
   1. A casa tem a **Kage Rubra com Susanoo**? Você é jogado **1** casa para trás e nada mais acontece.
   2. Se _você_ é a Kage com Susanoo, empurra quem está na casa **1** para a frente.
   3. **É a Morwen numa casa ruim?** Sob a Lua Carmesim, nada acontece; com o Boneco de Vodu na mão, o jogo pergunta quem sofre.
   4. Seraphiel pisando no inferno **cai** (vira o Anjo Caído). No ombro do **Colosso**, o Necromante ignora tudo de ruim daqui para baixo.
   5. **Fogo negro** ou **fogo escarlate** na casa: só o fogo age.
   6. **Neve da Fada** ou **gelo do Inverno Eterno** na casa: só a neve age (o gelo é a mesma neve). Para um colega dela, a casa boa de baixo age.
   7. **Selo** na casa: o selo quebra e nada mais acontece (quem o escreveu, seus colegas e os protegidos ficam com a casa de baixo).
   8. **Marca do Vazio** na casa: só ela age (nunca contra o Zarek nem contra protegidos).
   9. **Ameaça** (armadilha, escondida, maldição) ou **perde a vez**. A fenda do próprio Zarek não o atinge, a armadura barra a fenda de um rival, e o Vinicius capina a armadilha antes de tudo. Quem protege, nesta ordem: Anjo Caído no inferno, Indomável, Susanoo (não contra a escondida), Auréola (não contra perde a vez), o Vazio do Zarek (ele escolhe; também engole o perde a vez), Escudo Arcano (só armadilhas).
   10. Senão, o efeito normal da casa (portal, bênção, carta…).
3. **Depois**: as armadilhas presas por flechas que você atravessou voltam a funcionar.

---

## 3. Cartas

### Básico

| Regra          | Valor                                                                                                                                                                                                                              |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mão inicial    | **6** cartas                                                                                                                                                                                                                       |
| Limite da mão  | **8** cartas                                                                                                                                                                                                                       |
| Cartas por vez | **1**; fundir e o Coração Emprestado não contam                                                                                                                                                                                    |
| Baralho padrão | **26** cartas com oponentes, **20** sozinho (cartas que miram oponentes ficam de fora), mais as **exclusivas** do personagem, se ele já as tiver, e as [cartas de nível](#cartas-de-nível) que a pessoa já abriu (1 cópia de cada) |

**Custo por raridade** (algumas cartas têm custo próprio):

| Raridade | Nível | Custo | Cópias no baralho |
| -------- | ----- | ----- | ----------------- |
| Comum    | 1     | 1     | 3                 |
| Incomum  | 2     | 2     | 2                 |
| Rara     | 3     | 2     | 2                 |
| Épica    | 4     | 3     | 1                 |
| Lendária | 5     | 4     | 1                 |

### Baralho, descarte e mão cheia

- Cartas jogadas ou descartadas vão para a **pilha de descarte**. Quando o baralho acaba, o descarte é embaralhado e vira o novo baralho. Se os dois estão vazios, você não compra nada.
- **Mão cheia (fila de descarte):** se uma carta chega com a mão cheia (8), o jogo pausa e você **escolhe uma** carta para descartar, entre as da mão e a que chegou. Se chegam várias de uma vez (Pergaminho, roubo), elas entram numa **fila** e cada uma pede o seu descarte, uma de cada vez. Nenhuma carta se perde sem você escolher.
- Exceção: cartas **criadas do nada** (Transmutação com mão pequena, jackpot da Aposta jogando sozinho) vão direto para o descarte se a mão estiver cheia, sem perguntar.

### Quando uma carta não pode ser jogada

- Você está **silenciado** (Selo do Silêncio).
- Falta energia.
- **Escudo Arcano** quando o escudo já está erguido.
- Uma carta de **lançamento** quando outra ainda espera a rolagem.
- **Portal Místico** sem portal à frente no caminho principal, ou com uma fera da Morwen barrando: a teia barra qualquer portal, o lobo barra os do céu e do inferno. O mesmo vale para o **Portal do Firmamento**.
- **Empurrão Amigo** com todos os aliados fora do tabuleiro (num sapo ou no Vazio).
- **Luz Celestial** com a energia cheia.
- **Ascensão** com a habilidade já pronta (ou sem habilidade).
- **Chamado do Abismo** num tabuleiro sem inferno.
- **Dívida do Inferno** dentro do inferno, ou sem nada anotado para cobrar.
- **Ampulheta Dourada** com uma vez extra já ganha (ela não soma).
- **Oração Veloz**, **Rito Sombrio** e **Fome do Vazio** com a habilidade já pronta.
- **Julgamento Final** em quem está na mesma casa que ela.
- **Estrela Cadente** sem oponente à frente ao alcance (no caminho principal).
- Uma **carta exclusiva** de outro personagem (roubada): só o dono a joga.
- **Fome do Vazio** com a habilidade já pronta; **Fenda Faminta** com o Vazio cheio ou sem armadilha à vista; **Eco do Vazio** com o Vazio vazio ou cheio.
- **Sangue Quente** sem Chamas Internas; **Supernova Escarlate** sem nenhum fogo.

### O catálogo

| Carta                   | Raridade      | Custo  | Efeito                                                                                                                                                                                                         |
| ----------------------- | ------------- | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Passo do Vento**      | Comum         | 1      | Avance **3** casas. A casa onde parar tem efeito. Sob o tempo invertido do Cronos, você recua 3 casas.                                                                                                         |
| **Erva Curativa**       | Comum         | 1      | **+6** de energia e cancela todas as vezes perdidas (inclusive neve e correntes). Também apaga o fogo do Akane em quem a joga.                                                                                 |
| **Amuleto da Sorte**    | Comum         | 2      | Bônus: **+4** na próxima rolagem.                                                                                                                                                                              |
| **Escudo Arcano**       | Incomum       | 2      | A próxima armadilha (escondida ou do inferno também) não tem efeito. Não bloqueia maldições.                                                                                                                   |
| **Pergaminho Antigo**   | Incomum       | 2      | Compre **2** cartas.                                                                                                                                                                                           |
| **Olho do Oráculo**     | Incomum       | 2      | Lançamento: role 2 dados e fique com o maior.                                                                                                                                                                  |
| **Rajada Arcana**       | Incomum       | 2      | Mira: empurre um oponente **7** casas para trás.                                                                                                                                                               |
| **Fúria Selvagem**      | Rara          | 2      | Lançamento: role 2 dados e some os dois.                                                                                                                                                                       |
| **Clarão Ofuscante**    | Rara          | 2      | Mira: o oponente perde a próxima vez.                                                                                                                                                                          |
| **Portal Místico**      | Épica         | 3      | Vá direto ao próximo portal do caminho principal e atravesse-o (dentro de um reino, conta a partir do portal por onde você entrou). Um portal coberto por fogo negro, neve ou gelo do Inverno é pulado.        |
| **Runa do Destino**     | Épica         | 3      | Lançamento: escolha o valor (1 a 6) da próxima rolagem.                                                                                                                                                        |
| **Despertar Ancestral** | Épica         | 3      | Bônus: **+3** nas próximas **2** rolagens.                                                                                                                                                                     |
| **Chamado do Abismo**   | Épica         | 3      | Mira: arraste ao inferno um oponente que esteja no caminho principal. Ele anda o inferno inteiro e sai na casa de onde foi tirado (é a carta do [Arrastar ao Inferno](#18b-anjo-caído-a-queda-de-seraphiel)).  |
| **Troca de Destinos**   | Lendária      | **10** | Mira: troque de lugar com um oponente do mesmo lugar. As casas de chegada não têm efeito.                                                                                                                      |
| **Luz Celestial**       | Relíquia      | **0**  | A energia enche até o máximo.                                                                                                                                                                                  |
| **Égide Celestial**     | Relíquia      | **2**  | Por **3** rodadas (contando esta), nada que os oponentes mirarem em você funciona (inclui o tempo do Cronos).                                                                                                  |
| **Ascensão**            | Relíquia      | **2**  | A habilidade fica pronta na hora.                                                                                                                                                                              |
| **Dívida do Inferno**   | Só no inferno | **3**  | Mira, e só fora do inferno: passa para a alma de um oponente tudo o que o inferno tirou de você (ver [Dívida do Inferno](#a-dívida-do-inferno)). Não é relíquia do céu: Seraphiel não a escolhe nem a duplica. |

O cancelamento das vezes perdidas (Erva Curativa, Elixir da Vida e Aurora Divina) quase nunca acontece, porque quem está preso não joga cartas. Por isso ele não aparece no texto dessas cartas.

Cartas de **mira** escolhem um oponente no mesmo lugar (caminho principal ou o mesmo reino). Mirar num oponente protegido gasta a carta: ver [BLOQUEADO](#a-regra-do-bloqueado).

### Cartas de nível

Entram no baralho comum (1 cópia de cada) só de quem já tem o nível no Organizador. Sem Organizador ligado, todo mundo tem. Numa partida no mesmo aparelho vale o nível de quem está logado; no online, o de cada um (os bots usam o do dono da sala). Não saem da Transmutação nem dos sorteios do Coringa.

| Carta                 | Nível | Raridade | Custo | Efeito                                                                                                   |
| --------------------- | ----- | -------- | ----- | -------------------------------------------------------------------------------------------------------- |
| **Estrela Cadente**   | 7     | Épica    | 4     | Caia na casa do oponente logo à sua frente, a até **15** casas, no caminho principal. A casa tem efeito. |
| **Prece Atendida**    | 12    | Épica    | 4     | Receba na hora uma das três relíquias do céu, sorteada.                                                  |
| **Ampulheta Dourada** | 15    | Lendária | 2     | Você joga de novo ao fim deste turno.                                                                    |

### Cartas exclusivas

A meta é **5 cartas próprias** por personagem. A lista do que já está no jogo fica em `cartas-exclusivas.md`. Elas são embaralhadas só no baralho de quem escolheu o personagem (1 cópia de cada). Só o dono as joga: roubadas, ficam mortas na mão de quem pegou. Não saem da Transmutação nem do jackpot da Aposta, e não se fundem. A lista completa (e as propostas dos outros personagens) está em [cartas-exclusivas.md](cartas-exclusivas.md).

| Carta                    | Dono  | Raridade        | Custo               | Efeito                                                                                                                                                                                                                                                                                                                                                |
| ------------------------ | ----- | --------------- | ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Justiça Cega**         | Têmis | Comum           | 1                   | Ela anda **8** casas e todos os outros **4** (colegas de time também; rivais protegidos ficam parados), um depois do outro (começando por ela, na ordem dos turnos), sem dado e sem ninguém poder jogar carta. A casa onde cada um parar tem efeito (os outros não ganham jogar de novo nem prompt; se alguém cruzar a chegada assim, vence).         |
| **Confisco de Bens**     | Têmis | Incomum         | 2                   | Mira: pega **2** cartas aleatórias da mão do oponente para a dela.                                                                                                                                                                                                                                                                                    |
| **Marca da Justiça**     | Têmis | Incomum         | 2                   | Todos os oponentes sem proteção recebem **1** Marca da Justiça.                                                                                                                                                                                                                                                                                       |
| **Decreto de Contenção** | Têmis | Rara            | 3                   | Nas próximas **3** rolagens de cada oponente sem proteção, o dado não passa de **3** (4–6 viram 1–3; a Runa do Destino vale no máximo 3). Bônus somam normalmente.                                                                                                                                                                                    |
| **Julgamento Final**     | Têmis | Épica (Triunfo) | 5 + queimar 1 carta | Mira um oponente (não é ataque: nada bloqueia nem marca). Ela anda (distância entre os dois ÷ **3**, arredondando para cima) × um **Dado da Justiça** (1–6). O alvo fica parado.                                                                                                                                                                      |
| **Sangue Quente**        | Akane | Comum           | 1                   | Gasta as Chamas Internas: todo oponente a até **7** casas (à frente ou atrás) volta **3** casas por chama (máx. 9). Sem chamas, não dá para jogar. Não é mirada.                                                                                                                                                                                      |
| **Passo de Brasa**       | Akane | Comum           | 1                   | Neste turno, se a rolagem parar numa casa em chamas, ele desliza mais **5** casas (a nova casa tem efeito).                                                                                                                                                                                                                                           |
| **Febre Escarlate**      | Akane | Rara            | 2                   | Mirada automaticamente no oponente mais à frente: ele pega fogo e **5** casas antes e depois dele queimam por 2 rodadas. Protegido = BLOQUEADO; o veredito da Têmis só a anula.                                                                                                                                                                       |
| **Combustível Puro**     | Akane | Rara            | 3                   | Nas próximas **2** rolagens dele, 2 dados somados sempre que algum oponente estiver pegando fogo (se não houver outra carta de lançamento).                                                                                                                                                                                                           |
| **Supernova Escarlate**  | Akane | Épica (Triunfo) | 5 + queimar 1 carta | Absorve todo o fogo escarlate e o fogo de quem queima: anda **2** casas por casa em chamas e por oponente queimando, sem teto. Sem fogo nenhum, não dá para jogar.                                                                                                                                                                                    |
| **Fome do Vazio**        | Zarek | Incomum         | 2                   | O Vazio ganha **+2** de carga.                                                                                                                                                                                                                                                                                                                        |
| **Fenda Faminta**        | Zarek | Rara            | 2                   | O Vazio engole a primeira armadilha, maldição ou "perde a vez" visível nas próximas **15** casas, sem gastar a carga.                                                                                                                                                                                                                                 |
| **Eco do Vazio**         | Zarek | Épica           | 3                   | A última coisa guardada no Vazio vira duas.                                                                                                                                                                                                                                                                                                           |
| **Chamado da Fenda**     | Zarek | Épica           | 3                   | Mira: puxa o oponente até a fenda do Zarek mais próxima atrás dele, e ela o atinge. Se cair no Veredito, é só anulada.                                                                                                                                                                                                                                |
| **Ápice do Vazio**       | Zarek | Épica (Triunfo) | 5                   | Todos os oponentes sem proteção (Indomável, Susanoo, armadura, Convergência) são sequestrados para o Vazio (saem do tabuleiro) por **3** rodadas deles: lá dentro nenhuma carta funciona, e o dado deles move o Zarek (a casa onde ele para não faz nada). Depois, o Vazio puxa de volta até **3** fendas e marcas dele, sorteadas, quantas couberem. |

### Relíquias do céu

As três relíquias (Luz Celestial, Égide Celestial, Ascensão) **nunca vêm no baralho**: só se ganham parando na casa delas no céu. Cada parada dá uma cópia nova. Depois de jogadas, elas vão para o seu descarte como qualquer carta e voltam a ser compradas quando o descarte for embaralhado. Contam como **lendárias** (nível 5) para a Transmutação.

### Fusão

Com **3 cópias** comuns (não fundidas) da mesma carta na mão, você pode fundi-las numa única **carta fundida**, muito mais forte:

- Fundir é grátis, pode ser feito a qualquer momento da sua vez e não conta como a carta da vez.
- A carta fundida custa o mesmo que a original.
- Uma carta fundida não funde de novo.
- Depois de jogada, ela vai para o descarte **ainda fundida**: as 3 cópias viram 1 de vez no seu baralho.

| Carta             | Fundida                 | Efeito fundido                                                                                |
| ----------------- | ----------------------- | --------------------------------------------------------------------------------------------- |
| Passo do Vento    | **Vendaval**            | Avance **18** casas                                                                           |
| Erva Curativa     | **Elixir da Vida**      | Energia cheia, habilidade **+2** de carga, e cancela as vezes perdidas, a neve e as correntes |
| Amuleto da Sorte  | **Trevo Dourado**       | **+12** na próxima rolagem                                                                    |
| Escudo Arcano     | **Égide Arcana**        | Escudo Arcano **e** Armadura Espectral por **4** rodadas                                      |
| Pergaminho Antigo | **Grimório Proibido**   | Compre **6** cartas                                                                           |
| Rajada Arcana     | **Tempestade Arcana**   | Empurre um oponente **30** casas para trás                                                    |
| Luz Celestial     | **Aurora Divina**       | Energia cheia, habilidade pronta, livre das vezes perdidas e da neve                          |
| Égide Celestial   | **Santuário Celestial** | Égide por **9** rodadas **e** Escudo Arcano                                                   |
| Ascensão          | **Apoteose**            | Habilidade pronta e uma vez extra depois desta                                                |

A regra dos números: juntar 3 cartas tem que valer bem mais do que jogar as 3 separadas, mais ou menos o **dobro da soma**.

Só as cartas dessa tabela fundem. O baralho tem 3 cópias de Passo do Vento, Erva e Amuleto, mas só 2 de Escudo, Pergaminho e Rajada: a terceira tem que vir de outro jeito (Transmutação, roubo).

> no código: `cards/catalog.ts` (catálogo), `cards/play.ts` (jogar), `cards/effects.ts` (efeitos e números), `cards/blocker.ts`, `cards/choice.ts`, `cards/fusion.ts`, `cards/decks.ts`, `cards/hand.ts` (compra e mão cheia)

---

## 4. Proteções e a regra do BLOQUEADO

### As proteções

| Proteção                  | De onde vem                              | Duração                     | O que bloqueia                                                                                                                                                                                                                                                 | O que **não** bloqueia                                                           |
| ------------------------- | ---------------------------------------- | --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| **Escudo Arcano**         | Carta; Égide Arcana; Santuário Celestial | Até a próxima armadilha     | Uma armadilha (comum, escondida ou do inferno), e aí se gasta                                                                                                                                                                                                  | Maldições, perde a vez, nada mirado                                              |
| **Armadura Espectral**    | Égide Arcana (4); Égide Celestial (3/9)  | Rodadas, contando a atual   | Tudo o que os **outros** fazem contra você: cartas e habilidades miradas, selos, aparições, fendas e marcas do Zarek, neve e gelo da Fada, fogo negro, atropelo, o empurrão do Susanoo quando a Kage para na sua casa, Chuva de Flechas, Pulso Eletromagnético | Armadilhas, maldições e perde a vez do tabuleiro                                 |
| **Égide Celestial**       | Relíquia                                 | 3 rodadas (9 fundida)       | O mesmo que a Armadura Espectral (ela vem junto)                                                                                                                                                                                                               | O mesmo                                                                          |
| **Susanoo**               | Despertar Ocular da Kage Rubra           | 3 rodadas                   | Tudo o que a Armadura bloqueia, **mais** armadilhas, maldições e perde a vez do tabuleiro. Ninguém para na casa dela.                                                                                                                                          | A **armadilha escondida** e o **fogo negro** de outra pessoa (atacam por dentro) |
| **Indomável**             | Habilidade do Bjorn                      | 3 rodadas                   | Tudo o que a Armadura bloqueia, **mais** armadilhas (escondidas também), maldições e perde a vez. Desfaz o tempo invertido.                                                                                                                                    | Bênçãos continuam valendo (é bom)                                                |
| **Convergência**          | Passiva do Tenzai (4 elementos)          | 2 rodadas, contando a atual | O mesmo que o Indomável                                                                                                                                                                                                                                        | Bênçãos continuam valendo                                                        |
| **Auréola Sagrada**       | Bênção do céu                            | 3 rodadas                   | Armadilhas (escondidas também) e maldições                                                                                                                                                                                                                     | Perde a vez, nada mirado                                                         |
| **Lua Carmesim**          | Triunfo da Morwen                        | 2 rodadas                   | Tudo que mira ou empurra, casas ruins e o portal do inferno                                                                                                                                                                                                    | As casas boas continuam valendo                                                  |
| **Anjo Caído no inferno** | Passiva                                  | Sempre                      | Maldições, armadilhas e perde a vez **do inferno**                                                                                                                                                                                                             | Fora do inferno, nada                                                            |
| **O Vazio**               | Habilidade do Zarek                      | Reativa                     | Armadilha (escondida também), maldição ou perde a vez, à escolha dele: vai para o Vazio                                                                                                                                                                        | Nada mirado; com o Vazio cheio, não é oferecido                                  |

Detalhes:

- **Armadura Espectral, Égide, Susanoo, Indomável e Convergência** são as proteções "contra os outros". No jogo, quem está sob uma delas é chamado de **protegido**.
- A **Morwen** sofre a neve, o gelo, o fogo e a água dos outros como todo mundo, a não ser que passe o mal adiante com o Boneco de Vodu ou esteja sob a Lua Carmesim.
- Uma armadura que barra um selo ou uma aparição **não os destrói**: eles continuam lá, esperando outra pessoa.

### A regra do BLOQUEADO

1. Habilidades e cartas que **miram um oponente** (Rajada Arcana, Clarão Ofuscante, Troca de Destinos, Chamado do Abismo, Arrastar ao Inferno, Engrenagem do Tempo, Aposta do Coringa) **sempre** deixam escolher oponentes protegidos. O jogo não esconde ninguém: é preciso prestar atenção em quem está protegido.
2. Mirar num protegido **gasta** a carta (energia e tudo) ou a habilidade (carga zerada), não faz nada e mostra o aviso **BLOQUEADO!**.
3. Quem barra, nesta ordem: Indomável → Convergência → Susanoo → Armadura Espectral → Égide Celestial.
4. **Oponentes em outro reino não podem ser alvo.** Eles nem aparecem na lista (do céu, o Cronos não alcança o tabuleiro).
5. Efeitos **em área**, que não escolhem alvo (Chuva de Flechas nos oponentes, o PEM e a Sobrecarga de Memória da Unidade Alva, o atropelo do Bjorn, a Justiça Cega, a Marca da Justiça e o Decreto da Têmis, o Baile da Afrodite, o veneno do Grimório Vivo, a Correnteza Reversa), simplesmente pulam os protegidos, sem BLOQUEADO. Duas exceções: a **profecia** do Escriba só escreve, e quem já deve ao **Inferno** paga.
6. Exceção da Aposta do Coringa: sem ninguém para roubar no mesmo lugar, ela lista **todos** os oponentes e oferece o **Lance da Sorte** (ver a ficha do Coringa).

> no código: `core/playerStatus.ts` (`aimWard`, `isUntouchable`, `inSusanoo`), `board/reach.ts` (`opponentsInSpace`, `sameSpace`), `cards/play.ts`

---

## 5. Personagens

Todas as fichas seguem o mesmo modelo: **habilidade**, **carga**, **o que faz**, **detalhes e exceções**, **passiva** (quando há) e onde fica no código. "Carga N" quer dizer que a habilidade fica pronta na sua N-ésima vez e, depois de usada, de novo N vezes suas depois.

| #   | Personagem                  | Habilidade                              | Carga |
| --- | --------------------------- | --------------------------------------- | ----- |
| 1   | Zarek, o Cavaleiro do Vazio | O Vazio                                 | 4     |
| 2   | Afrodite                    | Baile Carmesim                          | 5     |
| 3   | Morwen, a Bruxa Carmesim    | Chamado das Feras                       | 6     |
| 4   | Alquimista Esmeralda        | Grande Inversão Alquímica               | 8     |
| 5   | Monge Ancião                | Fúria Adormecida                        | 5     |
| 6   | Arqueira Élfica             | Chuva de Flechas                        | 5     |
| 7   | Coringa Carmesim            | Aposta do Coringa                       | 3     |
| 8   | Necromante                  | Erguer os Mortos                        | 5     |
| 9   | Escriba da Carne            | Contrato Envenenado                     | 5     |
| 10  | Guardião das Sombras        | Roubo de Face                           | 4     |
| 11  | Kage Rubra                  | Despertar Ocular                        | 6     |
| 12  | Fada Cristalina             | Florescimento Feérico                   | 5     |
| 13  | Tenzai                      | Domínio dos 4 Elementos                 | 5     |
| 14  | Têmis                       | Veredito Silencioso                     | 4     |
| 15  | Akane                       | Zona de Incêndio                        | 5     |
| 16  | Bjorn Presa-Gélida          | Fúria Indomável                         | 2     |
| 17  | Auric                       | Domínio Abissal                         | 4     |
| 18  | Seraphiel (e o Anjo Caído)  | Bênção do Serafim / Arrastar ao Inferno | 3 / 7 |
| 19  | Cronos                      | Engrenagem do Tempo                     | 7     |
| 20  | Unidade Alva                | Pulso Eletromagnético                   | 5     |
| 21  | Vinicius                    | Capina (passiva)                        | —     |

---

### 1. Zarek

_O Cavaleiro do Vazio_

**Habilidade:** O Vazio · **Carga:** 4 · **Tipo:** reativa (o botão só aparece para "Absorver", ver abaixo)

**Passiva: o Vazio se alimenta**

- Cada armadilha em que **qualquer jogador** cai, ou que é **destruída** ou **presa** (Chuva de Flechas, capina), dá **+1** de carga ao Vazio. O que o próprio Vazio engole não conta.

**Engolir**

1. Com o Vazio pronto e com espaço (guarda até **4** coisas), quando uma **armadilha** (comum, escondida ou do inferno), uma **maldição** ou um **perde a vez** vai te atingir, o jogo pausa e pergunta se o Vazio engole.
2. **Engoliu:** o mal não te atinge, a casa fica sem efeito para sempre (a escondida sai do tabuleiro) e ele vai para o Vazio. A carga zera.
3. **Recusou:** você sofre normalmente e o Vazio continua pronto.

**Soltar (na sua vez, quantas vezes quiser, sem gastar carga)**

- Uma **armadilha, maldição ou perde a vez** guardada abre uma **fenda**: uma **casa nova** no caminho, logo depois da casa que você escolher (o tabuleiro fica 1 casa maior). Pode ser em qualquer ponto do caminho principal antes da chegada. Várias fendas no mesmo ponto ficam enfileiradas ao lado da estrada.
- **No inferno** também dá para soltar: como o trilho não comporta casa nova, o mal **marca uma casa de lá** de roxo (uma marca do Vazio, ver abaixo). Feitiços guardados (neve, fogo, selo, aparição) também pousam no inferno.
- **No céu, nada:** impureza não entra.
- Ao abrir, você pode **dobrar a penalidade** pagando **2 de energia**: volta o dobro de casas, a maldição atinge duas vezes, o perde a vez vale 2 rodadas.
- As **suas fendas nunca te atingem**. Parando numa delas com o Vazio pronto, você pode engoli-la de novo.

**Absorver (botão da habilidade)**

- Com o Vazio pronto e com espaço, o botão **absorve** o feitiço de outro jogador numa casa: **fogo negro, neve, gelo que a Fada escolheu ou selo** (a carga zera). Vale no caminho principal e no inferno. As armadilhas das sombras ele não enxerga.
- O feitiço **sai da casa e vai para o Vazio** (conta no limite de 4). Na sua vez você o **solta onde quiser**, quantos quiser, e ele passa a ser seu. O gelo da Fada entra como neve.
- A casa de onde ele saiu vira uma **armadilha roxa sua** (marca do Vazio): quem para nela volta **4** casas; ela **nunca te atinge**, nem a um protegido. O Escudo Arcano a bloqueia; a água do Auric a lava.

**Detalhes e exceções**

- A pergunta vem **mesmo com o Escudo Arcano erguido**: engolindo, você guarda o escudo.
- Se outra proteção já barra o golpe (Auréola, Indomável…), a pergunta nem aparece.
- Com o Vazio cheio (4), ele não engole: solte algo antes.
- A sombra do Vazio aparece de vez em quando vagando pelo mapa, e é ela que abre as fendas.

> no código: `characters/zarek/` (`void.ts`: `swallow`; `place.ts`: `placeVoid`; `seize.ts`: `seize`; `feed.ts`: `feedTheVoid`; `rifts.ts`; `ground.ts`), `board/board.ts` (`linkRift`), `board/landing.ts`

---

### 2. Afrodite

_A Encantadora Carmesim_

**Habilidade:** Baile Carmesim · **Carga:** 5 · **Passiva:** Encanto

**Encanto (passiva)**

1. Quem **termina o movimento a até 2 casas dela** (para frente ou para trás) fica **encantado por 2 rodadas**. Só passar perto não conta.
2. Quem **mira nela** com carta ou habilidade, sem estar encantado: o ataque passa normalmente, e quem atacou fica encantado por 2 rodadas. Vale também para o que **escolhe o alvo sozinho** e cai nela (Febre Escarlate, Chicote de Ressaca, Convergência dos Quatro, Eclipse Eterno, a profecia do Grimório Vivo).
3. **"Você não pode atacar quem ama":** um encantado pode mirar nela, mas o ataque se perde, ela balança o dedo dizendo "não" e ganha **+2 de energia**.
4. Cada vez que um encantado rola o dado, ela ganha **+1 de carga**.

**Baile Carmesim (ativa)**

1. Para cada encantado, ela escolhe de **1 a 4 casas, para frente ou para trás**. Ele anda até lá, um de cada vez, e a casa onde parar faz efeito (armadilha, Inversão da Alquimista e o resto).
2. Cada encantado **perde 1 casa na próxima rolagem** (tonto). O Baile **não aumenta** as rodadas de encanto.
3. Sem ninguém encantado, a habilidade fica **inativa** (o botão apaga e a carga fica guardada).

**Detalhes e exceções**

- O encanto **acumula**: cada novo encanto soma as rodadas dele às que faltam. As rodadas contam no fim de cada vez do encantado (inclusive a vez perdida).
- **Proteções** (Indomável, Convergência, Susanoo, armadura, Égide) impedem o encanto de pegar, mas não quebram um que já pegou. Enquanto durar a proteção, o encantado não dança no Baile, não fica tonto e não empresta energia.
- A Erva Curativa não quebra o encanto. **Só o Elixir da Vida** (3 Ervas fundidas) quebra.
- A Têmis julga antes: um ataque que cai no Veredito não chega à Afrodite. Só na Aposta é ao contrário: a Afrodite responde antes do dado, e a Têmis só julga a aposta ganha.
- **Exceções:** o **All-in** e a **Roleta** do Coringa acertam a Afrodite mesmo vindo de um encantado, e não encantam ninguém.
- Efeitos de **área ou de todos os oponentes** (Chuva de Flechas, Pulso Eletromagnético, Sangue Quente, redemoinhos, Queda do Apocalipse, atropelo do Bjorn) não são ataques mirados: acertam ela sempre e não encantam.
- No Baile, parar perto dela não dá encanto a mais. As escolhas de proteção e de bênção que aparecerem no caminho são resolvidas sozinhas, como na Justiça Cega.

> no código: `characters/enchantress/` (`charm.ts`, `ball.ts`, `cards.ts`)

---

### 3. Morwen

_A Bruxa Carmesim_

**Habilidade:** Chamado das Feras · **Carga:** 6 · **Passiva:** Boneco de Vodu

**Chamado das Feras (ativa):** ela bate o cajado e chama **uma** espécie por ativação: lobo, aranha ou sapo. As feras vivem no caminho principal e nunca entram no céu nem no inferno; ela também só chama de lá. Não há limite de feras (só de sapos: 2). Chamar uma espécie que já está em campo traz **outra**.

**Boneco de Vodu (passiva):** quando ela para numa casa ruim, o jogo pergunta se outro personagem sofre no lugar dela. Vale para armadilha (também a escondida), maldição, perde a vez, neve, fogo e água dos rivais, fendas, cicatrizes e selos. **Não** vale para o portal do inferno nem para as casas de dentro dele. A armadura dela barra o que é dos rivais, mas não as casas do tabuleiro: nessas, o jogo pergunta do mesmo jeito. Se o escolhido está protegido, ela sofre e o boneco se gasta do mesmo jeito. Ele volta depois de **2** ativações da habilidade.

**Lobo**

1. Sai de um portal 1 casa à frente dela, corre até o **líder** entre os rivais, morde e o arrasta **4** casas para trás.
2. Fica sentado ao lado da estrada e ataca de novo quando a vez do líder termina, por **3 rodadas** (a chegada é a primeira). A conta é **por líder**: se outro assume a ponta, ele muda de presa e guarda a conta do anterior. Vai embora quando completa 3 com o mesmo. Líder preso por várias vezes é mordido **uma vez só**, quando a última acaba; só ela conta como rodada do lobo.
3. Na própria vez, o líder pode **alimentar** o lobo com **4 de energia**: nessa rodada ele não ataca (mas a rodada conta).
4. Quem é caçado não entra no portal do céu nem no do inferno. O atalho comum continua valendo, e o lobo pula junto.
5. Quem está **protegido** não é mordido nem arrastado, e a rodada conta. Vale a proteção com que a pessoa **começou a vez**: o lobo ataca no fim dela, e a última rodada da proteção ainda segura. No **Susanoo** da Kage, o lobo leva um soco, é jogado para trás, cai gemendo e volta a seguir o líder (o Susanoo não gasta nada).
6. Quem assume a ponta na própria vez só é mordido no fim da vez **seguinte**, para ter chance de alimentar.

**Aranha**

1. Amarra **2 rivais** que estejam a até **10** casas um do outro, por **3 rodadas**. A distância entre eles nunca passa de **3**: o da frente desce na hora, e depois quem anda puxa o outro. A casa não faz efeito em quem é arrastado.
2. Amarrado não entra em **nenhum** portal.
3. Se passam **2 rodadas sem ninguém andar para trás**, ela puxa os dois **5** casas (uma vez por aranha). Um passo atrás em qualquer momento da jogada, por armadilha ou carta, zera essa conta.
4. **Um só rival** (no 1 contra 1, sem dois rivais a até 10 casas, ou com um dos dois protegido): ela amarra só ele, sem portais e com cada rolagem **1** casa mais curta. Se ele está protegido, a habilidade se perde.
5. Se um amarrado for levado ao céu ou ao inferno, ou se o Necromante acorda em outro corpo, o fio arrebenta e a aranha vai embora.

**Sapo**

1. Uma ativação põe **2 sapos** de boca aberta, em casas fixas que ela escolhe (20, 40, 60…; no Treino, 5, 10 e 15). O máximo no mapa é 2.
2. Quem passa por ele é **engolido**: some, perde a próxima vez e, na seguinte, é cuspido **10** casas para trás e joga normalmente.
3. Quem já foi engolido por aquele sapo paga **3 de energia** para passar, ou é engolido de novo.
4. Depois de **3 rodadas**, a Morwen escolhe qual sapo sai; o outro fica mais 3.
5. **Fogo na casa do sapo** (o negro da Kage ou o escarlate do Akane): ele cospe quem estiver dentro e **foge em chamas** para a casa de sapo livre mais próxima. Sem nenhuma livre, vira cinzas. A casa de onde fugiu fica só com o fogo.
6. Em chamas, ele **não engole ninguém**. Na vez dela, a Morwen pode **arrancar o fogo** com uma magia por **6 de energia** (uma magia serve para todos os sapos em chamas). Se ela não quiser ou não puder pagar, ele **vira cinzas no fim daquela vez**.
7. Casa em chamas não recebe sapo novo.

**Cartas dela**

- **Assobio** (1): uma fera dela age fora da hora, sem gastar rodada. Engolindo quem está preso na neve, o sapo o tira de lá: fica só a prisão dele.
- **Cheiro de Presa** (2): um segundo lobo sai de dentro do primeiro e caça o mesmo líder por 2 rodadas. Só aceita **6** de energia.
- **Metamorfose** (3, no lugar do dado): **Lobo**, corre até 20 casas e para atrás do rival à frente (sem ninguém ao alcance, 10); **Sapo**, salta para a próxima casa de sapo; **Aranha**, gruda por 2 rodadas no próximo rival a até 10 casas e é levada junto, no máximo 3 atrás. A casa onde ela termina faz efeito.
- **Ninhada** (3): cada espécie em campo ganha um filhote por 2 rodadas. O lobinho arrasta o 2º colocado 2 casas, a aranhinha amarra mais um rival, o girino engole e cospe 5 casas atrás.
- **Lua Carmesim** (triunfo, 5 + queimar 1 carta): por 2 rodadas nada a atinge, ela rola 2 dados e escolhe um, e as feras recusam comida. Casas ruins e o portal do inferno não fazem nada com ela; as boas continuam valendo.

**Detalhes e exceções**

- Onde o lobo larga e onde o sapo cospe, a casa **não** faz efeito.
- As feras não atacam a dupla dela. A aranha pode amarrar uma dupla rival.
- Se a Morwen lidera, o lobo caça o rival mais à frente.

> no código: `characters/morwen/` (`wolf.ts`, `spider.ts`, `frog.ts`, `doll.ts`, `cards.ts`)

---

### 4. Alquimista Esmeralda

_Mestra da Grande Inversão_

**Habilidade:** Grande Inversão Alquímica · **Carga:** 8 (era 5; subiu no playtest de 20/12 porque ativava toda hora)

**O que faz**

1. Por **2 rodadas** (dela), o tabuleiro fica invertido.
2. **Para os oponentes**, casas boas viram ruins: avançar N vira recuar N; jogar de novo vira perde a vez (1); casa de carta vira descartar 1 carta aleatória; portal do céu leva ao inferno; bênção vira maldição (energia e fonte drenam energia, as outras custam uma carta). As casas ruins continuam ruins.
3. **Para ela**, casas ruins viram boas: armadilha que recua N vira avançar N (escondida: avança 5); perde a vez vira **tantas jogadas extras quanto perderia**, jogadas em seguida; maldição de descarte vira comprar 1 carta, a de drenar vira +2 de energia; portal do inferno leva ao céu. As casas boas continuam boas.

**Passiva, Condensador de Cemitério:** conta toda carta que vai para qualquer cemitério (jogada, descartada, queimada; dela ou dos oponentes). A cada **4**, ela escolhe **1 carta do próprio cemitério** para voltar à mão. Cheio, o Condensador para de contar até ela pegar a carta: muitas cartas de uma vez (a Sobrecarga da Unidade Alva, por exemplo) dão só uma escolha. Se o cemitério dela estiver vazio, a escolha espera. Ela pode **recusar** a carta; a escolha conta do mesmo jeito. Vale **3 vezes por partida**; depois o Condensador se esgota.

**Cemitério** = só as cartas que o jogador **jogou** (as descartadas por mão cheia, queimadas ou roubadas vão para o descarte, mas não para o cemitério). O Condensador e as cartas dela (Saqueador de Cemitério, Magnum Opus) só oferecem cartas jogadas. Quando o baralho acaba e o descarte é embaralhado de volta, o cemitério esvazia junto.

**Detalhes e exceções**

- A inversão age antes de escudos e defesas: para ela não há nada a defender; um oponente intocável (Indomável, Convergência) não sofre nada na casa estragada.
- Neve da fada, fogo, selos e marcas do Vazio continuam cobrindo a casa como antes, e as cartas dela não enxergam a casa coberta.
- O portal virado também é portal: a teia da Morwen barra, e o lobo barra (ele leva ao céu ou ao inferno).
- A escolha no cemitério pausa o jogo até ela escolher, mesmo fora do turno dela.

**Cartas exclusivas**

| Carta                          | Raridade · custo | Efeito                                                                                                                                                     |
| ------------------------------ | ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Passo Catalítico               | Comum · 1        | Avança até a primeira casa ruim em até 12 à frente e inverte ela para você, com ou sem a habilidade ligada.                                                |
| Contaminação de Polaridade     | Comum · 2        | Mira: o oponente corre até a casa boa mais próxima em até 12 à frente dele, que vira ruim para ele.                                                        |
| Saqueadora de Cemitério        | Rara · 2         | Escolha 2 cartas de qualquer cemitério e traga para a mão.                                                                                                 |
| Troca Equivalente Estrita      | Rara · 3         | Só com você numa casa ruim e o alvo fora de uma: trocam de lugar, a casa ruim pega o oponente e o bônus invertido dela vale para você.                     |
| Grande Obra da Pedra Filosofal | Épica · 5        | Queima a sua mão, cada oponente perde a melhor carta (mais rara, depois mais cara), você pega 3 de qualquer cemitério e o tabuleiro inverte por 4 rodadas. |

> no código: `characters/alchemist/` (`inversion.ts`, `condenser.ts`, `cards.ts`)

---

### 5. Monge Ancião

_A calma antes da tempestade_

**Habilidade:** Fúria Adormecida · **Carga:** 5

**O que faz**

1. Use antes de rolar: a rolagem desta vez vale o **TRIPLO** (1 vira 3, 6 vira 18).
2. Você cruza o caminho como um raio.

**Detalhes e exceções**

- O triplo vem **depois** de todos os bônus: cartas de lançamento, Amuleto, Despertar Ancestral, Asas, coroa. Por exemplo, Fúria Selvagem (2 dados) + Amuleto (+4) com um 4 e um 5 dá (4 + 5 + 4) × 3 = **39** casas.
- Vale só para a vez em que foi usada.
- Aparições e flechas no caminho agem normalmente.

> no código: `abilities/basic.ts` (`rollMultiplier`), `handlers/turnCommands.ts`

---

### 6. Arqueira Élfica

_Flechas que caem do céu_

**Habilidade:** Chuva de Flechas · **Carga:** 5

**O que faz:** escolha onde as flechas caem.

- **Nos oponentes:** **todos** os oponentes ao alcance (mesmo lugar, não protegidos) voltam **10** casas. Só pode ser escolhido se houver pelo menos um.
- **Nas armadilhas:**
  1. As próximas **3** ameaças à frente (armadilhas, escondidas e maldições) ficam **presas**.
  2. As escondidas presas se revelam.
  3. Uma casa presa não faz nada com quem para nela.
  4. Quando **você** (ou qualquer um) **passa** por ela, a flecha se solta e a casa volta a funcionar. A escondida solta, como foi revelada, muda de lugar na zona.

**Detalhes e exceções**

- Os protegidos são pulados em silêncio (é efeito em área, sem BLOQUEADO).
- Sozinha, ou se você não escolher, as flechas vão nas armadilhas.
- A água do Auric também tira as flechas.

> no código: `characters/archer/arrowRain.ts`

---

### 7. Coringa Carmesim

_Quem aposta, arrisca_

**Habilidade:** Aposta do Coringa · **Carga:** 3

**O que faz**

1. Escolha o oponente da aposta.
2. Role o **dado da sorte**:

| Dado            | Resultado com oponente                                                                                                 | Sozinho                                                                         |
| --------------- | ---------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| **1–2** (azar)  | Ele leva **1** carta aleatória e **2** de energia suas                                                                 | Você descarta 1 carta e perde 2 de energia                                      |
| **3–5**         | Você rouba **2** cartas aleatórias e até **2** de energia dele                                                         | Você compra **2** cartas e ganha **+2** de energia                              |
| **6** (jackpot) | Você rouba **2** cartas, **épicas primeiro** (lendárias contam; faltando, completa com outras), e até **3** de energia | Você ganha **2** cartas épicas novas (que ficam no baralho) e **+3** de energia |

**Trava de cacife:** só dá para usar com pelo menos **1 carta na mão** e **2 de energia**, até no Lance da Sorte. Sem isso o botão fica inativo e a carga continua guardada.

**Detalhes e exceções**

- **A trava vale só para o Coringa:** se o alvo tiver menos energia que o prêmio, ele leva o que houver. O que passa do máximo de energia se perde.
- **Têmis:** se ela refletir a aposta que ele ganharia, ele entrega a ela o dobro de cartas e 2 de energia.
- O Guardião que rouba a Aposta segue as mesmas regras, com a mesma trava.
- Ninguém escolhe as cartas: elas saem ao acaso.
- **Falsificação:** se a carta roubada for exclusiva de outro personagem, ela vai para o descarte do dono e o Coringa ganha uma carta aleatória do baralho comum, da **mesma raridade**, que fica no baralho dele. Só vale quando é o Coringa quem rouba: se a Têmis reflete a aposta ou se ele perde, as cartas passam como estão.
- Ganhar contra uma mão vazia traz só a energia. O que não cabe na mão entra na fila de descarte.
- **Apostar contra um protegido** (ou alguém em outro lugar) é permitido. Ganhando, aparece **BLOQUEADO** e nada acontece. Perdendo, **1 carta sua vai para o descarte** e você perde **2 de energia** (nada vai para ele).
- **Sem ninguém para roubar no mesmo lugar** (todos protegidos ou em outro reino), a lista mostra **todos** os oponentes. Nesse caso também existe o **Lance da Sorte**: você não aposta e só rola o dado, comprando **tantas cartas quanto ele mostrar** (1 a 6).
- **Contra a Afrodite:** a aposta encanta o Coringa por 2 rodadas, ganhando ou perdendo. Já encantado, ela recusa antes do dado: ele perde só a carga. O Escudo de Amor dela também vale.
- Sozinho, a Aposta segue a coluna "Sozinho" acima, e o jackpot nunca cria carta que mira oponente.

**Cartas exclusivas**

| Carta         | Raridade · custo            | Efeito                                                                                                                                                                                   |
| ------------- | --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Cara ou Coroa | Incomum · 0                 | Cara: +3 de energia e não gasta a carta do turno. Coroa: recua 3 casas.                                                                                                                  |
| Carta Marcada | Rara · 4                    | O próximo **dado da sorte** que cair em 1 ou 2 vira 6. É gasta nesse dado mesmo que ele já caia bem.                                                                                     |
| Blefe         | Rara · 2                    | Marca em segredo uma carta de um oponente. Quando ele tentar jogá-la, ela falha, a energia se perde e ele paga: 1 carta à escolha dele; sem cartas, até 3 de energia; sem nada, recua 3. |
| Roleta        | Rara · 2                    | Vermelho (casas pares) ou Preto (ímpares), 50/50. Acertou: os oponentes nessas casas recuam 5, e você ganha +2 de energia por cada um. Errou: você recua 3.                              |
| All-in        | Épica · 5 + queimar 1 carta | Precisa sobrar pelo menos 1 carta na mão. Dado da sorte contra todos. 1–2: perde 1 carta para cada um. 3–5: rouba 1 de cada. 6: rouba as 2 melhores de cada e enche a energia.           |

> no código: `characters/jester/cardGamble.ts`

---

### 8. Necromante

_Quem cai trabalha para ele_

**Passiva:** Almas Penadas · **Habilidade:** Erguer os Mortos · **Carga:** 5

**Almas Penadas (passiva)**

- Um rival que **cai em armadilha** (também a escondida), é **empurrado ou atropelado para trás**, vai para o **inferno** ou **perde a vez** (por casa, carta, neve, sapo ou correntes) deixa a alma flutuando na casa, à vista de todos.
- Uma alma por casa: a segunda vai para a casa livre mais próxima. No máximo **12** no mapa; passou disso, some a mais antiga.
- Ele mesmo e os parceiros de equipe não deixam alma.

**Erguer os Mortos (habilidade)**

1. Toda alma no mapa vira **esqueleto** onde está, e mais um se levanta na casa dele.
2. No máximo **6** esqueletos: passou disso, os mais atrasados viram pó.
3. No começo de cada vez dele, todos andam **3 casas**. Na chegada, viram pó.

**Duelo:** o rival que **anda** e **para** na casa de um esqueleto joga o dado contra ele. Tirou mais: quebra o esqueleto. Empatou ou tirou menos: pega a **Praga**. Passar por cima não faz nada, quem foi empurrado, arrastado ou teleportado até ali não duela, e quem está protegido também não.

**Praga:** dura **4 rodadas**. Cada casa em que o doente termina a vez ganha uma alma. Passando por outro rival do Necromante, ele se cura e o outro fica com as rodadas que faltavam.

**Corpo reserva:** se algo manda o Necromante para trás ou para o inferno, ele renasce no esqueleto mais próximo, até **20 casas** de onde caiu, desde que seja melhor do que onde a queda o deixou. A casa em que acorda não faz nada, e a teia da Morwen fica no corpo antigo.

**Cartas:** Sopro da Praga, Trocar de Corpo, Mãos da Cova, Colosso de Ossos e Noite dos Mortos (ver a tabela de exclusivas).

- **Mãos da Cova:** a armadilha precisa estar visível e valendo: coberta por fogo ou neve, não conta. Ninguém termina à frente de onde estava.
- **Colosso de Ossos:** segura tudo o que está no chão: casas ruins, fogo, neve, selos, marcas, aparições, água, portal do inferno, casa virada pela Inversão, sapos e cristais. As muralhas do Tenzai ainda o param, e o que miram nele ainda pega.
- **Noite dos Mortos:** no fim, ele só renasce no esqueleto mais adiantado se ele estiver à frente.

> no código: `characters/necromancer/` (`dead.ts` almas e esqueletos, `falls.ts` o que conta como queda, duelo e Praga, `cards.ts` as 5 cartas)

### 9. Escriba da Carne

_O que ele escreve, você paga_

**Habilidade:** Contrato Envenenado · **Carga:** 5

**Passiva, Profecia Sanguínea (Gotas de Tinta, até 4)**

- +1 gota no começo de cada turno dele e sempre que um oponente joga uma carta (inclusive à força).
- Com 4 gotas, no turno dele, o botão "Escrever profecia" escolhe um oponente e **2** cláusulas secretas para o próximo turno desse oponente. As gotas zeram.
- As 10 cláusulas: Passo Apressado (dado 4+), Passo Hesitante (dado 3−), Mão Inquieta (jogou carta), Mão Contida (não jogou), Despertar de Poder (usou a habilidade), Cautela Extrema (terminou com a habilidade carregada sem usar), Ambição (ganhou energia ou comprou/roubou carta), Passo em Falso (passou ou parou em casa com efeito, armadilha, feitiço ou água), Terreno Limpo (terminou em casa comum), Aproximação (passou ou parou a até 3 casas de outro jogador).
- O alvo vê que está sob profecia, nunca as cláusulas. Se ele perder o turno, a profecia espera o próximo turno jogado.
- No fim do turno: **1** cláusula cumprida = perde 3 de energia e 1 de carga para o Escriba, e as cartas que estão na mão dele custam +1. **2 ou mais** = tudo em dobro. Nenhuma = some.

**O que faz (Contrato Envenenado)**

1. Dois Pergaminhos Selados iguais entram na mão do alvo (mesmo passando do limite), e a mão é embaralhada. Um é verdadeiro e o outro falso: nem o dono da mão sabe qual é qual.
2. No começo de cada turno com os pergaminhos na mão, 1 carta dele é **envenenada** (só ele vê a marca). Relíquias, cartas de personagem e pergaminhos não envenenam.
3. Pergaminho não pode ser jogado nem descartado. No turno dele, ele pode pagar **3** de energia para rasgar um:
   - o verdadeiro: os dois somem e o veneno para (as cartas já envenenadas continuam);
   - o falso: mais **2** cartas envenenam, um pergaminho falso novo volta no lugar e a mão é embaralhada.
4. Um novo contrato no mesmo alvo troca os pergaminhos, não acumula.

**Carta envenenada**, jogada (paga normalmente), vira contra quem jogou:

- se mira um oponente, mira **ele mesmo** (Explosão Arcana o empurra 7 casas);
- se é de dado, a próxima rolagem dele anda para trás;
- qualquer outra o joga **3** casas para trás.
- Ao sair da mão (descarte, baralho) o veneno e o custo extra somem.

**Cartas exclusivas**

- **Tinta de Autoflagelo** (incomum, 1): recua 2 casas, +2 gotas e +1 de carga.
- **Selos de Sangue e Cinza** (rara, 2): 2 selos iguais em casas lisas ao acaso até 12 casas à frente ou atrás. Carne: quem parar volta 5 casas e tem 1 carta envenenada. Cinza: blefe; quem parar (ou a água do Auric que o lavar) dá ao Escriba +2 gotas e +1 de energia.
- **Cláusula Adulterada** (épica, 3): num oponente sob profecia, +2 cláusulas secretas (até 4) e as cartas na mão do Escriba custam 1 a menos; sem profecia, escreve uma de 2 cláusulas na hora, sem gastar tinta. Não passa por proteções (só escreve).
- **Espasmo da Mão Maldita** (épica, 3): o oponente joga na hora 1 carta aleatória da mão, de graça, contra um oponente dele ao acaso. Envenenada, vira contra ele; um pergaminho é rasgado de graça; o que não puder funcionar só é descartado, e o que a carta perguntaria (elemento, bênçãos, cor) sai ao acaso. Conta como carta jogada. Tudo é da vítima: a bênção da casa em que ela cair fica com ela; uma vez extra se perde, porque não é a vez dela.
- **Juízo Final do Grimório Vivo** (triunfo, 5): 2 cartas de cada oponente sem proteção envenenam; por carta envenenada ou pergaminho nas mãos deles, +1 de energia e +2 casas (até 8); as gotas enchem (sem gastar) e uma profecia de 3 cláusulas cai no oponente mais à frente.

> no código: `characters/scribe/` (`prophecy.ts`, `contract.ts`, `seals.ts`, `cards.ts`)

---

### 10. Guardião das Sombras

_Sem rosto, sem rastro_

**Habilidade:** Roubo de Face · **Carga:** 4

**Passiva, Sem Rastro**

- A cada **4** turnos dele, some nas sombras por **2** rodadas (o primeiro turno da partida conta).
- Invisível: os outros não veem o boneco, a câmera deles não o segue, o que acontece com ele some do registro e da faixa de aviso, e **ninguém consegue mirar nele** (cartas e habilidades).
- **Mão na sombra:** invisível, ele rouba **2 de energia** de cada rival por quem passar ou parar junto, uma vez por andada. O jogo avisa quem foi roubado, mas não a casa. Protegidos, colegas de time e quem está dentro de um sapo ficam de fora.
- Efeitos de área (Eclipse, PEM, salto do Leviatã…) ainda o atingem.
- No modo festa, o celular dele mostra a casa onde ele está.

**O que faz (Roubo de Face)**

1. Escolha um oponente: a habilidade dele é copiada para um espaço seu, **já carregada**.
2. Guarda até **2**. Com os espaços cheios, o Roubo não pode ser usado.
3. No seu turno, use uma roubada (uma por turno) como se fosse sua; o espaço esvazia.
4. **Fusão:** com duas iguais, dispara as duas de uma vez.
5. A carga do Roubo continua subindo enquanto ele guarda. O que a habilidade roubada seguraria da carga do dono original (PEM, Engrenagem do Tempo) não segura a dele.

**Detalhes e exceções**

- Dá para roubar só as habilidades que disparam com um alvo ou um poder: Zona de Fogo, Bênção do Serafim, Arrastar ao Inferno, Domínio Abissal, Indomável, Engrenagem do Tempo, PEM, Grande Inversão, Fúria Adormecida, Chuva de Flechas, Aposta do Coringa. As que escolhem casas ou cartas, as reativas, as passivas e as que vivem no estado do dono (Tenzai) ficam de fora.
- Mirado num protegido, o Roubo é gasto à toa. Devolvido pela Têmis, só falha.
- Usar uma roubada que mexe no mapa (Zona de Fogo, Domínio Abissal, Grande Inversão, Chuva de Flechas) desfaz o Clone Oco.

**Armadilhas das Sombras** (das cartas)

- Só o dono vê. Disparam em quem **passa ou para** nelas, andando de qualquer jeito.
- A comum rouba 1 carta aleatória e 3 de energia; a do eclipse faz perder a vez e dá +1 de carga ao dono.
- Armadura Espectral passa ilesa e a armadilha fica. O Vazio do Zarek não as enxerga; a água do Auric as lava.

**Cartas exclusivas**

- **Passo Sem Rastro** (incomum, 1): +2 de carga e invisível por 1 rodada; já invisível, avança 3 casas.
- **Armadilha Fantasma** (rara, 2): 2 armadilhas em casas lisas ao acaso até 10 à frente (15 invisível).
- **Clone Oco** (épica, 3): fica invisível e deixa um clone; depois de cada rolagem dele, o clone rola o próprio dado e anda. Para os outros o clone **é** o Guardião. Quem mira nele gasta a carta ou habilidade no clone, que vira fumaça, e o Guardião reaparece. O clone some também quando ele arma armadilhas, usa o Eclipse ou uma roubada que mexe no mapa.
- **Espelho Oco** (épica, 3): a próxima roubada usada neste turno não sai do espaço (e vale mesmo se ele já usou uma no turno).
- **Eclipse do Sem Rosto** (triunfo, 5): 3 rodadas invisível, zera a carga de todos os oponentes, rouba 2 cartas e 2 de energia de cada, e arma uma armadilha do eclipse na primeira casa lisa a partir de 2 à frente de cada um. Armadurados ficam de fora.

> no código: `characters/warden/` (`shadow.ts`, `faceTheft.ts`, `specters.ts`, `cards.ts`); a tela esconde o que ele não deve mostrar em `features/match/model/matchView/secrecy.ts`

---

### 11. Kage Rubra

_O olhar que queima_

**Habilidade:** Despertar Ocular · **Carga:** 6 · **Escolha um dos dois poderes ao usar:**

**Chamas Eternas**

1. Escolha até **2** casas, em **qualquer lugar** do caminho principal (até a sua), que não sejam o início, a chegada ou já estejam em chamas.
2. Elas pegam **fogo negro** por **10 rodadas** (contadas nas suas vezes).
3. O oponente que **parar** numa delas perde **2** de energia, volta **10** casas e te dá **+1** de carga.
4. Cada fogo **apaga depois de queimar 2 vezes**.

**Susanoo**

1. Por **3 rodadas** (contando esta), você fica dentro de um Susanoo.
2. Nada que os outros mirarem funciona (BLOQUEADO), e selos, aparições, neve e atropelo não te pegam.
3. Armadilhas, maldições e perde a vez do tabuleiro também não.
4. **Ninguém para na sua casa**: quem tentar é jogado **1** casa para trás, onde nada acontece com ele.
5. Quando você para numa casa ocupada, empurra os outros **1** casa para a frente (nunca para a chegada; protegidos ficam).

**Detalhes e exceções**

- O fogo negro **toma a casa**: enquanto queima, só o fogo existe ali (uma armadilha ou um portal debaixo dele não agem). **Nenhum fogo negro queima a Kage Rubra**, nem o que o Zarek absorveu e soltou: é o elemento dela.
- Passar pelo fogo não queima: só parar.
- **Sapo da Morwen** na casa: pega fogo e foge em chamas (ver Morwen).
- **Fogo vence neve:** acender sobre a neve da Fada derrete a neve para sempre, e a Fada não consegue nevar sobre o fogo.
- **Inverno vence fogo:** o gelo do Inverno Eterno apaga o fogo negro onde chega, e não dá para acender fogo no gelo.
- O **lobo** da Morwen leva um soco do Susanoo, inclusive na última rodada dele. Sem o Susanoo, a Kage líder é mordida e arrastada como qualquer um.
- O fogo negro dos outros e a **armadilha escondida** atravessam o Susanoo. A Armadura comum e o Indomável ignoram o fogo.
- A água do Auric apaga o fogo.

**Cartas exclusivas**

- **Lágrima de Sangue** (incomum, 2): +2 de carga no Despertar Ocular e 1 fogo negro na primeira casa atrás dela que possa pegar fogo.
- **Miragem Rubra** (rara, 2): mira um oponente a até 6 casas (à frente ou atrás) de um fogo negro dela. Ele é puxado para cima do fogo e se queima na hora (regra normal, gasta 1 queima). Proteções contra cartas miradas barram; o Veredito da Têmis só desfaz a carta.
- **Brisa de Amaterasu** (épica, 3): todo fogo negro ganha +5 rodadas e +2 queimas (o que tinha 1 queima passa a ter 3) e se espalha para a próxima casa à frente que possa pegar fogo (o fogo novo nasce com 10 rodadas e 2 queimas). Depois ela avança 2 casas por fogo negro no mapa. Precisa de fogo negro no tabuleiro.
- **Espada do Susanoo** (épica, 3): avança 4 casas e ativa o Susanoo até a próxima vez dela. Se já estiver no Susanoo, avança 8 e empurra 5 casas para trás quem ela atravessar (protegidos ficam; quem está na casa onde ela para é empurrado pelo próprio Susanoo).
- **Eclipse Eterno** (triunfo, 5): Susanoo por 3 rodadas; 2 fogos negros na frente de cada oponente do caminho principal (o primeiro a pelo menos 2 casas); os 2 oponentes mais adiantados pisam no fogo mais próximo à frente (perdem 2 de energia, voltam 10 casas, +1 de carga para ela). A Armadura impede a hipnose.

> no código: `characters/kage/flames.ts`, `characters/kage/cards.ts`, `core/playerStatus.ts` (`inSusanoo`)

---

### 12. Fada Cristalina

_O encanto que cura o caminho_

**Habilidade:** Florescimento Feérico · **Carga:** 5

**O que faz**

1. As próximas **3** casas ruins à sua frente (armadilhas, escondidas e maldições ainda ativas) ficam **encantadas sob a neve, para sempre**. O mal delas some: uma escondida desaparece, uma presa por flecha se solta.
2. **Você parando** numa neve sua: ela te leva **5** casas à frente. Se essa parada cair em outra neve sua, você vai mais 5, e assim por diante. Em qualquer outra casa, a chegada não faz nada.
3. **Um oponente parando** numa neve sua fica **preso por 2 rodadas** (perde 2 vezes). Cada vez perdida suga **1** de energia dele para você (o que não couber na sua barra se perde).
4. Nos dois casos, sua habilidade ganha **+1** de carga.

**Inverno Eterno**

- Quando um Florescimento deixa **nenhuma casa ruim à sua frente**, começa o Inverno Eterno (uma vez por partida).
- A cada rodada, as próximas **6** casas do caminho principal congelam, do início em direção à chegada (a chegada nunca congela).
- Depois que o Inverno começou, a habilidade muda: em vez de nevar, ela **congela 1 casa à sua escolha** em qualquer ponto do caminho principal ou **do inferno** (que não esteja congelada ou com neve). Pode ser até uma casa com **fogo negro**: o inverno é superior e apaga o fogo.
- **Gelo no inferno derrete:** o fogo de lá consome o gelo a cada rodada. Depois de **5** rodadas ele já está meio derretido e só te leva **3** casas (em vez de 5); em **10** rodadas ele some.
- Uma casa congelada (escolhida ou tomada pelo avanço do gelo) funciona **exatamente como a neve**: você parando nela avança **5** (e encadeia em outra neve ou gelo seu), o oponente fica preso **2 rodadas** sugado como na neve, e sua habilidade ganha **+1** de carga.

**Detalhes e exceções**

- O **Escudo Arcano** segura a neve: quem para nela com escudo não fica preso, o escudo se gasta e a neve continua lá.
- Casa de portal coberta de neve (da fada ou roubada pelo Zarek) não é portal enquanto durar: o Portal Místico passa direto para o próximo.
- A neve que o Zarek tomou fica **roxa** no tabuleiro, para não confundir com a da fada.
- Passar por cima da neve não conta: só parar.
- Protegidos não ficam presos na neve.
- Sozinha, toda neve é sua.
- A **Erva Curativa** (e a Aurora Divina) solta quem está preso.
- O fogo negro derrete a neve. A **água do Auric** também lava a neve, e aí a armadilha que estava debaixo **volta a funcionar** (uma escondida encantada, não: ela já tinha sumido). O gelo do Inverno não é lavado.

**Cartas exclusivas**

- **Sopro de Geada** (incomum, 1): a casa onde ela está vira neve encantada para sempre (se a neve puder ficar ali: não no início, na chegada, em fogo, nem onde já há neve ou gelo) e o Florescimento ganha +2 de carga. A carga vem mesmo se a casa não puder nevar.
- **Pista Escorregadia** (rara, 2): mira um oponente a até 4 casas (à frente ou atrás) de uma neve ou gelo dela. Ele escorrega para cima e para ali, preso como em qualquer neve dela (2 rodadas, +1 de carga para ela). Proteções contra cartas miradas barram; o Veredito da Têmis só desfaz a carta.
- **Voo das Asas de Cristal** (épica, 3): ela voa até a primeira neve ou gelo dela nas próximas 10 casas e pousa ali, como se tivesse parado com o dado: avança +5, em cadeia, e ganha +1 de carga. Só pode ser jogada se houver neve ou gelo dela nesse alcance.
- **Colheita Glacial** (épica, 3): de cada oponente preso na neve ou no gelo, rouba 1 carta aleatória; de quem está sem cartas, drena 2 de energia para ela. Protegidos ficam de fora. Só pode ser jogada com alguém preso.
- **Zero Absoluto** (triunfo, 5): todos os oponentes ficam presos onde estão por 2 rodadas, com o dreno da neve. A Armadura protege. Depois:
  - **com o Inverno Eterno ativo**, o gelo avança +16 casas a partir da última casa que o inverno já congelou (não de onde ela está);
  - **sem o Inverno**, as 6 armadilhas mais próximas dela e 1 casa comum ao acaso viram neve encantada para sempre.

> no código: `characters/fairy/` (`bloom.ts`, `winter.ts`, `snow.ts`, `cards.ts`)

---

### 13. Tenzai

_O Senhor dos Quatro Elementos_ (antes chamado Zéfiro; no código continua `zephyr`)

**Habilidade:** Domínio dos 4 Elementos · **Carga:** 5

**O que faz**

1. Ao usar, escolha **um elemento**. Nunca o mesmo da última vez (pode voltar a ele depois de usar outro).
2. **Terra, Muralha Tectônica:** ergue uma muralha de **8 de vida** numa casa livre (sem jogador, portal ou outra muralha) até 6 casas à frente de qualquer jogador no caminho principal. Na rolagem, a muralha **come o que sobra do movimento** de quem chega nela, até a vida dela. Se sobrar mais que a vida, ela cai e a pessoa **continua andando** com o resto (ex.: muralha de 4 a 2 casas, tirou 18: anda 2, gasta 4 na muralha e anda mais 12). Se não sobrar, a pessoa para na casa antes e a muralha perde o que sobrou. Só ele atravessa as próprias muralhas. No máximo **2** muralhas dele: a terceira derruba a mais antiga.
3. **Água, Laço de Correnteza:** mira um oponente no mesmo lugar e o prende por **3 rodadas**. Sempre que o alvo anda para a frente (rolagem, Passo do Vento, marcha), Tenzai é puxado **metade** do que ele andou, arredondando para baixo. A casa onde ele cai não tem efeito, e muralhas dos outros, cristais e sapos o param uma casa antes. Alvo protegido: BLOQUEADO.
4. **Fogo, Dado de Combustão:** encanta o dado desta vez. Se a face for **5 ou 6** (antes dos bônus), a rolagem inteira vale **o dobro**; ao parar, o dado explode e empurra **6 casas** quem estiver a até **3 casas** dele (protegidos ficam de fora), e ele ganha uma **vez extra**.
5. **Vento, Sequestro de Brisa:** arma uma armadilha **escondida** (só ele sabe que está armada). Na próxima rolagem de um oponente que dê **6 ou mais** (já com os bônus), o oponente **não anda** e Tenzai anda esse valor; a casa onde ele cai não tem efeito, e ela **nunca dá a vitória**: ele para no máximo uma casa antes da chegada. Oponente protegido: a brisa escorrega e continua armada. Só 1 brisa dele por vez.

**Passiva: Despertar Primordial**

- Cada elemento **novo** que ele dobra (pela habilidade ou pelas cartas dele) entra na órbita, um orbe girando em volta dele.
- Com os **4**, a órbita se esvazia e vem a **Convergência**: intocável por **2 rodadas**, contando a atual (bloqueia o mesmo que o Indomável: o que os outros miram, armadilhas, maldições e perde a vez), **+3** na rolagem desta vez e a habilidade **pronta de novo**.

**Detalhes e exceções**

- Muralhas param qualquer andar para a frente que não seja rolagem (cartas, casa de avanço, laço, brisa). Só a rolagem tira vida delas e pode atravessá-las. Exceção: o avanço de uma casa ruim invertida pela Grande Inversão da Alquimista bate na muralha como uma rolagem (tira vida e atravessa se sobrar). Empurrões, teleportes e o tempo invertido passam por elas.
- Com o Tenzai dentro de um sapo ou do Vazio, o laço não o puxa e a brisa continua armada, esperando.
- Mira de Água virada pelo Veredito da Têmis prende o próprio Tenzai nela.

> no código: `characters/tenzai/` (`elements.ts`, `cards.ts`), `handlers/turnCommands.ts` (muralha, brisa, combustão e laço na rolagem)

---

### 14. Têmis

_A Juíza Vendada_

**Habilidade:** Veredito Silencioso · **Carga:** 4 · **Reativa** (não tem botão de usar)

**Marca da Justiça**

- Todo oponente que **mirar** uma carta ou habilidade em alguém ganha **1 marca**, e o ataque acontece normalmente (menos quando mira nela com o Veredito armado: aí ele volta, ver abaixo). As marcas se acumulam.
- Quem está marcado tem um **anel de runas dourado** girando nos pés (mais rápido e mais forte a cada marca) e o selo "⚖ Marcado ×N" no painel.
- Contam só os ataques **mirados**: Rajada Arcana, Clarão Ofuscante, Chamado do Abismo, Troca de Destinos, Chamado da Fenda, Engrenagem do Tempo, Arrastar ao Inferno, o roubo da Aposta. Chuva de Flechas, atropelo do Bjorn, selos, aparições, neve, gelo, fogo e fendas não marcam.
- Um lance só é um ataque só: a Aranha da Morwen mira dois rivais e conta **uma** vez (se um deles for a Têmis, vale a mira nela).
- A Têmis nunca é marcada. Sem a Têmis na partida, ninguém é marcado.

**O que faz o Veredito**

1. Ao carregar, o veredito **se arma sozinho, em segredo**: os oponentes não veem a carga dela (como a de ninguém), e nem banner nem log anunciam que ficou pronto.
2. Armado, volta **em dobro contra quem atacou**: qualquer ataque mirado **nela** (com ou sem marca), e o ataque de um oponente **já marcado** (o 2º ataque dele) contra **qualquer outro jogador**, que vem para ela. O veredito se gasta e as marcas de quem atacou somem.
   - **Rajada Arcana:** quem jogou é que recua o **dobro** de casas (uma Rajada de 7 vira 14).
   - **Clarão Ofuscante** e **Engrenagem do Tempo:** quem mirou é que perde **2** vezes (ou anda de ré o dobro de rodadas). Como acontece antes de rolar, a vez dele acaba na hora.
   - **Chamado do Abismo** e **Arrastar ao Inferno:** quem mirou é que desce ao inferno (não tem como dobrar).
   - **Aposta do Coringa** (quando ganha): o Coringa é que entrega o **dobro** de cartas e **2 de energia** para ela.
   - **Troca de Destinos** e **Chamado da Fenda:** só são anulados.
3. Contra outro jogador, o 1º ataque **passa**, mesmo com o veredito armado: só dá a marca. O 2º já é julgado. O número de marcas necessário fica em `MARKS_TO_JUDGE` (hoje 1).
4. Cada julgamento **paga a Têmis**: **+2 de energia** e a carga recomeça em **1** (em vez de zero).
5. Se um atacante já marcado ataca com ela **desarmada**, o ataque passa e as marcas do atacante **se apagam**: a contagem recomeça. Dá para fazer estratégia (atacar quando ela acabou de gastar o veredito), e o apagar das marcas acaba revelando que ela estava desarmada.

**Desarmado**, o ataque de quem ainda não tem marca passa normalmente e dá a marca.

**Passiva:** a própria Marca da Justiça (a Balança Cega foi removida em 01/11/2026).

**Detalhes e exceções**

- O veredito vem **antes** das proteções do alvo: um ataque redirecionado vai para ela mesmo que o alvo original estivesse protegido.
- As proteções de quem mirou (Indomável, armadura…) não o salvam do veredito.

> no código: `characters/themis/verdict.ts` (`judgeAim`, `markForJustice`), cartas em `characters/themis/cards.ts`

---

### 15. Akane

_O Prodígio Escarlate_

**Habilidade:** Zona de Incêndio · **Carga:** 5 (só começa a carregar depois que todo o fogo escarlate dele apagar, como o Indomável do Bjorn; uma casa de carga conta mesmo assim)

**Passiva: Ímpeto Brilhante**

- Tirar **1 ou 2** no dado (o valor do dado, sem bônus; a Runa do Destino não conta) ou **cair numa armadilha** acende **1 Chama Interna** (máximo **3**).
- Com 3 chamas, a **próxima rolagem** libera o Ímpeto: as chamas zeram e as suas próximas **2** rolagens andam **+3** casas.
- Durante o Ímpeto, todo oponente que ele **atravessa ou em quem para** pega fogo e volta **3** casas (como o atropelo do Bjorn; protegidos escapam). Durante o Ímpeto ele não acende chamas novas.

**O que faz (ativa)**

1. As **20** casas à sua frente pegam **fogo escarlate** por **2 rodadas** (contadas nas vezes dele; a rodada em que acende não conta). Nunca o início, a chegada ou uma casa com fogo negro.
2. Quem estiver nessas casas, ou parar nelas depois, **pega fogo** por **2 rodadas** (as vezes dele):
   - o dado anda a **metade**, arredondando para baixo, já com bônus e multiplicadores (6 + 3 = 9 → 4; um 1 não sai do lugar, e a casa onde ele está não age de novo);
   - **não ganha energia** de nenhuma fonte (turno, Fonte de Luz, casas, cartas…);
   - **o fogo cobra:** no fim de cada vez dele queimando, o Akane que o incendiou ganha **1 de energia**, tirada de quem queima enquanto ele tiver (sem energia, o Akane ganha mesmo assim). Vale para qualquer fogo do Akane (a Zona, a Febre, o Ímpeto).
3. Enquanto queima, só o fogo existe na casa: uma armadilha ou um portal debaixo dele não agem.

**Fogo contra os elementos**

- **Fogo vence gelo:** o fogo escarlate derrete a **neve** da Fada e até o **gelo do Inverno Eterno**. O gelo não volta sozinho (só se a Fada escolher congelar a casa de novo), e o avanço do inverno não congela casas em chamas. A Fada não consegue congelar fogo escarlate.
- A armadilha que estava **debaixo da neve** volta a funcionar quando o fogo apaga.
- **Água vence fogo:** as casas que o Auric alaga perdem o fogo escarlate, e quem estiver queimando nelas apaga.
- A **Erva Curativa** também apaga o fogo de quem a joga.
- O fogo escarlate **nunca queima o Akane**. Passar por cima não queima: só parar. Quem está protegido (Indomável, armadura) não pega fogo do chão.
- A Kage não acende fogo negro numa casa com fogo escarlate.
- **Sapo da Morwen** na zona: pega fogo, cospe quem estiver dentro (que não queima por esse fogo) e foge em chamas (ver Morwen).

> no código: `characters/akane/fire.ts` (fogo, queimadura, Ímpeto), `characters/akane/cards.ts` (cartas)

---

### 16. Bjorn Presa-Gélida

_Quem fica no caminho, voa_

**Habilidade:** Fúria Indomável · **Carga:** 2

**Passiva: Atropelamento**

- Todo oponente que você **atravessa ou em quem para**, andando para a frente (dado ou cartas de movimento), volta **6** casas na hora.
- Quem está na casa de onde você sai não é atropelado. Protegidos não são atropelados. Andando para trás (tempo invertido) não há atropelo.

**O que faz (Fúria Indomável)**

1. Por **2 rodadas** (o turno de agora e os 2 seguintes), **nada te atinge**: armadilhas (a escondida se revela e muda de lugar), maldições, perder a vez, neve, gelo, água, fogo, selos, armadilhas das sombras e tudo o que os outros mirarem (BLOQUEADO).
2. As bênçãos continuam valendo, e o dado invertido pelo Cronos volta a andar para a frente.
3. **Força Bruta:** enquanto Indomável, quem você atravessa voa **8** casas para trás e perde **2** de energia para você.
4. A carga só volta a subir quando a fúria acaba (a casa de habilidade ainda carrega).

**Cristais de Gelo** (das cartas)

- Duram 3 turnos do Bjorn. O oponente que **entra ou para** numa casa com cristal (na rolagem, numa carta, numa casa de avanço ou numa casa invertida) tem a caminhada cortada ali e é arremessado **10** casas para trás (sem efeito na casa onde cai). O cristal se quebra. O Bjorn e os protegidos passam ilesos.

**Cartas exclusivas**

- **Faro de Sangue na Neve** (incomum, 1): avança 3; com um oponente a até 8 casas à frente, +2.
- **Impacto Duplo** (incomum, 2): até o fim do seu próximo turno o atropelo joga o dobro (12, ou 16 na Fúria).
- **Soco Sísmico Glacial** (épica, 4): 5 cristais logo à frente de cada oponente.
- **Avalancha Imparável** (épica, 3): dispara 6 casas; cada oponente atropelado dá +3 casas de embalo e +1 de energia, em cadeia.
- **Caçada do Alfa Glacial** (triunfo, 5): Fúria Indomável (ou +2 rodadas se já estiver), avança 10 jogando 10 para trás quem atravessar ou estiver a até 4 casas de onde parar, 5 cristais à frente de todos, e cada atingido ganha um **Peso Glacial de −10**: os próximos dados pagam o débito antes de andar (tirou 5, fica parado e faltam 5).

> no código: `characters/bjorn/` (`untamed.ts`, `crystals.ts`, `cards.ts`), `board/landing.ts`

---

### 17. Auric

_Senhor das marés douradas_

**Habilidade:** Domínio Abissal · **Carga:** 4

**Passiva, Nado Hidrodinâmico**

- Armadilhas e lentidão o atingem normalmente.
- Cada vez que a caminhada dele **entra** num trecho de casas alagadas (vindo de terra seca), ele surfa **+3** casas no fim do movimento (uma vez por trecho). Vale para o dado e para cartas que andam. Muralha, cristal ou sapo na frente o param uma casa antes.
- O oponente que **parar** numa casa alagada fica encharcado: o próximo dado anda a **metade** (para baixo, no mínimo 1). Depois desse dado, o Auric tira **1** de energia dele e ganha **+1** de carga.
- Quem está protegido não se encharca.

**O que faz (Domínio Abissal)**

1. As **5** casas à frente viram casas alagadas **para sempre**.
2. A água lava os feitiços dos outros personagens nessas casas (fogo negro, fogo escarlate, neve, selos, armadilhas das sombras, marcas do Vazio, flechas que prendem armadilhas): **+1** de energia por feitiço lavado. As armadilhas do próprio tabuleiro ficam.
3. Um redemoinho na última casa puxa o oponente mais próximo (até **8** casas, para frente ou para trás) para dentro da água.

**Reino Submerso** (com **20** casas alagadas no mapa)

- O surfe passa a **+4**.
- Ele alaga a casa que quiser do caminho (botão "Alagar casa") e depois espera **3 turnos dele** para usar de novo, como uma habilidade que recarrega (o botão mostra "Alagar em N").

**Cartas exclusivas**

- **Ressaca Purificadora** (incomum, 1): alaga a casa dele e as 2 à frente, +2 de carga.
- **Correnteza Reversa** (rara, 3): por 3 rodadas, o oponente que rolar em cima de uma casa alagada anda para trás (protegidos não).
- **Túnel das Correntezas** (épica, 3): numa casa alagada, emerge na casa alagada mais distante até 30 à frente, surfa e deixa um redemoinho que puxa todos os oponentes a até 6 casas para onde ele estava.
- **Mergulho do Dragão Marinho** (épica, 3): o Leviatã salta agora e a cada 6 turnos dele: todos os oponentes desprotegidos perdem 1 rodada, e a onda alaga a casa do líder e as 2 à frente.
- **Dilúvio do Reino Submerso** (triunfo, 5): lava os feitiços dos oponentes no mapa inteiro (até 6 dessas casas, as mais perto dele, viram água), puxa cada oponente em terra seca para a água mais próxima, faz o Leviatã saltar (e o desperta, se ainda dormia) e, no Reino Submerso, ele surfa +7.

> no código: `characters/auric/` (`tide.ts`, `cards.ts`)

---

### 18. Seraphiel

_Asas que abençoam o caminho_

**Habilidade:** Bênção do Serafim · **Carga:** 3

**O que faz**

1. Um presente aleatório do céu, com **50%** de chance para cada lado:
   - **uma bênção** (Asas, Auréola, Inspiração ou Fonte de Luz, ao acaso);
   - **uma relíquia do céu** (Luz Celestial, Égide Celestial ou Ascensão), na mão.

**Passivas**

- **Filho do céu:** suas bênçãos duram 3 rodadas, como as de todos; no céu ele escolhe qual recebe.
- **Escolha divina:** no céu, numa casa de bênção você **escolhe** qual das quatro receber, e numa casa de relíquia qual das **três** relíquias. Os outros recebem só o que a casa tem.
- **Coroa Seráfica:** ao **sair do céu**, você ganha a coroa: **+1** casa em **toda** rolagem até o fim da partida (uma vez só).
- **Cuidado com o inferno:** se pisar no inferno, de qualquer jeito (portal, arrastado, Portal Místico), você **cai para sempre** e vira o Anjo Caído (abaixo).

> no código: `characters/seraphiel/` (`seraph.ts`, `blessing.ts`), `board/blessings.ts`

#### 18b. Anjo Caído (a Queda de Seraphiel)

**Habilidade:** Arrastar ao Inferno · **Carga:** 7

**A Queda**

- Ao cair, Seraphiel perde todas as bênçãos.
- A coroa vira a **Coroa Infernal**, também **+1** em toda rolagem, mesmo que ele nunca tenha tido a seráfica.
- A habilidade passa a ser o Arrastar ao Inferno. A carga que ele tinha continua, mas agora o ciclo é 7.

**O que faz**

1. Escolha um oponente que esteja no **caminho principal**. Quem já está no céu ou no inferno escapa e nem aparece na lista.
2. Uma mão do inferno o leva à **1ª casa do inferno**.
3. Ele precisa andar o inferno inteiro, mas **sai exatamente na casa de onde foi tirado**: o inferno custa tempo e maldições, não terreno. Empurrado para trás da 1ª casa, ele também cai nessa casa.

**Detalhes e exceções**

- Mirar num protegido: BLOQUEADO, habilidade gasta.
- **Sem ninguém para arrastar** (sozinho, todos em reinos, ou tabuleiro sem inferno), a habilidade fica **inativa**: o botão não acende e a carga espera até alguém estar ao alcance.
- A carta **Chamado do Abismo** faz o mesmo arrasto (qualquer personagem pode usar).

**Passivas do Anjo Caído**

- **O inferno é dele:** maldições, armadilhas e perde a vez do inferno não o atingem.
- **O céu está fechado:** parando num portal do céu, ele não entra e fica **acorrentado por 3 rodadas** (perde 3 vezes, em pé). A Erva Curativa solta.
- **Coroa Infernal:** +1 em toda rolagem.

> no código: `characters/seraphiel/seraph.ts` (`fallIfInHell`, `hellsDrag`, `dragIntoHell`), `board/landing.ts`

**Passiva, Eco Celestial (Anjo de Luz)**

- A cada **3** usos da Bênção do Serafim, o Eco desperta: no turno dele, duplique uma bênção ativa (ganha outra igual) ou uma carta do Céu da mão (ganha uma cópia).
- Dentro do Céu, a Bênção do Serafim deixa **escolher** a bênção.

**Cartas de Luz** (no baralho enquanto ele é anjo)

- **Prece Acelerada** (incomum, 1): +1 de carga.
- **Voo da Graça** (incomum, 2): +3 casas por carta do Céu na mão de qualquer jogador.
- **Portal do Firmamento** (rara, 3): teleporta para o portal do Céu mais próximo à frente e sobe por ele. Sem portal à frente, não pode ser jogada.
- **Pilar de Luz Sagrada** (épica, 4): 1 bênção aleatória e, daí em diante, +2 em toda rolagem enquanto ele tiver alguma bênção ativa.
- **Juízo do Serafim** (triunfo, 5): todas as bênçãos ativas dobram; escolha 2 bênçãos do Céu e receba cada uma em dobro; avance 10 casas por oponente no Céu.

**A Queda troca o baralho:** as cartas de luz queimam (mão, baralho e descarte) e as 5 cartas caídas entram embaralhadas no baralho. O Eco e o Pilar se apagam.

**Cartas de Trevas** (Anjo Caído)

- **Rito Sombrio** (incomum, 1): +1 de carga no Arrasto Infernal.
- **Profanação Celestial** (incomum, 2): destrói todas as cartas do Céu da mão do alvo.
- **Fenda do Abismo** (rara, 3): manda um oponente para o Inferno, sem gastar a carga do Arrasto.
- **Aura de Cinzas** (épica, 4): oponentes a até 8 casas perdem 2 de energia e sofrem a maldição do Inferno onde estão (perdem 1 carta aleatória).
- **Queda do Apocalipse** (triunfo, 5): todos os oponentes desprotegidos vão para o Inferno e ficam com −5 de débito no dado (o Inferno fica 5 casas mais comprido para eles). Nas próximas 3 rolagens dele, abre-se um portal para o Inferno na casa logo atrás de onde ele parar: quem parar no portal cai no Inferno (e o portal fecha).

> no código: `characters/seraphiel/cards.ts`

---

### 19. Cronos

_O tempo gira a seu favor_

**Habilidade:** Engrenagem do Tempo · **Carga:** 7

**O que faz**

1. Escolha um oponente **no mesmo lugar** que você (tabuleiro, céu ou inferno).
2. Escolha o que fazer com o tempo dele:
   - **Parar:** ele perde as próximas **2** vezes.
   - **Inverter:** as próximas **2** rolagens dele andam **para trás**. O Passo do Vento dele também sopra para trás.
3. Soma com o que ele já tinha (vezes perdidas ou rolagens invertidas).

**Detalhes e exceções**

- Mirar num protegido (Indomável, Susanoo, Armadura, Égide): BLOQUEADO, habilidade gasta.
- **Sem ninguém ao alcance** (sozinho ou todos em outro lugar), você **joga de novo** depois desta vez.
- Depois de parar ou inverter alguém, a carga fica **segurada** pelas suas **2** vezes seguintes, e só então volta a subir. A casa de habilidade ainda carrega.
- O Indomável do Bjorn desfaz o tempo invertido.

> no código: `characters/cronos/timeWarp.ts`, `core/turn.ts` (`chargeHeld`)

---

### 20. Unidade Alva

_Alvo travado_

**Habilidade:** Pulso Eletromagnético (PEM) · **Carga:** 5, contada só depois que o PEM inteiro acaba

**PEM**

1. **Apagão (2 rodadas):** todos os oponentes não protegidos ficam sem jogar cartas, sem apagar Corrompidas e sem usar o botão da habilidade. Reações do tabuleiro (Vazio, Veredito) e passivas continuam.
2. **Subtensão (1 rodada depois):** as cartas de movimento deles valem a metade, para baixo (Passo do Vento anda a metade; Amuleto da Sorte e Despertar Ancestral somam a metade no dado).

**Passiva: Sobrecarga de Memória**

- A cada **3** rodadas dela (no começo da vez dela), todo oponente com **mais de 5** cartas na mão perde **5 cartas reais** sorteadas, que vão para o cemitério. Quem tiver menos de 5 reais perde todas.
- As **Cartas Corrompidas contam** para passar de 5, mas **nunca queimam**.
- Protegidos (Indomável, armadura...) escapam.

**Cartas Corrompidas (spyware)**

- Ficam na mão da vítima e **furam o limite de 8**. Contam como carta para tudo da Unidade Alva (Sobrecarga, Propulsor, Colapso).
- Enquanto a vítima tiver pelo menos 1, a Unidade Alva **vê a mão dela** (no painel dos jogadores).
- Não são jogáveis. Para apagar 1, a vítima sacrifica 1 carta verdadeira junto (vai para o cemitério). É de graça, na própria vez, mas não pode silenciado (Firewall, selo) nem no Apagão.
- Nunca vão para baralho nem cemitério.

**Cartas**

| Carta                          | Raridade · custo | Efeito                                                                                                                          |
| ------------------------------ | ---------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Injeção de Malware             | Comum · 1        | Mira: 2 Cartas Corrompidas na mão do oponente.                                                                                  |
| Propulsor de Sobrecarga        | Comum · 2        | Avança 5 casas por oponente com mais de 5 cartas. Sem nenhum, não pode jogar.                                                   |
| Trava de Firewall              | Rara · 2         | Mira: o oponente fica silenciado (sem cartas) por 2 rodadas dele.                                                               |
| Colapso Gravitacional de Dados | Épica · 3        | Mira: o oponente recua 2 casas por carta na mão, Corrompidas incluídas.                                                         |
| Protocolo Apocalipse           | Épica · 5        | 2 Corrompidas em todos os oponentes, a Sobrecarga explode na hora (não zera o ciclo) e você avança 2 casas por carta destruída. |

> no código: `characters/alva/systems.ts`, `characters/alva/cards.ts`

### 21. Vinicius

Personagem de zoeira (o primo do Daniel), com a enxada sempre na mão.

- **Capina** (passiva, sempre ligada, não carrega nem tem botão): se ele **parar numa armadilha**, mesmo escondida, capina ela pela raiz antes que ela pegue. A armadilha some do tabuleiro para sempre e nada acontece com ele. Vale antes de qualquer proteção (não gasta escudo).
- Conta como armadilha destruída para o Vazio do Zarek.
- Maldições, perder a vez e as fendas do Vazio não são armadilhas: essas o pegam normalmente.

---

## 6. Glossário

| Termo                | Significado                                                                |
| -------------------- | -------------------------------------------------------------------------- |
| **Sua vez**          | O momento em que você joga. Termina quando você rola o dado.               |
| **Rodada / turno**   | Todos jogam uma vez. Durações e cargas contam nas suas vezes.              |
| **Vez extra**        | Jogar de novo logo em seguida. Conta como mais uma vez sua.                |
| **Vez perdida**      | Pular a vez. Não carrega, não dá energia, não desconta nada.               |
| **Carga / ciclo**    | Quantas vezes suas a habilidade leva para ficar pronta.                    |
| **Mesmo lugar**      | Os dois no caminho principal, ou os dois no mesmo reino.                   |
| **Reino**            | O corredor do céu ou do inferno, isolado do tabuleiro.                     |
| **Ameaça**           | Armadilha, armadilha escondida ou maldição.                                |
| **Mira / mirar**     | Carta ou habilidade que escolhe um oponente como alvo.                     |
| **Protegido**        | Sob Armadura Espectral, Égide Celestial, Susanoo ou Indomável.             |
| **BLOQUEADO**        | Aviso de que a mira acertou um protegido: carta ou habilidade gasta à toa. |
| **Empurrar**         | Mover alguém para trás. A casa onde ele cai não tem efeito.                |
| **Lançamento**       | Carta que muda como o dado é rolado. Uma por vez.                          |
| **Bônus**            | Carta que soma casas à rolagem. Acumulam.                                  |
| **Fila de descarte** | Cartas que chegaram com a mão cheia, cada uma esperando você descartar.    |
| **Fundida**          | Carta feita de 3 cópias iguais, muito mais forte.                          |
| **Relíquia**         | Carta divina, só achada no céu.                                            |
