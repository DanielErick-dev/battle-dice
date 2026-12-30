# Balanceamento (simulação com bots)

`npm run balance` (dentro de `frontend/`) joga partidas só de bots no Torneio do Poder e mostra a taxa de vitória de cada habilidade. Mude a amostra com `MATCHES=2000 PLAYERS=4 npm run balance` (`FROM=2000` começa em outra partida, para dividir a amostra em execuções paralelas).

O bot (`game/domain/bots/simpleBot.ts`) é simples: responde os avisos, joga a carta mais rara que for válida, usa a habilidade e rola. Desde 06/12 cada kit tem a escolha que faz sentido para ele antes da mais simples: o Necromante ressuscita as cartas mais raras do descarte, a Arqueira atira nos oponentes ao alcance, o Coringa usa a fortuna quando ninguém está ao alcance, a Kage acende fogo negro, o Tenzai dobra o elemento que ainda falta na órbita e o Zarek solta o que o Vazio guarda à frente do líder. Mesmo assim os números medem o **poder bruto** de cada kit, não o de um jogador esperto.

A coluna `usesPerMatch` diz quantas vezes a habilidade foi usada por partida. **Zero quer dizer que o bot nunca usa o kit** (falha do bot, não do kit); Têmis e Vinicius ficam em zero porque a habilidade deles dispara sozinha.

## Rodada de 28/12/2026: solo, 1 contra 1 e equipes

4500 partidas de 4 (esperado 25%), 3000 de 1 contra 1 (esperado 50%) e 2000 de equipes (média 43,8%: a amostra mistura 2 e 3 times). Margem de erro: cerca de 1,5 ponto nas de 4, 3 no 1 contra 1 e 2 em equipes.

**O medidor estava errado para o Seraphiel.** Quando ele cai, a habilidade muda de nome, e as vitórias do Anjo Caído não eram contadas para ninguém. Os números dele nas rodadas abaixo (12 a 16%) e o aviso de que ele era o mais fraco em duplas (27%) **não valem**. O simulador agora conta pelo personagem sorteado.

| Personagem  | 4 jogadores | 1 contra 1 | Equipes |
| ----------- | ----------- | ---------- | ------- |
| Auric       | 59,3%       | 67,5%      | 55,6%   |
| Bjorn       | 53,0%       | 61,2%      | 63,0%   |
| Fada        | 42,2%       | 63,4%      | 48,0%   |
| Seraphiel   | 38,9%       | 77,6%      | 48,5%   |
| Monge       | 34,3%       | 54,0%      | 40,1%   |
| Tenzai      | 33,5%       | 65,3%      | 40,5%   |
| Morwen      | 33,4%       | 69,9%      | 50,3%   |
| Alquimista  | 31,0%       | 53,4%      | 51,1%   |
| Akane       | 27,8%       | 53,4%      | 45,4%   |
| Arqueira    | 21,3%       | 46,5%      | 48,3%   |
| Kage        | 20,3%       | 48,4%      | 35,4%   |
| Guardião    | 18,8%       | 30,7%      | 36,4%   |
| Zarek       | 18,7%       | 46,9%      | 40,0%   |
| Encantadora | 16,7%       | 47,1%      | 45,2%   |
| Têmis       | 15,0%       | 40,7%      | 41,8%   |
| Necromante  | 13,5%       | 36,4%      | 37,5%   |
| Escriba     | 11,9%       | 43,9%      | 44,9%   |
| Vinicius    | 11,6%       | 40,3%      | 34,8%   |
| Cronos      | 8,5%        | 38,0%      | 39,4%   |
| Alva        | 6,8%        | 31,1%      | 39,3%   |
| Coringa     | 5,7%        | 32,9%      | 31,9%   |

**Leitura**

- **Fortes demais em tudo:** Auric e Bjorn, pelos mesmos motivos de antes (água permanente que recarrega a habilidade; imune em cerca de 60% do tempo).
- **Fortes no 1 contra 1:** Seraphiel e Morwen. Com um rival só, arrastar para o inferno e prender com as feras não têm com quem se dividir.
- **Fracos em tudo:** Coringa, Alva, Cronos, Guardião e Vinicius. Cronos e Vinicius têm kit novo proposto em `propostas-kits.md`.
- **Coringa caiu de 14,8% para 5,7%:** desde 24/12 a aposta exige 2 de energia e uma carta. O bot gasta a energia em cartas antes, e os usos por partida foram de 16 para 4. Parte da queda é do bot, então vale confirmar jogando.
- **Em equipes** o Bjorn dispara (63%) e o Auric vem atrás; no fundo ficam Coringa, Vinicius, Kage e Guardião. O resto fica perto da média.

**Propostas (nada foi mudado)**

