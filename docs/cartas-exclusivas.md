# Cartas exclusivas por personagem

Item do MVP: cada personagem soma **5 cartas próprias** ao baralho, no estilo da habilidade dele (decisão do Daniel em 01/11/2026: eram 4, passaram a 5). A 5ª pode ser um **Triunfo**: forte, cara, com custo extra.
**Feitas e testadas no código:** Têmis (5), Akane (5) e Zarek (4, falta a 5ª). Os outros personagens ainda são **proposta**, esperando a aprovação do Daniel antes de serem implementados.

## Regras gerais

- **Baralho:** o baralho comum continua igual (26 cartas com oponentes, 20 sozinho). As 5 exclusivas entram **1 cópia de cada**, embaralhadas junto, só no baralho de quem escolheu o personagem (31 cartas no total).
- **Jogando sozinho**, as exclusivas que miram oponentes ficam de fora, como as comuns.
- **Dono:** só quem tem a habilidade do personagem joga a carta. Se outro jogador pegar uma exclusiva (por exemplo, pelo Confisco de Bens), ela fica **morta** na mão dele ("Carta de outro personagem"). A exceção é a Aposta do Coringa: ele **falsifica** a exclusiva, que vai para o descarte do dono, e ganha uma carta comum da mesma raridade. Ainda serve como ingrediente da Transmutação ou para descartar.
- **Fora dos sorteios:** a Transmutação e o jackpot da Aposta nunca criam uma carta exclusiva.
- **Fusão:** como só existe 1 cópia de cada, as exclusivas não se fundem.
- **Custo e raridade:** seguem a tabela comum (Comum 1, Incomum 2, Rara 2, Épica 3, Lendária 4), salvo quando a carta define outro custo. Um Triunfo pode pedir também **cartas queimadas** da mão. O rodapé da carta mostra "Rara · Exclusiva".
- **Mira:** as exclusivas que miram seguem as regras de sempre. Um oponente protegido gasta a carta ("BLOQUEADO"). Se quem jogou já tem a Marca da Justiça e o **Veredito Silencioso** está armado, a carta vai para a Têmis e volta dobrada para quem a jogou.
- **Visual:** nenhuma carta pede asset novo do Meshy. As da Têmis e do Akane têm arte pintada (`public/cards/`); as do Zarek usam a arte procedural. Os efeitos são os que já existem (empurrão, teletransporte, Vazio, balança do Veredito, desarme).

## Implementadas

### Têmis, a Juíza Vendada (Veredito Silencioso)

| Carta                          | Raridade · custo            | Efeito                                                                                                                       | Interações                                                                                                                                                                                                      |
| ------------------------------ | --------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Justiça Cega**               | Comum · 1                   | Ela anda **8** casas e cada oponente sem proteção **4**, um depois do outro, sem dado. A casa onde cada um parar tem efeito. | Começa por ela e segue a ordem dos turnos. Ninguém joga carta no meio. Os outros não ganham "jogue de novo" nem prompts (o Zarek não engole, o Seraphiel não escolhe). Se alguém cruzar a chegada assim, vence. |
| **Confisco de Bens**           | Incomum · 2                 | Mira: pega **2** cartas aleatórias da mão do oponente para a dela (menos, se ele tiver menos).                               | Exclusiva de outro personagem fica morta na mão dela. Oponente protegido: BLOQUEADO.                                                                                                                            |
| **Marca da Justiça**           | Incomum · 2                 | Todos os oponentes sem proteção recebem **1** Marca da Justiça.                                                              | Prepara o Veredito: o próximo ataque mirado de qualquer um deles já pode ser redirecionado.                                                                                                                     |
| **Decreto de Contenção**       | Rara · 3                    | Nas próximas **3** rolagens de cada oponente sem proteção, o dado não passa de **3**.                                        | 4–6 viram 1–3 (cada face continua igualmente provável). Runa do Destino vale no máximo 3. Bônus de cartas, asas e coroa somam por cima.                                                                         |
| **Julgamento Final** (Triunfo) | Épica · 5 + queimar 1 carta | Mira um oponente: ela anda (distância ÷ **3**, para cima) × um **Dado da Justiça** (1–6). O alvo fica parado.                | Não é ataque: nada bloqueia nem marca. Vale com o alvo à frente ou atrás. Sem teto (decisão do Daniel); se ficar forte demais, a ideia é pedir 2 cartas queimadas.                                              |

