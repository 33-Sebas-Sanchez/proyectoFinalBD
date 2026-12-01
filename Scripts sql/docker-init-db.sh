#!/usr/bin/env bash
# ============================================================================
# Inicializa las 6 bases de datos de Pixecodex dentro del contenedor PostgreSQL
# durante el primer arranque (/docker-entrypoint-initdb.d).
# ============================================================================
set -euo pipefail

SCRIPTS_DIR="${SCRIPTS_DIR:-/opt/pixecodex-sql}"
PG_USER="${POSTGRES_USER:-postgres}"
PG_PORT="${PGPORT:-5432}"

SERVICIOS=(
    "catalogo_terceros"
    "compras_abastecimiento"
    "inventarios_transferencias"
    "ventas_pagos"
    "identidad_accesos"
)

TODAS_LAS_BD=(
    "${SERVICIOS[@]}"
    "reportes"
)

psql_local() {
    local db="$1"
    shift
    psql -U "$PG_USER" -d "$db" -v ON_ERROR_STOP=1 "$@"
}

# La imagen oficial inicia postgres temporalmente con listen_addresses=''.
# IMPORT FOREIGN SCHEMA necesita TCP en localhost para enlazar los servidores FDW.
pg_ctl -D "$PGDATA" -m fast -w restart -o "-c listen_addresses='localhost'" >/dev/null

for _ in $(seq 1 20); do
    if pg_isready -h localhost -p "$PG_PORT" -U "$PG_USER" >/dev/null 2>&1; then
        break
    fi
    sleep 0.5
done

echo "[pixecodex-db] Creando las 6 bases de datos..."
for db in "${TODAS_LAS_BD[@]}"; do
    psql_local postgres -c "CREATE DATABASE \"$db\" ENCODING 'UTF8';" >/dev/null
done

for svc in "${SERVICIOS[@]}"; do
    echo "[pixecodex-db] Cargando $svc..."
    for sql in 01_tablas.sql 02_constraints.sql 03_datos.sql 04_seguridad.sql; do
        psql_local "$svc" -q -f "$SCRIPTS_DIR/$svc/$sql"
    done
done

echo "[pixecodex-db] Configurando reportes (FDW + 12 vistas + seguridad)..."
psql_local reportes -q -f "$SCRIPTS_DIR/reportes/01_fdw_integracion.sql"
psql_local reportes -q -f "$SCRIPTS_DIR/reportes/02_vistas.sql"
psql_local reportes -q -f "$SCRIPTS_DIR/reportes/04_seguridad.sql"

echo "[pixecodex-db] Inicialización completada: 6 bases y 12 vistas listas."