| Personagem | Proposta                                                   | Por quê                                         |
| ---------- | ---------------------------------------------------------- | ----------------------------------------------- |
| Auric      | A água seca depois de 6 rodadas                            | Hoje ela só acumula                             |
| Bjorn      | Carga do Indomável de 2 para 3                             | Abre uma janela para ser atingido               |
| Seraphiel  | No 1 contra 1, a Garra do inferno leva carga 9 em vez de 7 | Só mexe onde está forte                         |
| Morwen     | No 1 contra 1, o lobo dura 3 rodadas em vez de 4           | O rival é sempre o líder caçado                 |
| Coringa    | A aposta pede a carta **ou** a energia, não as duas        | Volta a poder apostar toda vez                  |
| Alva       | A Sobrecarga dispara com mais de 4 cartas, não 5           | Ela alcança mais mãos; o kit todo depende disso |

## Morwen: versão A escolhida em 29/12/2026

Só partidas com ela na mesa: 1000 de 4 jogadores (esperado 25%) e 1500 de 1 contra 1 (esperado 50%).

| Versão | O que muda                                                                                                                  | 4 jogadores | 1 contra 1 |
| ------ | --------------------------------------------------------------------------------------------------------------------------- | ----------- | ---------- |
| Atual  | nada                                                                                                                        | 37,0%       | 68,4%      |
| A      | lobo, teia e sapo duram 3 rodadas em vez de 4                                                                               | 26,5%       | 59,8%      |
| B      | A, e: lobo arrasta 3 (era 4) e aceita 3 de energia (era 4); teia puxa 3 (era 5); sapo cospe 6 (era 10) e o girino 3 (era 5) | 19,9%       | 51,3%      |

O Daniel ficou com a **A**. Medida de novo já no jogo: **27,2%** com 4 e **60,0%** no 1 contra 1.

## Guardião das Sombras: mão na sombra (29/12/2026)

Invisível, ele rouba 2 de energia de cada rival por quem passar. Mesma amostra: **19,7%** com 4 jogadores e **34,3%** no 1 contra 1 (antes, 18,8% e 30,7%). Ajuda, mas ele continua abaixo da média.

## Rodada de 06/12/2026, depois do conserto do bot (2000 partidas de 4; o esperado é ~25% cada)

| Habilidade                       | Vitórias | Usos por partida |
| -------------------------------- | -------- | ---------------- |
| Domínio Abissal (Auric)          | 58,5%    | 20,7             |
| Indomável (Bjorn)                | 48,7%    | 13,3             |
| Grande Inversão (Alquimista)     | 43,3%    | 11,3             |
| Florescimento Feérico (Fada)     | 42,4%    | 6,8              |
| Fúria Adormecida (Monge)         | 40,8%    | 9,1              |
| Domínio dos 4 Elementos (Tenzai) | 37,6%    | 9,9              |
| Zona de Incêndio (Akane)         | 33,4%    | 7,8              |
| O Vazio (Zarek)                  | 22,3%    | 6,2              |
| Chuva de Flechas (Arqueira)      | 21,7%    | 12,1             |
| Despertar Ocular (Kage)          | 20,6%    | 8,5              |
| Bênção do Serafim                | 16,3%    | 7,7              |
| Veredito Silencioso (Têmis)      | 14,8%    | reativa          |
| Aposta do Coringa                | 14,8%    | 16,4             |
| Roubo de Face (Guardião)         | 14,1%    | 8,6              |
| Capina (Vinicius)                | 13,4%    | passiva          |
| Ressurreição (Necromante)        | 10,9%    | 7,8              |
| Contrato Envenenado (Escriba)    | 10,7%    | 11,8             |
| Levitação (Morwen)                | 9,0%     | 10,0             |
| Engrenagem do Tempo (Cronos)     | 9,0%     | 5,5              |
| Conjuração Dupla (Encantadora)   | 6,6%     | 16,5             |
| Pulso Eletromagnético (Alva)     | 6,4%     | 7,0              |

**Leitura:** o conserto do bot subiu Arqueira (9 → 22%), Zarek (15 → 22%), Coringa (10 → 15%) e Necromante (6,5 → 11%). Os que sobram no topo somam movimento ou imunidade: o Auric encurta o próprio ciclo com o pedágio (+1 carga por rival encharcado) e as casas alagadas são permanentes; o Bjorn fica imune ~60% do tempo (Indomável dura 3 turnos e recarrega em 2). Os do fundo (Alva, Encantadora, Cronos, Bruxa) não dão movimento próprio: atrapalhar um rival ajuda os outros dois. Os números ficam com o Daniel.

## Rodada de 14/11/2026 (2000 partidas de 4; o esperado é ~25% cada)