### Zarek, o Cavaleiro do Vazio (o Vazio)

| Carta                        | Raridade · custo | Efeito                                                                                                                                                                                                                                                                                                                                                                                                                   | Interações                                                                                                                                                                                      |
| ---------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Fome do Vazio**            | Incomum · 2      | O Vazio ganha **+2** de carga.                                                                                                                                                                                                                                                                                                                                                                                           | Não pode ser jogada com a habilidade já pronta.                                                                                                                                                 |
| **Fenda Faminta**            | Rara · 2         | O Vazio engole a primeira armadilha, maldição ou "perde a vez" **visível** nas próximas **15** casas, **sem gastar a carga**.                                                                                                                                                                                                                                                                                            | Pula casas cobertas (neve, gelo, fogo negro, presas por flecha, já destruídas). Armadilhas escondidas continuam secretas. Bloqueada com o Vazio cheio ou sem nada à vista.                      |
| **Eco do Vazio**             | Épica · 3        | A última coisa guardada no Vazio vira duas.                                                                                                                                                                                                                                                                                                                                                                              | Bloqueada com o Vazio vazio ou cheio (4).                                                                                                                                                       |
| **Ápice do Vazio** (triunfo) | Épica · 5        | Todos os oponentes **sem proteção** (Indomável, Susanoo, armadura, Convergência) são sequestrados para o Vazio por **3 rodadas deles** (saem do tabuleiro e esperam numa mancha do Vazio no mar): lá dentro **nenhuma carta funciona**, e o dado deles **move o Zarek** (a casa onde ele para não faz nada). Depois, o Vazio puxa de volta **até 3** das fendas e marcas do Zarek, sorteadas, quantas couberem no Vazio. | Quem sai do Vazio volta a andar normal na rodada seguinte. Se o Zarek chegar ao fim com o dado dos outros, ele vence.                                                                           |
| **Chamado da Fenda**         | Épica · 3        | Mira: puxa um oponente de volta até a fenda do Zarek mais próxima **atrás dele**, e ela o atinge.                                                                                                                                                                                                                                                                                                                        | Só aparecem como alvo os oponentes com uma fenda dele atrás. Escudo Arcano, Auréola etc. protegem normalmente. Contra a Têmis armada, a carta só é **anulada** (as fendas nunca ferem o Zarek). |

### Akane (Zona de Incêndio)

| Carta                             | Raridade · custo            | Efeito                                                                                                               | Interações                                            |
| --------------------------------- | --------------------------- | -------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| **Sangue Quente**                 | Comum · 1                   | Gasta as Chamas Internas: todo oponente a até **7** casas (à frente ou atrás) volta **3** casas por chama.           | Sem chamas, não dá para jogar. Não é mirada.          |
| **Passo de Brasa**                | Comum · 1                   | Neste turno, se a rolagem parar numa casa em chamas, ele desliza mais **5** casas.                                   | A nova casa tem efeito.                               |
| **Febre Escarlate**               | Rara · 2                    | Mirada automaticamente no oponente mais à frente: ele pega fogo e **5** casas antes e depois dele queimam.           | Protegido: BLOQUEADO. O Veredito da Têmis só a anula. |
| **Combustível Puro**              | Rara · 3                    | Nas próximas **2** rolagens dele, 2 dados somados sempre que algum oponente estiver pegando fogo.                    | Só sem outra carta de lançamento.                     |
| **Supernova Escarlate** (Triunfo) | Épica · 5 + queimar 1 carta | Absorve todo o fogo escarlate e o fogo de quem queima: anda **2** casas por casa em chamas e por oponente queimando. | Sem teto. Sem fogo nenhum, não dá para jogar.         |

### Coringa Carmesim (Aposta): kit fechado pelo Daniel · implementadas 24/12

