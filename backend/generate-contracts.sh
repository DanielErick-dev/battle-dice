#!/bin/sh
# Rebuilds app/contracts/game.py from the schema the TypeScript generates (npm run schema).
set -e
cd "$(dirname "$0")"
uv run datamodel-codegen \
  --input ../contracts/game.schema.json \
  --input-file-type jsonschema \
  --preset standard-py312-20261106 \
  --use-tag-as-union-variant-name \
  --output app/contracts/game.py
