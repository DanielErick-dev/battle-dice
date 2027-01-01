# Conflitos entre habilidades

Estudo de 2027-01-01: cenários rodados contra o domínio e 1000 partidas de bots. Serve de lista de trabalho; cada item sai daqui quando for corrigido. Caminhos a partir de `frontend/src/game/domain/`.

## Regras gerais

As regras 1 a 4 e 6 já valem e estão em [regras.md](regras.md) (Movimento, Ordem das coisas ao parar numa casa, BLOQUEADO). No código, o que barra quem anda está em `board/barriers.ts` e o que cobre uma casa em `board/cover.ts`. Falta:

- **No máximo 2 vezes perdidas seguidas;** depois, uma garantida. (Espera o Daniel: muda o equilíbrio.)

## Sapo e fogo negro (decidido pelo Daniel)

O fogo espanta o sapo: ele cospe quem estiver dentro e foge em chamas para a próxima casa de sapo livre; lá continua queimando e não engole ninguém. Na vez dela, a Morwen arranca o fogo com uma magia (1 de energia); se não fizer isso, ele vira cinzas no fim daquela vez.

## Para decidir

- Protegido não sofre nada, mas duas coisas ainda passam, como as regras dizem: a profecia do Escriba (só escreve) e a Dívida do Inferno já marcada.
- Casa coberta não existe para ninguém, mas a neve deixa a casa boa agir para os colegas da Fada. O fogo, negro ou escarlate, continua tapando até para os colegas de quem acendeu.

## Kits novos

- Monge: cada casa vale uma vez nos trancos; teto na Fúria.
- Cronos: Paradoxo volta só posição, energia e vezes perdidas; mundo parado, nenhuma reação funciona.
- Disputa pelo mesmo dado: rola, rola de novo, um único ladrão (o que armou primeiro), anda.
- Metades e dobros não acumulam: vale o mais forte.
- Raiz e Trator: sai na terceira tentativa; ser levado à força solta a raiz. Não nascem sobre sapo, muralha ou cristal.
- Interceptadores juntos: só um age, o que armou primeiro.
- Ponto de Retorno: só volta carta que está no cemitério; sem alvo válido, devolve a energia.
- Festa do Vinicius: no máximo 3 convidados.
