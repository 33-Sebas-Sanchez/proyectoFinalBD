#!/usr/bin/env bash
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$REPO_ROOT"

if [[ "${1:-}" == "--limpiar-datos" ]]; then
    docker compose -f "$REPO_ROOT/compose.yaml" down -v
else
    docker compose -f "$REPO_ROOT/compose.yaml" down
fi
