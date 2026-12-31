# contracts: o que o frontend e o backend trocam

Dois contratos, cada um gerado de quem é dono dele:

| Arquivo | Fonte | Quem lê |
|---|---|---|
| `game.schema.json` | os tipos do TypeScript | o backend (`app/contracts/game.py`) |
| `rest.schema.json` | os `schemas.py` do backend | o frontend (`src/lib/api/rest.ts`) |

**Mudou um `schemas.py`?** Rode `./generate-contracts.sh` em `backend/` e `npm run rest-types` em `frontend/`, e commite os dois arquivos. Um teste do backend e o CI falham se algum ficar velho.

`game.schema.json` é o **contrato** entre o TypeScript e o Python, em JSON Schema. Ele é **gerado**, nunca editado na mão: a fonte única são os tipos do TS.

## Por que na raiz

O contrato não é do frontend nem do backend, é dos dois. Na raiz, `frontend/` escreve e `backend/` lê, sem um apontar para dentro do outro.

## O que tem dentro

| Definição | De onde vem | Para quê |
|---|---|---|
| `GameCommand` | `game/domain/core/commands.ts` | Cada jogada que o cliente manda (`rollDice`, `playCard`…), separada pelo campo `type` |
| `CommandResult` | `game/application/gameClient.ts` | Resposta do `send`: `{ ok: true }` ou `{ ok: false, code }` |
| `GameErrorCode` | `game/domain/core/errors.ts` | Os códigos de recusa (`NOT_YOUR_TURN`…) |
| `SnapshotMessage` | `Snapshot` do `gameClient.ts` | Estado completo ao entrar/reentrar na sala |
| `GameUpdateMessage` | `GameUpdate` do `gameClient.ts` | Cada jogada aceita, com `seq` |
| `ControllerMessage` | `game/application/party/protocol.ts` | Modo festa: o que cada controle (celular ou TV) manda à sala: `join`, `command`, `resync`, `leave` |
| `PartyHostMessage` | `HostMessage` do `party/protocol.ts` | Modo festa: o que a sala manda a cada controle: `snapshot`, `joinRefused`, `update`, `commandResult`, `presence`, `closed` |
| `HostErrorCode`, `JoinRefusal` | `party/protocol.ts` | Recusas da sala antes das regras (`NOT_YOUR_SEAT`…) e da entrada (`ROOM_FULL`…) |

`state` (`GameState`) e `events` (`GameEvent[]`) saem como `OpaqueJson` (um objeto qualquer): o FastAPI só guarda e repassa, quem entende as regras é o serviço Node (opção B do [backend-plano.md](../docs/backend-plano.md)). Assim o schema não muda a cada regra nova.

O estado completo (com mãos, baralhos e o sorteio) só circula entre o FastAPI e o Node. Cada jogador recebe o `state` e os `events` já projetados para o assento dele (`projectState`/`projectEvents`, em `frontend/src/game/domain/core/projection.ts`). A forma é a mesma, então o contrato não muda.

A lista de tipos exportados fica em `frontend/src/game/application/contract.ts`; os nomes que viram raiz do schema, em `frontend/scripts/contract/generate-schema.mjs` (`ROOT_TYPES`).

## Modo festa: o servidor no lugar do anfitrião

Sem servidor, o modo festa roda num navegador só: a aba da TV é o anfitrião (`MatchHost`) e as abas dos celulares conversam com ela por um `BroadcastChannel`. Com servidor, **o FastAPI toma o lugar do `MatchHost`** (`backend/app/modules/matches/live.py`) e fala exatamente estas mensagens, cada uma num WebSocket da sala. A TV vira só mais um controle, com `role: "spectator"`.

O que o servidor faz com cada `ControllerMessage` (o mesmo que o `MatchHost` faz, ver `frontend/src/game/application/README.md`):

- `join`: guarda `clientId` → assento (o mesmo `clientId` recupera o assento; assento ocupado → `joinRefused SEAT_TAKEN`; cheio → `ROOM_FULL`; inexistente → `UNKNOWN_SEAT`). Responde `snapshot` com o estado projetado para o assento e manda `presence` para todos.
- `command`: confere que o `command.playerId` é o assento de quem mandou (senão `NOT_YOUR_SEAT`; espectador → `NOT_SEATED`; `restart` → regra da sala ou `RESTART_NOT_ALLOWED`). Passa estado + comando ao serviço Node (`applyCommand`), grava o novo estado com `seq + 1`, manda um `update` projetado para **cada** conexão e por último o `commandResult` para quem mandou, com o mesmo `requestId`.
- Uma tela pode jogar por **vários assentos** (amigos no mesmo computador): o `snapshot` traz `localPlayerIds`, a projeção soma o que cada um vê, o `command` vale para qualquer um deles e o `emote` diz de quem é no `playerId`.
- `resync`: repete os `update` depois de `sinceSeq` (se ainda tiver) ou manda um `snapshot` novo.
- `leave` ou socket fechado: libera o assento e manda `presence`.

O `to` das mensagens do anfitrião existe porque no `BroadcastChannel` todo mundo ouve tudo; no WebSocket cada conexão só recebe as suas, mas o servidor preenche o `to` igual (o cliente descarta o que não é para ele). A projeção por assento é do Node (`projectState`/`projectEvents`): o Python só repassa `state` e `events` como JSON opaco.

## O fluxo

1. Muda um tipo no TS (ex.: um campo novo num `GameCommand`).
2. Em `frontend/`: `npm run schema` (usa o [ts-json-schema-generator](https://github.com/vega/ts-json-schema-generator)).
3. Commita o `game.schema.json` junto com a mudança do TS.
4. No backend, regenera os modelos Pydantic (comando abaixo) e ajusta o código que usa.

O CI roda `npm run schema` e falha (`git diff --exit-code`) se o arquivo commitado estiver diferente. Para conferir na sua máquina sem escrever nada: `npm run schema:check`.

## Gerando os modelos Pydantic

Com o [datamodel-code-generator](https://github.com/koxudaxi/datamodel-code-generator), de dentro de `backend/`:

```bash
./generate-contracts.sh
```

- `app/contracts/game.py` é **gerado** (o cabeçalho diz `generated by datamodel-codegen`): não edite, regenere. Os `schemas.py` de cada módulo (`app/modules/...`) importam dele, igual ao `contracts/` da raiz servindo os dois lados.
- `--use-tag-as-union-variant-name` dá nomes legíveis às variantes: `GameCommandRollDice`, `GameCommandPlayCard`… (sem ele viram `GameCommand1`, `GameCommand2`…).
- O preset gera os campos em snake_case com alias para o camelCase do JSON (`player_id` ↔ `playerId`). Ao devolver JSON, use `model_dump(by_alias=True)` (ou `response_model_by_alias`, o padrão do FastAPI).
- `GameCommand` é um `RootModel` com a união: `GameCommand.model_validate(dados).root` devolve a variante certa, e um `type` desconhecido vira `ValidationError`.
- Testado com datamodel-codegen 0.93.0 (11/11/2026). Se mudar a versão do Python do backend, troque `py312` no preset.
