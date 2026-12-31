# Afrodite: kit "Marionetista"

Status: **aprovado pelo Daniel em 12/12/2026**, em implementação.
Direção: controle por encanto. A ideia do "Grimório" do Gemini foi descartada porque ficava parecendo contabilidade.

## 1. Como alguém fica encantado

- Quem **termina o movimento a até 2 casas dela**, para frente ou para trás, fica encantado por **+2 rodadas** (soma ao que já tinha). Vale nos dois sentidos: quando **ela** para perto de rivais, todos eles ao alcance ficam encantados de uma vez. Só passar perto não conta.
- Quem **mira nela** com carta ou habilidade e ainda não está encantado: o ataque acontece normalmente, e quem atacou fica encantado por **2 rodadas**.
- No visual, o encantado ganha uma rosa vermelha na cabeça e uma corda de seda carmesim, amarrada no peito dele, liga ele à mão dela.

## 2. Duração

- **O encanto acumula:** cada novo encanto soma as rodadas dele às que faltam.
- Sair de perto dela não quebra o encanto.
- **Proteções** (Indomável, Susanoo, armadura, Convergência, Égide) impedem que o encanto pegue, mas **não quebram** um encanto que já pegou.
- A Erva Curativa não quebra o encanto. **Só a Erva fundida (Elixir da Vida) quebra.**

## 3. Passiva (enquanto o rival está encantado)

- **"Amor, você não pode atacar quem ama":** o encantado pode mirar nela, mas o ataque se perde, e ela ganha **+2 de energia**. Quem esquece que está encantado se lasca.
- Toda vez que um encantado rola o dado, ela ganha **+1 de carga**.
- O encantado ainda pode atacar os outros normalmente.

## 4. Ativa: Baile Carmesim (carga 5)

- Para cada encantado, ela escolhe **1, 2, 3 ou 4 casas para frente ou para trás**. Ele anda até lá, um de cada vez, e a casa onde ele parar faz efeito.
- É aqui que mora a estratégia: jogar alguém numa armadilha, ou numa casa boa que a Inversão da Alquimista virou contra ele.
- Cada encantado **perde 1 casa na próxima rolagem** (fica tonto da dança).
- O Baile **não aumenta o encanto** (mudou em 25/12/2026; antes dava +2 rodadas).
- Se ninguém estiver encantado, a habilidade fica **inativa**, como o Arrastar ao Inferno.

## 5. Cartas exclusivas

| Carta                      | Raridade · custo            | Efeito                                                                                                                                                                             |
| -------------------------- | --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Beijo Encantado**        | Rara · 2                    | Mira um rival: ele fica encantado por **4 rodadas** (soma ao que já tinha).                                                                                                        |
| **Valsa Forçada**          | Incomum · 2                 | Dois encantados trocam de lugar: o encantado mais à frente e o mais atrás. Precisa de 2 encantados.                                                                                |
| **Coração Emprestado**     | Incomum · 0                 | Ela tira **até 5 de energia** do encantado mais rico e usa para pagar uma carta: não conta como a carta do turno. Só aparece disponível se algum encantado tiver energia.          |
| **Escudo de Amor**         | Rara · 2                    | **Secreta**: ninguém vê que ela jogou. Para os outros, aparece só uma carta virada. O próximo ataque mirado nela acerta um encantado no lugar dela. Funciona como carta armadilha. |
| **Grande Baile** (Triunfo) | Épica · 5 + queimar 1 carta | Todos os rivais ficam encantados por **5 rodadas**. Depois ela escolhe para onde cada um anda: **até 10 casas**, para frente ou para trás.                                         |

Como a raridade e o custo foram medidos: o Beijo é um encanto longo à distância, e por isso é Rara. A Valsa só funciona com 2 encantados, e por isso é Incomum. O Coração custa 0 porque a energia dele vem do rival. O Escudo é Rara porque é uma armadilha escondida. O Grande Baile é o triunfo mais forte, e por isso pede o custo máximo e mais uma carta queimada.