Regras em `characters/jester/cards.ts`.

| Carta         | Raridade · custo                      | Efeito                                                                                                                                                                                                                                                                                                                                                             |
| ------------- | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Cara ou Coroa | Incomum · 0                           | Moeda (50/50). Cara: +3 de energia (máx. 10) e não gasta a carta do turno. Coroa: recua 3 casas.                                                                                                                                                                                                                                                                   |
| Carta Marcada | Rara · 4                              | Fica guardada até o próximo **dado da sorte** (Aposta do Coringa ou All-in; nunca o dado de movimento): se cair 1 ou 2, vira 6 (Jackpot). Dá para usar no mesmo turno da Aposta ou guardar para o All-in do seguinte.                                                                                                                                              |
| Blefe         | Rara · 2                              | Escolha 1 oponente: uma carta aleatória da mão dele ganha uma marca oculta (ele não vê, e o registro não avisa). Ao tentar jogá-la, ela falha, a energia se perde e vem a punição, na ordem: (1) com carta na mão, entrega 1 à escolha dele (bot: a de menor raridade; vale Falsificação); (2) sem cartas e com energia, perde até 3; (3) sem nada, recua 3 casas. |
| Roleta        | Rara · 2                              | Escolha Vermelho (casas pares) ou Preto (ímpares), 50/50. Acertou: todo oponente em casa daquela paridade recua 5, e o Coringa ganha +2 de energia por oponente que recuou de fato (máx. 10). Errou: o Coringa recua 3.                                                                                                                                            |
| All-in        | Épica · 5 + queimar 1 carta (triunfo) | Dado da sorte contra todos. 1–2: perde 1 carta aleatória para cada oponente, até zerar a mão. 3–5: rouba 1 carta aleatória de cada. 6: rouba as 2 melhores de cada (maior raridade primeiro) e enche a energia (10). Vale Falsificação, proteções e o reflexo da Têmis.                                                                                            |

Detalhes decididos na implementação:

- **Carta Marcada:** é gasta no próximo dado da sorte mesmo que ele já caia bem. Vale também no Lance da Sorte. Não dá para guardar duas.
- **Blefe:** é jogado virado para baixo (os outros não veem a carta nem o alvo). A marca acompanha a carta se ela trocar de mão, não faz nada com o próprio Coringa e some no descarte ou na fusão.
- **Roleta e All-in:** só alcançam oponentes no mesmo lugar que o Coringa e sem proteção.
- **All-in:** precisa de mais 2 cartas na mão além dela, uma para queimar e uma para apostar (Daniel, 24/12: sem isso a derrota não custava nada). Passa pela Têmis uma vez só; julgado, ela leva em dobro. Na derrota, os oponentes recebem em ordem aleatória até a mão do Coringa acabar.

## Propostas (aguardando aprovação)

Ideias para discutir e cortar. Os números são ponto de partida.

### Afrodite (Baile Carmesim) · implementadas 12/12

As 5 cartas estão em `docs/afrodite-kit.md` §5, em `docs/regras.md` §2 e em `characters/enchantress/cards.ts`: Beijo Encantado, Valsa Forçada, Coração Emprestado, Escudo de Amor e Grande Baile.

### Morwen, ex-Bruxa Carmesim (Chamado das Feras) · implementadas 26/12

As 5 cartas estão em `docs/morwen-kit.md`, em `docs/regras.md` §3 e em `characters/morwen/cards.ts`: Assobio, Cheiro de Presa, Metamorfose, Ninhada e Lua Carmesim.

### Alquimista Esmeralda (Grande Inversão) · implementadas

As 5 cartas estão em `docs/regras.md` §4 e em `characters/alchemist/cards.ts`: Passo Catalítico, Contaminação de Polaridade, Saqueadora de Cemitério, Troca Equivalente Estrita e Grande Obra da Pedra Filosofal.

### Monge Ancião (Fúria Adormecida)

