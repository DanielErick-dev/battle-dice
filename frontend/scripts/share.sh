#!/bin/sh
# Serves the game on a temporary public link, for a friend to join a room. Ctrl+C takes it down.
#   docker compose up -d && sh frontend/scripts/share.sh
set -e
cd "$(dirname "$0")/.."
PORT="${PORT:-3005}"
export API_PROXY_URL="${API_PROXY_URL:-http://127.0.0.1:8000}" NEXT_PUBLIC_API_URL=auto

# Anyone with the link can reach the server: never with the secret written in the repository.
grep -q "^BATTLE_DICE_JWT_SECRET=..*" ../.env 2>/dev/null || {
  echo "Falta BATTLE_DICE_JWT_SECRET no .env da raiz (veja o README)." >&2
  exit 1
}
command -v cloudflared >/dev/null || { echo "Falta o cloudflared (veja o README)." >&2; exit 1; }

npm run build
npx next start -H 127.0.0.1 -p "$PORT" &
SITE=$!
trap 'kill $SITE' EXIT INT TERM
cloudflared tunnel --no-autoupdate --url "http://127.0.0.1:$PORT"
