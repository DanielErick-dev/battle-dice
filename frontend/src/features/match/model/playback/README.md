# playback: transformar eventos em animação

O engine devolve o estado novo **de uma vez** (o jogador já está na casa 42).
Mas a tela precisa _contar a história_ em ordem: o dado gira, o boneco anda casa por casa, a armadilha dispara.

Cada `GameEvent` vira uma lista de **passos**:

```ts
interface PlaybackStep {
  apply: (view: MatchView) => MatchView; // como a tela muda neste passo
  durationMs: number; // quanto tempo segura antes do próximo
}
```

O `matchStore` executa os passos um atrás do outro e, no fim, encaixa a tela no estado real (`syncStep`).

**Log de batalha:** o `updateSteps` monta a fila de uma jogada e grava cada evento em `view.log` junto com o **primeiro passo** dele (`logged`). Assim o log nunca adianta o que ainda vai aparecer na tela e não cria passos novos (o tempo da animação continua igual). O texto em português de cada evento fica em `ui/battleLog/`.

## Arquivos

- `index.ts`: o roteador. Junta os handlers de todos os arquivos num mapa `evento → função`.
- `types.ts`: `PlaybackStep` e o tipo `StepHandlers`, que obriga a existir um handler por evento.
- `helpers.ts`: pequenas funções reaproveitadas, como "efeito em cima da casa do jogador".
- Por tema: `turn.ts` (dado, andar, turnos), `tiles.ts` (casas e armadilhas), `cards.ts`, `abilities.ts`.
- `together.ts`: o que acontece igual com vários jogadores seguidos (empurrões, redemoinhos do Dilúvio, vezes perdidas no salto do Leviatã) toca num passo só, não um por um.
- Por personagem (os mesmos nomes de `game/domain/`): `fairy.ts`, `seraphiel.ts`, `bjorn.ts`, `kage.ts`, `specters.ts`, `seals.ts`, `arrowRain.ts`, `cardGamble.ts`.

## Exemplo de leitura

Em `fairy.ts`, procure `winterSpread`. Ele recebe o evento (quais casas congelaram) e devolve os passos que mostram o gelo avançando.

## Adicionando um evento

1. Crie o evento em `game/domain/events.ts`.
2. O TypeScript vai acusar erro no `index.ts` ("falta a chave X").
3. Adicione o handler no arquivo do tema certo.

## O quadro congelado

`heldFrame.ts` para o tempo um instante antes de um golpe de habilidade ou triunfo acertar, com a câmera chegando um pouco mais perto, e solta tudo em seguida. Só golpe grande para o mundo: armadilha e carta comum não. `blowOf` diz em que passo e em que instante cada golpe acerta; para um golpe novo, acrescente o evento ali.
