# backend: contas, salas e partidas online

FastAPI + SQLAlchemy 2 (assíncrono) + Postgres. As regras do jogo **não** estão aqui: ficam no [engine](../engine/README.md).

```
navegador ──HTTP──► FastAPI ──SQL──► Postgres
    └────WebSocket────┘ └──HTTP──► engine (regras em TypeScript)
```

## Pastas

| Caminho | O que tem |
|---|---|
| `app/main.py` | Monta o app: CORS, rotas, o que liga e desliga com o servidor |
| `app/core/` | Configuração (`BATTLE_DICE_*`), senha e tokens, erros com `code`, limite de tentativas |
| `app/db/` | Conexão e a base das tabelas |
| `app/modules/auth/` | Conta, convidado, login, sessão |
| `app/modules/rooms/` | Salas: lobby online e a mesa do modo festa |
| `app/modules/matches/` | A partida ao vivo, histórico, replay, estatísticas e ranking |
| `app/modules/progress/` | O nível do Organizador, que abre os personagens bloqueados |
| `app/contracts/game.py` | **Gerado** do contrato (`./generate-contracts.sh`); não edite |
| `alembic/` | Migrações do banco |

Cada módulo segue `router.py` (só HTTP) → `service.py` (a lógica) → `models.py` (tabelas), com `schemas.py` para o que entra e sai.

Em `rooms/` a lógica são três arquivos: `service.py` (o lobby online), `parties.py` (a mesa do modo festa) e `base.py` (o que os dois dividem: achar, salvar, distribuir as cartas e mostrar a sala). Toda mudança **trava a linha da sala primeiro** e os assentos depois; assim dois pedidos ao mesmo tempo nunca ficam esperando um pelo outro.

## A partida ao vivo (`modules/matches/`)

- `socket.py`: o WebSocket `/ws/salas/<código>`. Confere cada mensagem contra o contrato; fora dele, desliga.
- `live.py`: o `LiveMatch`, dono de uma partida. Uma trava faz um comando de cada vez: aplica no engine, **grava no banco e só então avisa todo mundo**.
- `table.py`: a mesa dessa partida, com os assentos, as telas abertas e quem segura o quê.
- `store.py`: tudo o que a partida grava no banco.
- `engine.py`: a conversa com o engine. A lista de personagens, mapas e tabuleiros é relida a cada minuto, então personagem novo aparece sem reiniciar a API.
- `hub.py`: as partidas abertas neste processo. Se o servidor reinicia, a partida volta do banco quando alguém reconecta.
- `connection.py`: uma tela. Cada uma tem sua fila, então um celular lento não segura os outros.

**O relógio** (`_next` em `live.py`) decide o que acontece se ninguém mandar nada:

| Situação | O que o servidor faz |
|---|---|
| Vez de um bot | Joga assim que a animação anterior termina |
| Jogador caiu | Espera 45 s por ele; depois a vez passa, até ele voltar |
| Ampulheta estourou | A tela cuida dos 60 s; o servidor corta 20 s depois, se ela travar |
| Alguém volta na própria vez, ou a uma partida congelada | O tempo da vez recomeça inteiro |
| Todos saíram da tela | A partida congela; em 30 min é encerrada |
| Alguém abandonou | O computador assume o lugar |
| Acabou e o anfitrião sumiu por 45 s | Outro jogador presente vira anfitrião e pode jogar de novo |
| Modo festa, celular caiu | Espera, porque a TV mostra quem caiu |

**Um processo só.** As partidas vivem na memória, então a API roda com um worker. Aguenta muitas mesas; para crescer além disso, seria preciso dividir as salas entre servidores.

## Níveis do Organizador

O nível do **dono do jogo** no Organizador abre os personagens bloqueados **para todo mundo**. Por isso a ligação é uma só, do servidor, e os amigos não precisam de conta lá.

1. No Organizador: Perfil → "Conectar ao Battle Dice", e copie o token.
2. Num arquivo `.env` ao lado do `docker-compose.yml` (fora do git): `BATTLE_DICE_ORGANIZADOR_URL` e `BATTLE_DICE_ORGANIZADOR_TOKEN`.
3. `docker compose up -d --build`.

- Sem os dois, nada fica bloqueado. Com só um deles, a API não liga.
- O servidor lê `GET /api/integrations/progress` no Organizador, no máximo uma vez por minuto, e só repassa o número do nível (`GET /progress`).
- Se o Organizador cair, vale o último nível conhecido. Se a API reiniciar com ele fora do ar, os bloqueados ficam fechados até ele responder.
- O nível de cada personagem fica na ficha dele, no frontend (`unlockLevel`), e chega aqui pelo catálogo do engine.

## Segurança

- Senha com argon2. Login em dois pedaços: um token de acesso de 15 min (na memória da página) e um cookie `httpOnly` de 30 dias que o renova e pode ser revogado.
- Cada tela só recebe o que o seu assento pode ver. A semente do dado nunca sai do servidor.
- No online o assento é da **conta**; no modo festa é de quem toca primeiro, como numa mesa.
- Em produção (`BATTLE_DICE_ENVIRONMENT=production`) ele não liga sem um `BATTLE_DICE_JWT_SECRET` próprio, e o cookie exige HTTPS.

## Dia a dia

```bash
uv sync                      # instala
docker compose up -d db engine
uv run alembic upgrade head
uv run uvicorn app.main:app --reload   # em vez do container da API
```

- **Mudou uma tabela:** `uv run alembic revision --autogenerate -m "o que mudou"`, confira o arquivo e aplique. Os testes falham se faltar migração.
- **Mudou o contrato** (`npm run schema` no frontend): `./generate-contracts.sh`.
- **Testes:** `uv run pytest`. Usam o Postgres do compose (num banco separado, `battledice_test`) e o engine de verdade; antes, `cd ../engine && npm ci && npm run build`.
  - Cobertura: `uv run pytest --cov` (o CI exige 98%).
  - `tests/unit/`: cada função sozinha, com o engine e o banco de mentira (senha e tokens, validações, lugares da mesa, sala, cliente do engine, partida ao vivo). Os arquivos de fora testam a API inteira.
  - `test_clock.py` é o relógio acima; `test_failures.py` é o engine ou o banco fora do ar e telas que se comportam mal.
