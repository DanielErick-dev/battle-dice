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
| `app/modules/auth/` | Conta, convidado, login (também pelo Organizador), sessão |
| `app/modules/rooms/` | Salas: lobby online e a mesa do modo festa |
| `app/modules/friends/` | O @ de cada conta, amizades, quem está online e convites para a sala |
| `app/modules/matches/` | A partida ao vivo, histórico, replay, estatísticas e ranking |
| `app/modules/progress/` | A conversa com o Organizador: quem entrou e o nível, que abre os personagens bloqueados |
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

O nível no Organizador abre os personagens bloqueados. São três modos, conforme o que estiver no `.env` ao lado do `docker-compose.yml` (fora do git):

| O que está configurado | Como a pessoa entra | De quem é o nível |
|---|---|---|
| Nada | Convidado ou e-mail e senha | Nada fica bloqueado |
| `BATTLE_DICE_ORGANIZADOR_URL` + `BATTLE_DICE_ORGANIZADOR_TOKEN` | Convidado ou e-mail e senha | Do dono do token, para todo mundo |
| `BATTLE_DICE_ORGANIZADOR_URL` + `BATTLE_DICE_ORGANIZADOR_CLIENT_SECRET` | Convidado ou **Organizador** | De cada um; convidado fica só com os livres |

O segredo tem 32 caracteres ou mais (`openssl rand -hex 32`) e é o mesmo dos dois lados: lá ele se chama `BATTLE_DICE_CLIENT_SECRET`. O Organizador também precisa da lista exata de endereços de volta em `BATTLE_DICE_REDIRECT_URIS`, por exemplo `http://localhost:3001/entrar`. Com o segredo e o token, vale o segredo.

**O login** (`modules/auth/organizador.py`) é o OAuth2 de código de autorização com PKCE:

1. `POST /auth/organizador` guarda a tentativa num cookie `httpOnly` de 10 min e devolve o endereço `/conectar/battle-dice` do Organizador.
2. A pessoa autoriza lá e volta para `/entrar` no jogo, com um código de uso único.
3. `POST /auth/organizador/finish` confere se é o mesmo navegador e troca o código por quem a pessoa é.

- Quem já jogava aqui (convidado ou conta com e-mail) **continua com a mesma conta e as mesmas partidas**, agora ligada. Se aquela pessoa do Organizador já tinha uma conta no jogo, entra nela.
- Com esse login ligado não se cria mais conta por e-mail, mas as antigas ainda entram e podem ser ligadas no perfil.
- Bots e a mesa do modo festa seguem o nível de quem monta a mesa.

**O nível** é lido no máximo uma vez por minuto por pessoa, e `GET /progress` só repassa o número. Se o Organizador cair, vale o último conhecido; se a API reiniciar com ele fora do ar, os bloqueados ficam fechados até ele responder. Quem desliga o jogo no perfil de lá volta ao nível 0. O nível de cada personagem fica na ficha dele, no frontend (`unlockLevel`), e chega aqui pelo catálogo do engine.

## Segurança

- Senha com argon2. Login em dois pedaços: um token de acesso de 15 min (na memória da página) e um cookie `httpOnly` de 30 dias que o renova e pode ser revogado.
- Cada tela só recebe o que o seu assento pode ver. A semente do dado nunca sai do servidor.
- **Amigos na mesma tela:** um assento sem conta pode ser o companheiro de alguém (`companion_of`). A tela dessa conta joga por todos eles e recebe a mão de cada um. Ficam prontos, caem e desistem junto com ela, e não entram no histórico nem no ranking.
- Uma tela que manda mais de 80 mensagens em 10 s é desligada (`BATTLE_DICE_MESSAGES_PER_TEN_SECONDS`).
- **Amigos:** só contas (convidado não). Achar alguém é pelo @ exato, ou por estar na mesma sala (`POST /rooms/{code}/friends`), com limite de 20 tentativas a cada 5 min; o e-mail nunca aparece para os outros. O convite some em 10 min ou quando a partida começa.
- No online o assento é da **conta**; no modo festa é de quem toca primeiro, como numa mesa.
- Em produção (`BATTLE_DICE_ENVIRONMENT=production`) ele não liga sem um `BATTLE_DICE_JWT_SECRET` próprio, e o cookie exige HTTPS.

## Dia a dia

```bash
uv sync                      # instala
docker compose up -d db engine
uv run alembic upgrade head
uv run uvicorn app.main:app --reload   # em vez do container da API
```

- **Mudaram as regras** (`RULES_VERSION`): as partidas em andamento não continuam. A sala volta para a espera com um aviso, e a mesa do modo festa fecha (`LiveMatch._retire`).
- **Mudou uma tabela:** `uv run alembic revision --autogenerate -m "o que mudou"`, confira o arquivo e aplique. Os testes falham se faltar migração.
- **Mudou o contrato** (`npm run schema` no frontend): `./generate-contracts.sh`.
- **Testes:** `uv run pytest`. Usam o Postgres do compose (num banco separado, `battledice_test`) e o engine de verdade; antes, `cd ../engine && npm ci && npm run build`.
  - Cobertura: `uv run pytest --cov` (o CI exige 98%).
  - `tests/unit/`: cada função sozinha, com o engine e o banco de mentira (senha e tokens, validações, lugares da mesa, sala, cliente do engine, partida ao vivo). Os arquivos de fora testam a API inteira.
  - `test_clock.py` é o relógio acima; `test_failures.py` é o engine ou o banco fora do ar e telas que se comportam mal.
