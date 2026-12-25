# match/ui: o HUD da partida

HTML e CSS por cima da cena 3D. Lê a `MatchView` e manda cliques para o `matchStore`.

| Pasta ou arquivo  | O que tem                                                                                             |
| ----------------- | ----------------------------------------------------------------------------------------------------- |
| `MatchScreen.tsx` | Prepara a partida local (roster, save, replay). A tela em si é o `screen/MatchTable.tsx`.             |
| `screen/`         | `MatchTable` (a tela, usada também pela TV da festa), hooks dela e os painéis maiores.                |
| `abilities/`      | O que "Usar" faz em cada habilidade que pergunta algo. Tem README próprio.                            |
| `battleLog/`      | O texto do log: um mapa tipado `evento → linha`, um arquivo por tema, como em `model/playback/`.      |
| `hud/`            | Dado, jogadores, ampulheta, banner. O texto do banner fica em `hud/effectCopy/`, um arquivo por tema. |
| `cards/`          | Mão, overlays e cartas. A arte desenhada fica em `cards/art/`, um arquivo por dono.                   |

## Fim de partida

`screen/EndOfMatch.tsx` conduz as etapas: o tabuleiro por um instante (o banner "VITÓRIA!"), o pódio (`hud/ChampionScreen.tsx`) e, se pedirem, os prêmios e números (`hud/EndGamePanel.tsx`) por cima dele. O celular do modo festa mostra só o `EndGamePanel`.

- **Quem fica onde:** `game/domain/stats/standings.ts` ordena por quão longe cada um chegou; empatados dividem a colocação.
- **O pódio** é um canvas próprio (`scene/podium/`). Enquanto ele cobre a tela, a cena do tabuleiro fica invisível (`scene/SceneCurtain.tsx`), para a placa de vídeo não desenhar as duas. Sem clipe `victory` nem `showcase`, o campeão pula em código (`podiumMotion.ts`) e os outros ficam curvados, respirando devagar.

## Personagem ou evento novo

Os registros são exaustivos: o TypeScript acusa o que falta.

- Evento novo: uma entrada em `battleLog/<tema>.ts` (ou em `silent.ts`, se ele não aparece no log).
- Efeito novo (`TileEffectKind`): uma entrada em `hud/effectCopy/<tema>.ts`.
- Carta nova: uma entrada em `cards/art/<dono>.tsx` e uma cor em `CARD_PALETTE`.

## Testes de texto

`EffectBanner.test.ts`, `battleLog.characterization.test.ts` e `CardArt.test.ts` guardam a saída atual em snapshots, um caso por ramo.
Se um texto mudar de propósito, rode `npx vitest run -u` e confira o diff do snapshot.