| Carta          | Raridade · custo | Efeito                                                                           |
| -------------- | ---------------- | -------------------------------------------------------------------------------- |
| Meditação      | Comum · 1        | +1 de carga na habilidade e +1 de energia.                                       |
| Foco Interior  | Incomum · 2      | Bônus: +2 na próxima rolagem (com a Fúria ativa, o ×3 multiplica o bônus junto). |
| Palma Serena   | Rara · 2         | Mira: o oponente perde os bônus de dado acumulados.                              |
| Calma Absoluta | Épica · 3        | Cancela as vezes perdidas e ganha +3 de energia.                                 |

### Arqueira Élfica (Chuva de Flechas)

| Carta             | Raridade · custo | Efeito                                                                         |
| ----------------- | ---------------- | ------------------------------------------------------------------------------ |
| Flecha Presa      | Comum · 1        | Prende a próxima armadilha visível à frente (como a Chuva de Flechas, só uma). |
| Flecha Certeira   | Incomum · 2      | Mira: empurra 5 casas, ou 8 se o oponente estiver 10+ casas à frente.          |
| Olho de Águia     | Rara · 2         | Lançamento: role 3 dados e fique com o maior.                                  |
| Flecha Envenenada | Épica · 3        | Mira: o oponente perde 3 de energia.                                           |

### Necromante (Erguer os Mortos) · implementadas 01/01/2027

| Carta            | Raridade · custo    | Efeito                                                                                                                                                     |
| ---------------- | ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sopro da Praga   | Comum · 1           | Mira: um rival a até 10 casas pega a Praga por 4 rodadas.                                                                                                  |
| Trocar de Corpo  | Incomum · 2         | Acorda em um esqueleto seu a até 20 casas; o corpo antigo vira esqueleto.                                                                                  |
| Mãos da Cova     | Épica · 3           | Arrasta todos os rivais até a armadilha visível mais próxima à frente (sem nenhuma, a de trás). Ela dispara, ninguém ganha casas e cada um deixa uma alma. |
| Colosso de Ossos | Épica · 3           | Funde 3 esqueletos num gigante: por 3 rodadas ele anda no ombro e nada no chão toca nele.                                                                  |
| Noite dos Mortos | Épica · 5 (triunfo) | Queima outra carta. Por 3 rodadas os esqueletos correm 8 casas; no fim ele renasce no mais adiantado.                                                      |

### Escriba da Carne (Contrato Envenenado) — implementado 22/11

| Carta                        | Raridade · custo    | Efeito                                                                                                                                          |
| ---------------------------- | ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Tinta de Autoflagelo         | Incomum · 1         | Recua 2, +2 gotas de tinta, +1 de carga.                                                                                                        |
| Selos de Sangue e Cinza      | Rara · 2            | 2 selos iguais até 12 casas: Carne (volta 5 e envenena 1 carta) e Cinza (blefe: +2 gotas e +1 de energia para ele).                             |
| Cláusula Adulterada          | Épica · 3           | Sob profecia: +2 cláusulas e as cartas dele custam 1 a menos. Sem: profecia de 2 cláusulas grátis.                                              |
| Espasmo da Mão Maldita       | Épica · 3           | O alvo joga 1 carta aleatória na hora, de graça (envenenada vira contra ele; pergaminho é rasgado).                                             |
| Juízo Final do Grimório Vivo | Épica · 5 (triunfo) | 2 cartas envenenadas em cada oponente; +1 energia e +2 casas por envenenada/pergaminho (até 8); tinta cheia e profecia de 3 cláusulas no líder. |

### Guardião das Sombras (Roubo de Face) — implementado 22/11

| Carta                | Raridade · custo    | Efeito                                                                                                                                                                         |
| -------------------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Passo Sem Rastro     | Incomum · 1         | +2 de carga e invisível por 1 rodada; já invisível, avança 3 casas.                                                                                                            |
| Armadilha Fantasma   | Rara · 2            | 2 Armadilhas das Sombras em casas lisas ao acaso até 10 à frente (15 invisível): quem passar perde 1 carta e 3 de energia para ele.                                            |
| Clone Oco            | Épica · 3           | Fica invisível e deixa um clone que anda com o próprio dado; some quando alguém mira nele ou quando ele mexe no mapa.                                                          |
| Espelho Oco          | Épica · 3           | A próxima habilidade roubada usada no turno não sai do espaço.                                                                                                                 |
| Eclipse do Sem Rosto | Épica · 5 (triunfo) | 3 rodadas invisível, zera a carga dos oponentes, rouba 2 cartas e 2 de energia de cada, e arma 1 armadilha do eclipse à frente de cada um (perde a vez, +1 de carga para ele). |