| Habilidade                       | Vitórias |
| -------------------------------- | -------- |
| Domínio dos 4 Elementos (Tenzai) | 53,5%    |
| Fúria Adormecida (Monge)         | 47,3%    |
| Florescimento Feérico (Fada)     | 45,7%    |
| Zona de Incêndio (Akane)         | 43,8%    |
| Indomável (Bjorn)                | 32,2%    |
| Despertar Ocular (Kage)          | 25,6%    |
| Veredito Silencioso (Têmis)      | 25,2%    |
| Canhão de Plasma (Alva)          | 23,2%    |
| Aposta do Coringa                | 20,7%    |
| Aparições Espectrais (Guardião)  | 17,6%    |
| Capina (Vinicius)                | 17,4%    |
| Escritura dos 4 Selos (Escriba)  | 16,8%    |
| Transmutação (Alquimista)        | 16,6%    |
| Engrenagem do Tempo (Cronos)     | 16,1%    |
| O Vazio (Zarek)                  | 15,7%    |
| Levitação Carmesim (Morwen)       | 13,1%    |
| Maré Purificadora (Auric)        | 11,9%    |
| Bênção do Serafim                | 11,3%    |
| Chuva de Flechas (Arqueira)      | 9,9%     |
| Conjuração Dupla (Encantadora)   | 9,4%     |
| Ressurreição (Necromante)        | 9,0%     |

**Leitura:** o que anda mais (dado dobrado, triplicado, neve que leva, fogo que segura os outros) domina. O Tenzai saiu forte demais: o Dado de Combustão (×2 e vez extra) e o Sequestro de Brisa (anda o 6 roubado) somam muito movimento. Candidatos a ajuste: combustão só no 6, ou sem a vez extra.

## Encantadora "Marionetista" (12/12/2026)

Simulação de bots, 200 partidas de 4 (esperado ~25% cada), depois do kit novo:

| Habilidade                   | Vitórias               | Usos por partida |
| ---------------------------- | ---------------------- | ---------------- |
| Baile Carmesim (Encantadora) | **33,3%** (antes 6,6%) | 19,3             |

**Leitura:** passou do pior para um pouco acima da média. O Baile está saindo muito (19 vezes por partida), porque cada rolagem de encantado dá +1 de carga e o encanto acumula. Se ficar forte demais na mesa, os botões mais diretos são: +1 de carga só na primeira rolagem de cada encantado por rodada, ou o encanto do Baile renovando +1 em vez de +2. Os números ficam com o Daniel.

## Rodada da noite de 12/12/2026 (2000 partidas de 4; o esperado é ~25% cada)

Depois de duas mudanças: o "Alagar casa" do Auric passou a recarregar (3 turnos dele) e o encanto da Encantadora passou a pegar também quando **ela** para a até 2 casas de alguém.

| Habilidade                       | Vitórias                | Usos por partida |
| -------------------------------- | ----------------------- | ---------------- |
| Baile Carmesim (Encantadora)     | **51,4%** (antes 33,3%) | 25,6             |
| Indomável (Bjorn)                | **50,8%**               | 13,5             |
| Domínio Abissal (Auric)          | **46,3%** (antes 58,5%) | 20,6             |
| Grande Inversão (Alquimista)     | **44,6%**               | 12,0             |
| Florescimento Feérico (Fada)     | **43,3%**               | 6,9              |
| Fúria Adormecida (Monge)         | 36,3%                   | 9,4              |
| Domínio dos 4 Elementos (Tenzai) | 34,7%                   | 10,2             |
| Zona de Incêndio (Akane)         | 29,4%                   | 8,1              |
| Despertar Ocular (Kage)          | 21,6%                   | 8,7              |
| Chuva de Flechas (Arqueira)      | 20,3%                   | 12,3             |
| O Vazio (Zarek)                  | 19,2%                   | 6,5              |
| Bênção do Serafim                | 16,3%                   | 7,7              |
| Aposta do Coringa                | 12,2%                   | 16,8             |
| Veredito Silencioso (Têmis)      | 12,0%                   | reativa          |
| Capina (Vinicius)                | 11,4%                   | passiva          |
| Roubo de Face (Guardião)         | 11,2%                   | 8,5              |
| Contrato Envenenado (Escriba)    | 10,2%                   | 12,1             |
| Ressurreição (Necromante)        | 9,5%                    | 7,7              |
| Distorção do Tempo (Cronos)      | 7,1%                    | 5,4              |
| Levitação (Morwen)                | 7,0%                    | 10,4             |
| Pulso EMP (Alva)                 | 5,3%                    | 7,1              |

### Fortes demais, para verificar (entre os que já foram refeitos)

- **Encantadora (51%)**: o encanto nos dois sentidos fez o Baile sair 25 vezes por partida. Botões: +1 de carga só na primeira rolagem de cada encantado por rodada, ou o Baile renovando +1 rodada em vez de +2.
- **Bjorn (51%)**: Indomável segue forte desde a rodada de 06/12.
- **Auric (46%)**: caiu 12 pontos com a recarga do alagamento, mas segue acima. Próximos botões: o redemoinho do Domínio Abissal puxando só a até 5 casas, ou o pedágio da água sem tirar energia.
- **Alquimista (45%)** e **Fada (43%)**: acima da média, mas o Daniel já disse que vai baixar todos juntos depois.

### Os mais fracos (candidatos ao próximo rework)

Alva (5%), Morwen (7%), Cronos (7%), Necromante (10%), Escriba (10%), Guardião (11%).
