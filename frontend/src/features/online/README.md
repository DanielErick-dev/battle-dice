# online: salas, partida pela internet, perfil e replay

Só aparece com um servidor configurado (`NEXT_PUBLIC_API_URL`, ver `lib/api/url.ts`). Sem ele o jogo continua inteiro offline.

| Rota                   | Tela                                       | O que faz                                                                    |
| ---------------------- | ------------------------------------------ | ---------------------------------------------------------------------------- |
| `/online`              | `OnlineScreen`                             | Voltar à partida em andamento, criar sala, entrar por código, salas públicas |
| `/sala?codigo=ABCD`    | `RoomScreen` → `RoomLobby` → `OnlineMatch` | O lobby, a partida e o lobby de novo                                         |
| `/perfil`              | `ProfileScreen`                            | Nome, conta, desempenho, últimas partidas, ranking                           |
| `/replay?partida=<id>` | `ReplayScreen`                             | Uma partida online terminada, assistida de novo                              |

- **Lobby**: pergunta as novidades a cada 1,5 s. Isso também avisa o servidor que a pessoa ainda está ali; quem some por 90 s perde o lugar.
- **Jogador neste computador**: quem está na sala senta um amigo na própria tela, só com o nome. A tela mostra a mão de quem joga (ou do próximo dos dois, enquanto o rival joga), e as abas acima da mão deixam colegas de time espiarem a do outro. Se ficarem em times diferentes, a sala avisa, porque um vê as cartas do outro.
- **Amigos** (`friends/`): cada conta escolhe um **@** único no perfil, e é por ele que os outros a acham. `FriendsPanel` (em `/online` e `/perfil`) mostra pedidos, convites para salas, quem está online ou jogando e o perfil de cada amigo; O botão **Jogar** ao lado de quem está online chama a pessoa para a sala em que você espera, ou abre uma nova. `InviteFriends`, dentro da sala, chama quem está por perto e adiciona quem está na mesa sem precisar do @. `FriendNotices` (no `app/layout.tsx`) mostra convites e pedidos por cima do menu principal, da montagem da partida, dos personagens, das cartas e das configurações; dentro de uma partida ou sala ele não aparece. As telas perguntam a cada 5 s (o aviso, a cada 15 s), e isso também mostra a pessoa como online. Convidado não tem amigos: perderia tudo com o cookie.
- **Partida**: é o `MatchTable` normal. O que muda é a ponta: um `RoomConnection` (`match/model/`) sobre o `RemoteGameClient`, com o assento preso. As jogadas esperam o tabuleiro 3D carregar (`held` + `store.release()`).
- **Sem pausa no online**: ninguém para o relógio dos outros.
- **Replay**: antes de tocar, confere se as regras de hoje ainda chegam ao mesmo vencedor (`model/playable.ts`). Uma regra mudada depois pode tornar uma partida antiga impossível de refazer.
- A conta fica em `features/account/` (`session.ts`): convidado, login, cadastro e, se o servidor tiver (`GET /auth/ways`), o login pelo Organizador. O convidado que cria conta continua com o mesmo histórico.
- **Login pelo Organizador**: o botão leva para lá, e a volta é em `/entrar` (`account/ui/ReturnScreen`), que termina o login e devolve a pessoa à página de onde saiu (`account/trip.ts`), como a sala de um amigo. Com ele ligado, o perfil do convidado não mostra desempenho nem histórico; as partidas aparecem se ele entrar numa conta nova.

## O acampamento do lobby (`camp/`)

Quem espera na sala fica em volta de uma fogueira de noite. O chão (`CampGround`) mistura fotos de campo, terra pisada e cinza; a grama são tufos de lâminas de verdade (`Turf`); os troncos (`log.ts`) e as barracas (`tent.ts`, `canvasCloth.ts`) são malhas feitas por código. `NightSky.tsx` guarda o céu e as cores da noite.

- **Vida:** `moods.ts` (com teste) sorteia o que cada um faz enquanto espera (parado, mãos no fogo, conversa com o vizinho) e `Gaze.tsx` vira a cabeça para o fogo, para quem está do lado ou para fora do quadro.
- **Gestos:** os botões mandam um gesto pela presença da sala; o mesmo elenco de gestos vale na partida, se a pessoa ligar em Configurações.
- Fora da tela a cena para de desenhar.
