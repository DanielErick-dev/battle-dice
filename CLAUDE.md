# Battle Dice

3D board game (Next.js + React Three Fiber) in `frontend/`. FastAPI backend in `backend/`; `engine/` is a small Node service running the frontend's rules for it.
Talk to the user in Portuguese. Code, comments and commits in English; READMEs and docs/ in Portuguese.
Comments: one line, only the non-obvious why, never restate the code. Longer explanations go in the module README.

Read `docs/arquitetura.md` first. The refactor in progress is in `docs/plano-refatoracao.md`, and idea backlog in `docs/ideias.md`.

## Rules
- `game/` (domain) is pure TypeScript: it never imports from `features/`, React or Three.js.
- New rules or math get vitest tests next to the code.
- Before handing off, run this in `frontend/`: `npm run typecheck && npm run lint && npm test && npm run build`.
- Backend changes: `uv run ruff check . && uv run mypy app && uv run pytest` in `backend/` (needs `docker compose up -d db` and `engine/` built).
- Rule changes reach the server only after `docker compose up -d --build`.
- Format with prettier `--print-width 120`.
- Dev server: `npm run dev -- -p 3001`.
- Commit only when asked.
