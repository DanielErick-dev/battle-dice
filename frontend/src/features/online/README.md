# online: salas, partida pela internet, perfil e replay

Só aparece com um servidor configurado (`NEXT_PUBLIC_API_URL`, ver `lib/api/url.ts`). Sem ele o jogo continua inteiro offline.

| Rota                   | Tela                                       | O que faz                                                                    |
| ---------------------- | ------------------------------------------ | ---------------------------------------------------------------------------- |
| `/online`              | `OnlineScreen`                             | Voltar à partida em andamento, criar sala, entrar por código, salas públicas |
| `/sala?codigo=ABCD`    | `RoomScreen` → `RoomLobby` → `OnlineMatch` | O lobby, a partida e o lobby de novo                                         |
| `/perfil`              | `ProfileScreen`                            | Nome, conta, desempenho, últimas partidas, ranking                           |
| `/replay?partida=<id>` | `ReplayScreen`                             | Uma partida online terminada, assistida de novo                              |

- **Lobby**: pergunta as novidades a cada 1,5 s. Isso também avisa o servidor que a pessoa ainda está ali; quem some por 90 s perde o lugar.
- **Partida**: é o `MatchTable` normal. O que muda é a ponta: um `RoomConnection` (`match/model/`) sobre o `RemoteGameClient`, com o assento preso. As jogadas esperam o tabuleiro 3D carregar (`held` + `store.release()`).
- **Sem pausa no online**: ninguém para o relógio dos outros.
- **Replay**: antes de tocar, confere se as regras de hoje ainda chegam ao mesmo vencedor (`model/playable.ts`). Uma regra mudada depois pode tornar uma partida antiga impossível de refazer.
- A conta fica em `features/account/` (`session.ts`): convidado, login, cadastro e, se o servidor tiver (`GET /auth/ways`), o login pelo Organizador. O convidado que cria conta continua com o mesmo histórico.
- **Login pelo Organizador**: o botão leva para lá, e a volta é em `/entrar` (`account/ui/ReturnScreen`), que termina o login e devolve a pessoa à página de onde saiu (`account/trip.ts`), como a sala de um amigo. Com ele ligado, o perfil do convidado não mostra desempenho nem histórico; as partidas aparecem se ele entrar numa conta nova.
