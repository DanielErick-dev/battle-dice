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
| `app/contracts/game.py` | **Gerado** do contrato (`./generate-contracts.sh`); não edite |
| `alembic/` | Migrações do banco |

Cada módulo segue `router.py` (só HTTP) → `service.py` (a lógica) → `models.py` (tabelas), com `schemas.py` para o que entra e sai.

## A partida ao vivo (`modules/matches/`)

- `socket.py`: o WebSocket `/ws/salas/<código>`. Confere cada mensagem contra o contrato; fora dele, desliga.
- `live.py`: o `LiveMatch`, dono de uma partida. Uma trava faz um comando de cada vez: aplica no engine, **grava no banco e só então avisa todo mundo**.
- `hub.py`: as partidas abertas neste processo. Se o servidor reinicia, a partida volta do banco quando alguém reconecta.
- `connection.py`: uma tela. Cada uma tem sua fila, então um celular lento não segura os outros.

**O relógio** (`_next` em `live.py`) decide o que acontece se ninguém mandar nada:

| Situação | O que o servidor faz |
|---|---|
| Vez de um bot | Joga assim que a animação anterior termina |
| Jogador caiu | Espera 45 s por ele; depois a vez passa, até ele voltar |
| Ampulheta estourou | A tela cuida dos 60 s; o servidor corta 20 s depois, se ela travar |
| Todos saíram da tela | A partida congela; em 30 min é encerrada |
| Alguém abandonou | O computador assume o lugar |
| Modo festa, celular caiu | Espera, porque a TV mostra quem caiu |

**Um processo só.** As partidas vivem na memória, então a API roda com um worker. Aguenta muitas mesas; para crescer além disso, seria preciso dividir as salas entre servidores.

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
