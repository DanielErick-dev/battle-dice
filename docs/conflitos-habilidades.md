# Conflitos entre habilidades

Estudo de 2027-01-01: cenários rodados contra o domínio e 1000 partidas de bots. Serve de lista de trabalho; cada item sai daqui quando for corrigido. Caminhos a partir de `frontend/src/game/domain/`.

## Regras gerais propostas

1. **Quem anda esbarra; quem é levado, não.** Andar é dado, passo de carta, surfe, laço e brisa: para em muralha, cristal e sapo. Empurrado, arrastado ou teleportado não ativa nada no destino.
2. **Primeiro o que está mais perto.** Na mesma casa: muralha, cristal, bicho, chão.
3. **Só vale o que está por cima:** fogo, neve, selo, marca, casa. O coberto não existe para ninguém, nem para cartas que procuram armadilha.
4. **Uma prisão por vez.** Engolido ou no Vazio está fora do tabuleiro.
5. **No máximo 2 vezes perdidas seguidas;** depois, uma garantida. (Espera o Daniel: muda o equilíbrio.)
6. **Protegido não sofre nada dos rivais,** nem em área.

Causas no código: cada movimento corta barreiras por conta própria, e `visibleHarm`, `isCovered`, `isNegativeTile` e `occupied` discordam sobre o que cobre uma casa.

## Sapo e fogo negro (decidido pelo Daniel)

O fogo espanta o sapo: ele cospe quem estiver dentro e foge em chamas para a próxima casa de sapo livre; lá continua queimando e não engole ninguém. Na vez dela, a Morwen arranca o fogo com uma magia (1 de energia); se não fizer isso, ele vira cinzas no fim daquela vez.

## Bugs

- Portal da Fenda e Mãos da Cova: caminho de 127 casas, e o Zarek cai na própria fenda (`characters/necromancer/cards.ts`).
- Armadilha sob fogo escarlate ainda dispara com Mãos da Cova e é devorada pela Fenda Faminta (`board/visibleHarm.ts`).
- No Vazio com dado invertido, a vítima anda para trás e o Zarek não recebe o dado (`handlers/turnCommands.ts`).
- Pedágio pendente e a pessoa continua andando: Akane e Bjorn com Avalanche. Akane engolida gasta o Passo de Brasa.
- Alquimista: Passo Catalítico e Contaminação atravessam o sapo; casa sob fogo negro conta como ativa; portal invertido ignora teia e lobo.
- Auric surfa por cima do sapo (`characters/auric/tide.ts`).
- Portal Místico com lobo e Portal do Firmamento com teia: a carta é gasta e a pessoa não entra (`cards/blocker.ts`).
- Dono engolido anda com laço e brisa (`characters/tenzai/elements.ts`, `characters/zarek/apex.ts`).
- Muralha com sapo ou cristal atrás perde menos vida do que devia (`handlers/turnCommands.ts`).

## Estranho, com recomendação

- Lobo morde o líder preso a cada vez perdida: uma vez por prisão.
- Empurrado sobre esqueleto duela: não duelar se foi levado.
- Colosso não segura fogo, neve, portal do inferno, inversão nem sapo: resistir a tudo que está no chão.
- Assobio em quem está na neve junta as duas prisões: o sapo tira da neve.
- Decreto e Justiça Cega ignoram armadura.
- Necromante na teia renasce longe e puxa o parceiro: renascer rompe a teia.
- Empurrãozinho em aliado engolido gasta energia à toa: recusar o alvo.
- Neve da Fada tira o efeito bom da casa de aliados dela.
- Brisa pode dar a vitória ao Tenzai com o dado do rival: parar uma casa antes.

## Kits novos

- Monge: cada casa vale uma vez nos trancos; teto na Fúria.
- Cronos: Paradoxo volta só posição, energia e vezes perdidas; mundo parado, nenhuma reação funciona.
- Disputa pelo mesmo dado: rola, rola de novo, um único ladrão (o que armou primeiro), anda.
- Metades e dobros não acumulam: vale o mais forte.
- Raiz e Trator: sai na terceira tentativa; ser levado à força solta a raiz. Não nascem sobre sapo, muralha ou cristal.
- Interceptadores juntos: só um age, o que armou primeiro.
- Ponto de Retorno: só volta carta que está no cemitério; sem alvo válido, devolve a energia.
- Festa do Vinicius: no máximo 3 convidados.
