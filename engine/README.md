# engine: as regras para o servidor

Serviço Node pequeno, **sem estado e sem banco**. O FastAPI manda o estado de uma partida e um comando; ele devolve o estado novo. Roda o mesmo TypeScript do navegador (`frontend/src/game`), então uma regra nova é escrita uma vez só.

| Rota            | O que faz                                                                                                                                                          |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `POST /matches` | Monta uma partida nova (tabuleiro, personagens, nomes, semente)                                                                                                    |
| `POST /apply`   | Aplica um comando. Devolve estado, eventos, estatísticas, de quem é a vez, **quanto tempo a animação leva** e a visão de cada jogador (sem os segredos dos outros) |
| `POST /project` | A visão de um jogador, sem jogar nada (entrada e ressincronização)                                                                                                 |
| `POST /bot`     | A jogada do computador para quem está sendo esperado                                                                                                               |
| `POST /timeout` | O que acontece com quem estourou o tempo: perde a vez, ou a pergunta é respondida por ele                                                                          |
| `POST /status`  | Acabou? Quem venceu? Quem deve agir?                                                                                                                               |
| `GET /catalog`  | Tabuleiros, mapas e personagens que existem, e o nível que abre os bloqueados                                                                                      |

- **Versão das regras:** `POST /matches` devolve a `RULES_VERSION` com que a partida nasceu, e a API a manda de volta no cabeçalho `X-Rules-Version`. Se o engine já for outro, ele responde 409 em vez de jogar um estado que não entende.
- `src/rules.ts` são as funções; `src/server.ts` é só o HTTP.
- O `animationMs` vem do próprio playback da tela (`updateSteps`): é assim que o servidor sabe quando o bot pode jogar sem atropelar a animação.
- O build (`rolldown`) junta tudo num arquivo, `dist/server.mjs`, sem dependências.
- **Não exponha a porta 4100 na internet**: ele confia em quem chama, e só a API deve chamar.
- Os testes jogam uma partida inteira de bots com cada personagem.
