#!/usr/bin/env bash
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$REPO_ROOT"

if ! command -v docker >/dev/null 2>&1; then
    echo "Error: Docker no está instalado. Instala Docker Engine / Docker Desktop y vuelve a ejecutar." >&2
    exit 1
fi

if ! docker compose version >/dev/null 2>&1; then
    echo "Error: falta el plugin 'docker compose'. Instálalo e inténtalo de nuevo." >&2
    exit 1
fi

if ! docker info >/dev/null 2>&1; then
    echo "Error: el daemon de Docker no está ejecutándose. Inícialo primero." >&2
    exit 1
fi

COMPOSE_ARGS=(-f "$REPO_ROOT/compose.yaml")
if [[ "${1:-}" == "--neon" ]]; then
    if [[ ! -f "$REPO_ROOT/Backend/.env" ]]; then
        if [[ -f "$REPO_ROOT/claves_neon.txt" ]]; then
            "$REPO_ROOT/Scripts sql/neon-db.sh" env "$REPO_ROOT/claves_neon.txt"
        else
            echo "Error: --neon requiere Backend/.env o claves_neon.txt en la raíz." >&2
            exit 1
        fi
    fi
    COMPOSE_ARGS=(--env-file "$REPO_ROOT/Backend/.env" -f "$REPO_ROOT/compose.yaml" -f "$REPO_ROOT/compose.neon.yaml")
    echo "Modo seleccionado: Neon (cloud)."
else
    echo "Modo seleccionado: stack completo 100% local en Docker (PostgreSQL 18 + 6 microservicios + frontend)."
fi

docker compose "${COMPOSE_ARGS[@]}" config --quiet
docker compose --parallel 2 "${COMPOSE_ARGS[@]}" build
docker compose "${COMPOSE_ARGS[@]}" up -d

echo "Esperando a que los 6 microservicios y las 12 vistas FDW respondan…"
urls=(
    "http://localhost:8081/api/productos?limite=1"
    "http://localhost:8082/api/ordenes-compra?limite=1"
    "http://localhost:8083/api/inventarios?limite=1"
    "http://localhost:8084/api/pedidos?limite=1"
    "http://localhost:8085/api/empleados"
    "http://localhost:8086/api/reportes/vistas"
    "http://localhost:5173/"
)

for url in "${urls[@]}"; do
    ready=0
    for _ in $(seq 1 60); do
        if body=$(curl -fsS --max-time 5 "$url" 2>/dev/null); then
            if [[ "$url" == *"/api/reportes/vistas" ]] && [[ "$body" != *"vista_reporte_corporativo"* ]]; then
                sleep 3
                continue
            fi
            ready=1
            break
        fi
        sleep 3
    done
    if [[ "$ready" -ne 1 ]]; then
        echo "Error: $url no respondió a tiempo." >&2
        exit 1
    fi
    echo "OK: $url"
done

echo ""
echo "Pixecodex está listo: http://localhost:5173"
echo "Usuario demo: user1 | Contraseña: pwd1"
echo "Para detener: ./detener.sh"