### Kage Rubra (Despertar Ocular)

| Carta                 | Raridade · custo | Efeito                                                       |
| --------------------- | ---------------- | ------------------------------------------------------------ |
| Kunai                 | Comum · 1        | Mira: empurra 3 casas.                                       |
| Bomba de Fumaça       | Incomum · 2      | Armadura Espectral por 1 vez.                                |
| Chama Negra           | Rara · 2         | Acende fogo negro numa casa à frente (até 8), por 5 rodadas. |
| Amaterasu Concentrado | Épica · 3        | Todas as suas chamas acesas ganham +3 rodadas.               |

### Fada Cristalina (Florescimento Feérico)

| Carta           | Raridade · custo | Efeito                                                             |
| --------------- | ---------------- | ------------------------------------------------------------------ |
| Floco           | Comum · 1        | Encanta (neve dela) a próxima casa nociva à frente, até 6 casas.   |
| Brisa Gelada    | Incomum · 2      | Mira: o oponente perde 2 de energia, que vão para ela.             |
| Pó de Fada      | Rara · 2         | Avance até a próxima neve sua à frente (até 10 casas).             |
| Coração de Gelo | Épica · 3        | No Inverno Eterno: o gelo avança +3 casas. Fora dele: +2 de carga. |

### Tenzai (Domínio dos 4 Elementos)

Cada carta conta o seu elemento para a passiva (Despertar Primordial).

| Carta                                        | Raridade · custo | Efeito                                                                                                                                                                                                                                 |
| -------------------------------------------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fortificação Tectônica (Terra)               | Comum · 1        | Dobra a vida (atual e máxima) de todas as muralhas dele. Sem nenhuma, ergue uma de 6 de vida na primeira casa livre à frente do líder.                                                                                                 |
| Chicote de Ressaca (Água)                    | Comum · 2        | Com laço ativo: troca de lugar com o alvo preso (o laço continua). Sem laço: prende por 1 rodada o oponente desprotegido mais perto à frente.                                                                                          |
| Vento de Cauda Forçado (Vento)               | Rara · 2         | Mira: a próxima rolagem do oponente anda +3 (ajuda a chegar no 6 da brisa ou a bater na muralha).                                                                                                                                      |
| Câmbio Elemental (vira o elemento escolhido) | Rara · 3         | Gasta uma criação dele (brisa, depois laço, depois muralha) e a troca por outro elemento **dobrado**: muralha de 16 à frente do líder, laço no líder por 6 rodadas, brisa que anda o dobro do roubado, ou combustão ×4 que empurra 12. |
| Convergência dos Quatro (os 4)               | Épica · 5        | Muralha de 8 à frente do líder, laço no líder (3 rodadas), brisa armada e dado de combustão, tudo de uma vez: completa a órbita e desperta a Convergência.                                                                             |

### Bjorn Presa-Gélida (Fúria Indomável) — implementado 22/11

| Carta                  | Raridade · custo    | Efeito                                                                                                                                        |
| ---------------------- | ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Faro de Sangue na Neve | Incomum · 1         | Avança 3; +2 se houver oponente a até 8 à frente.                                                                                             |
| Impacto Duplo          | Incomum · 2         | Até o fim do próximo turno, o atropelo joga o dobro.                                                                                          |
| Soco Sísmico Glacial   | Épica · 4           | 5 cristais à frente de cada oponente (3 rodadas; entrar = volta 10).                                                                          |
| Avalancha Imparável    | Épica · 3           | Dispara 6; +3 casas e +1 energia por atropelado, em cadeia.                                                                                   |
| Caçada do Alfa Glacial | Épica · 5 (triunfo) | Fúria, avança 10 jogando 10 para trás quem cruzar ou estiver a até 4 do fim, cristais à frente de todos, −10 de débito no dado dos atingidos. |