## 6. Interações

- Contra a Têmis armada, a Têmis julga primeiro (como sempre).
- O Escudo de Amor só desvia ataques de quem **não** está encantado. Ataque de encantado já se perde sozinho, sem gastar o escudo.
- Se houver um encantado (que não seja o próprio atacante), ele recebe o golpe. Sem ninguém, o escudo **bloqueia** o ataque e se gasta (mudado no playtest de 20/12: antes ele ficava parado e o golpe passava, o que no 1×1 o tornava inútil).
- No Baile e no Grande Baile, quem para perto dela não ganha mais encanto pela parada: o próprio Baile já renova.

## Visual, animação e voz

- Modelo novo (Crimson Valkyrie, 2026-12-12), com clipes próprios: `idle` (respira e olha para os lados), `run`, `intro` (anda com a bolsa), `cast` (dança rítmica "Not Your Mom", no Baile Carmesim) e `dance` (Cherish Pop Dance, no Grande Baile, tocada como reação). Ela cai, senta e pula a muralha com os clipes compartilhados.
- Intro no menu: ela sai de baixo dos arcos, de dentro do parapeito, e anda até o centro do círculo com a bolsa do Meshy no antebraço esquerdo, a mão na cintura e a outra passando pelo cabelo (`introWalk`, `introBag`, `Handbag.tsx`). No fim, manda um beijo.
- Habitat (`crimsonSanctuary`): um salão à meia-noite. Do santuário do Meshy ficaram só os três arcos góticos; em código: cortinas de veludo que se abrem quando ela entra, piso de mármore preto que a reflete (só com efeitos altos), rosa e runas de ouro com luz carmesim pulsando como um coração, candelabros com chamas vivas e pétalas no chão. A cada 11 s passa uma rajada, que mexe com tudo isso junto (`petalWind.ts`).
- Rosa: a do Meshy (3 milhões de faces) reduzida no Blender para 16 mil (`props/rose-lite.glb`). Fica na cabeça de cada encantado, acima da orelha.
- Fios: em código. Saem da mão direita dela (o osso da mão, acompanhando os gestos) até o peito de cada encantado, do lado virado para ela; ficam frouxos e balançando, e esticam e brilham durante o Baile.
- Magia: no Baile, um círculo de runas gira no chão sob ela e pétalas sobem em espiral (douradas no Grande Baile); dos encantados sobem coraçõezinhos de vez em quando; o Coração Emprestado corre como contas de luz do encantado até a mão dela. O beijo tem brilho, rastro de faíscas e uma onda que se abre no peito do alvo, e o letreiro "ENCANTADO!" só aparece quando o coração chega.
- Arte das cartas: o Daniel vai gerar no Gemini (`public/cards/<id>.webp`, 500×350).
- Beijo soprado: feito no Blender (`frontend/scripts/blender/enchantress.py`: as pontas dos dedos tocam os lábios e depois a mão abre para a frente com a palma para cima). Toca no fim da intro, no Beijo Encantado e quando um encantado tenta atacá-la. Ela se vira para o alvo, um coração de rubi com aro de ouro (`rubyHeart.ts`) voa dos lábios dela até ele e se desfaz em pétalas. A câmera acompanha: nela durante o gesto, depois seguindo o coração, e no alvo enquanto os corações sobem.
- ElevenLabs: lista de falas em `docs/afrodite-vozes.md`.

## Implementação

- Domínio: `game/domain/characters/enchantress/` (encanto, Baile, cartas, testes).
- UI: no Baile e no Grande Baile a câmera vai até cada encantado e as casas ao alcance pulsam; clica-se onde ele vai cair (a própria casa = fica). No celular vira lista.
- Atualizar `regras.md`, `cartas-exclusivas.md` e o texto da habilidade.
- Simulação de bots para ver a taxa de vitória (antes: 6,6%).
