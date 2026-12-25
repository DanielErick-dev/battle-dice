# Battle Dice

Jogo de tabuleiro com dado em 3D: role, corra pelas casas, use os portais e fuja das armadilhas até o FINISH.

## Estrutura

```
frontend/   Next.js + React Three Fiber: o jogo, a interface e as regras (src/game)
backend/    FastAPI + Postgres: contas, salas e partidas online
engine/     serviço Node pequeno que roda as regras do frontend para o backend
contracts/  o contrato das mensagens entre TypeScript e Python (gerado)
docs/       arquitetura, regras e planos
```

## Rodando

**1. Servidor** (só para jogar online e para o modo festa com celulares). Precisa do Docker:

```bash
docker compose up -d --build --wait
```

Sobe o Postgres (porta 5433), o engine (4100) e a API (8000, documentação em http://localhost:8000/docs). Para parar: `docker compose down` (os dados ficam; `down -v` apaga).

**2. Jogo:**

```bash
cd frontend
npm install
cp .env.example .env.local   # liga o jogo ao servidor; sem isso ele roda só offline
npm run dev -- -p 3001
```

**Mudou uma regra em `frontend/src/game`?** Rode `docker compose up -d --build` de novo: o servidor usa uma cópia empacotada das regras.

**Celular na mesma rede:** abra o jogo pelo IP do computador (ex.: `http://192.168.3.6:3001`). O firewall do Windows precisa liberar as portas 3001 e 8000.

### Jogar com alguém de fora da sua rede

`sh frontend/scripts/share.sh` faz o build, serve o jogo e imprime um link público temporário (`https://….trycloudflare.com`) que leva a página e o servidor. Vale enquanto o comando estiver rodando, e muda a cada vez. Precisa de:

- `docker compose up -d` no ar;
- `cloudflared` instalado (binário único, sem conta: github.com/cloudflare/cloudflared/releases);
- `BATTLE_DICE_JWT_SECRET=<32+ caracteres aleatórios>` no `.env` da raiz (fora do git), porque o segredo padrão está no repositório.

Não rode `npm run build` com o link no ar: ele usa a mesma pasta `.next`.

## Verificações

```bash
cd frontend && npm run typecheck && npm run lint && npm test && npm run build
cd engine && npm run typecheck && npm test && npm run build
cd backend && uv run ruff check . && uv run mypy app && uv run pytest
```

O GitHub Actions roda os mesmos a cada push e pull request no `main`.