### Auric (Domínio Abissal) — implementado 22/11

| Carta                      | Raridade · custo    | Efeito                                                                                                                                                                      |
| -------------------------- | ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ressaca Purificadora       | Incomum · 1         | Alaga a casa dele e as 2 à frente e dá +2 de carga.                                                                                                                         |
| Correnteza Reversa         | Rara · 3            | Por 3 rodadas, oponente que rolar em cima da água anda para trás.                                                                                                           |
| Túnel das Correntezas      | Épica · 3           | Da água, emerge na casa alagada mais distante até 30 à frente, surfa, e deixa um redemoinho que puxa quem estiver a até 6 casas.                                            |
| Mergulho do Dragão Marinho | Épica · 3           | O Leviatã salta agora e a cada 6 rodadas: oponentes perdem 1 rodada e 3 casas no líder viram água.                                                                          |
| Dilúvio do Reino Submerso  | Épica · 5 (triunfo) | Lava todos os feitiços dos oponentes (até 6 dessas casas viram água), puxa todos em terra seca para a água mais próxima, faz o Leviatã saltar; no Reino Submerso, surfa +7. |

### Seraphiel — implementado 22/11 (dois baralhos de 5; a Queda troca um pelo outro)

**Luz:** Prece Acelerada (Incomum · 1, +1 carga) · Voo da Graça (Incomum · 2, +3 casas por carta do Céu nas mãos) · Portal do Firmamento (Rara · 3) · Pilar de Luz Sagrada (Épica · 4) · Juízo do Serafim (Triunfo · 5).
**Trevas:** Rito Sombrio (Incomum · 1) · Profanação Celestial (Incomum · 2) · Fenda do Abismo (Rara · 3) · Aura de Cinzas (Épica · 4) · Queda do Apocalipse (Triunfo · 5).
Detalhes em regras.md, seção 18.

### Cronos (Engrenagem do Tempo)

| Carta          | Raridade · custo | Efeito                                                                           |
| -------------- | ---------------- | -------------------------------------------------------------------------------- |
| Tique-Taque    | Comum · 1        | +1 de carga na habilidade.                                                       |
| Pausa          | Incomum · 2      | Mira: o oponente perde os bônus e a carta de lançamento que esperavam a rolagem. |
| Atraso         | Rara · 2         | Mira: a próxima rolagem do oponente anda de ré.                                  |
| Dobra do Tempo | Lendária · 4     | Você joga de novo depois desta vez.                                              |

### Unidade Alva (Pulso Eletromagnético) · implementadas

As 5 cartas estão em `docs/regras.md` §20 e em `characters/alva/cards.ts`: Injeção de Malware, Propulsor de Sobrecarga, Trava de Firewall, Colapso Gravitacional de Dados e Protocolo Apocalipse.

## Próximos passos (Daniel, 29/10)

1. **Repensar as 4 cartas de cada personagem**, uma por uma, junto com o Daniel. As propostas acima são só ponto de partida e várias se repetem ("empurra X casas", "+carga"). A ideia é que cada carta só faça sentido naquele personagem.
2. **Design visual das cartas:** hoje quase toda a arte é desenhada em código (SVG em `CardArt.tsx`); só as cartas da Têmis e do Akane têm arte pintada. As cartas precisam de um visual bem trabalhado: moldura por raridade, arte de cada carta e marca de exclusiva com a cor do personagem. Definir o estilo (ilustração gerada, render 3D do Meshy ou outra coisa) antes de produzir as artes.

## Pontos em aberto

- **Seraphiel:** decidido, são dois jogos (angelical e caído), veja acima. No código, a carta caída pertence à habilidade `hellsDrag` e a troca acontece no `fallIfInHell`.
- **Repetições:** várias propostas repetem "empurra X casas" ou "+carga". Vale trocar algumas por algo mais único antes de implementar.
- **Equilíbrio:** o Eco do Vazio é uma das mais fortes das já feitas. Observar nos testes.
