# Proyecto Final de Bases de Datos

Sistema de inventario, compras y ventas en PostgreSQL con arquitectura de
**6 microservicios Spring Boot** (puertos `8081–8086`) y **Frontend React + Vite**
(`http://localhost:5173`).

El backend y el frontend corren en **local** como interfaces conectadas a las
**6 bases de datos en la nube (Neon)**.

## Estructura

```text
Backend/        6 microservicios Spring Boot (una base de datos por servicio)
Frontend/       SPA Pixecodex (React + Vite + TypeScript)
Scripts sql/    Esquemas, particiones por sede, datos, RBAC, FDW, 12 vistas y 20 consultas
scripts/        Lanzador multiplataforma (launcher.mjs)
compose.yaml    Stack en Docker (y compose.neon.yaml para apuntar a Neon)
Documentos/     PDF finales del proyecto
```

## Requisitos (ejecución local)

- **Java 25+** (JDK) — Maven Wrapper (`mvnw` / `mvnw.cmd`) viene incluido en `Backend/`.
- **Node.js 20+** (incluye `npm`).
- Archivo **`claves_neon.txt`** en la raíz del proyecto (ignorado por Git) o **`Backend/.env`** configurado a partir de `Backend/.env.example`.

---

## Cómo ejecutar

### 1. En Windows (forma sencilla)

1. Coloca `claves_neon.txt` en la raíz del repositorio (o crea `Backend/.env` usando `Backend/.env.example`).
2. Abre PowerShell (o la terminal de IntelliJ) en la raíz del proyecto y ejecuta:

```powershell
node scripts/launcher.mjs start
```

Este comando genera `Backend/.env` y `Frontend/.env` si faltan, compila los
microservicios la primera vez, instala las dependencias de `Frontend/` y levanta
los **6 microservicios (`8081–8086`) + Frontend (`5173`)**.

Comandos útiles:

```powershell
node scripts/launcher.mjs status                 # Ver estado y salud de cada servicio
node scripts/launcher.mjs stop                   # Detener los 6 microservicios y el frontend
node scripts/launcher.mjs env                    # Regenerar Backend/.env desde claves_neon.txt
node scripts/launcher.mjs start --build          # Forzar recompilación del backend
```

> **Si trabajas desde IntelliJ:** abre `Backend/pom.xml` con SDK **Java 25** para depurar o correr servicios puntuales (pasando `DB_URL`, `DB_USER` y `DB_PASSWORD` desde `Backend/.env`), y para el frontend ejecuta `cd Frontend; npm install; npm run dev`.

---

### 2. En Linux

Puedes usar el mismo lanzador con un solo comando:

```bash
node scripts/launcher.mjs start
```

O ejecutarlo manualmente por separado:

```bash
cd "Scripts sql" && ./neon-db.sh env && cd ..
cd Backend && ./run-all.sh start && cd ..
cd Frontend && cp -n .env.example .env && npm install && npm run dev
```

Para detener los servicios iniciados manualmente con `run-all.sh`:

```bash
cd Backend && ./run-all.sh stop
```

---

### 3. En Docker (en su defecto)

Requiere **Docker** con `docker compose`.

- **Conectado a Neon (nube):** coloca `claves_neon.txt` en la raíz, genera `Backend/.env` (`node scripts/launcher.mjs env`) y ejecuta:

```bash
docker compose -f compose.yaml -f compose.neon.yaml --env-file Backend/.env up -d --build
```

- **100% local en contenedores** (levanta PostgreSQL 18 inicializado desde `Scripts sql/` + 6 microservicios + frontend):

```bash
docker compose up -d --build
```

Para detener los contenedores:

```bash
docker compose down
```

---

## Acceso y puertos

- **Frontend:** <http://localhost:5173> (usuario demo: `user1` / `pwd1`)
- **Microservicios:**
  - `catalogo-service`: `http://localhost:8081/api/health`
  - `compras-service`: `http://localhost:8082/api/health`
  - `inventarios-service`: `http://localhost:8083/api/health`
  - `ventas-service`: `http://localhost:8084/api/health`
  - `identidad-service`: `http://localhost:8085/api/health`
  - `reportes-service`: `http://localhost:8086/api/health`

## Bases de datos y consultas (`Scripts sql/`)

- Dominios independientes: `catalogo_terceros/`, `compras_abastecimiento/`, `inventarios_transferencias/`, `ventas_pagos/` e `identidad_accesos/` (con particionamiento `PARTITION BY LIST (id_sede)` en `inventarios` y `pedidos_venta`, restricciones, datos semilla y roles RBAC).
- Integración y reportes: `reportes/` (`postgres_fdw` en solo lectura, 12 vistas consolidadas y 20 consultas analíticas).
- Verificación contra Neon: `./Scripts\ sql/neon-db.sh status` (no vuelvas a ejecutar `neon-db.sh init` sobre bases ya pobladas).

## Integrantes

- Sergio Leonardo Moreno Granado
- Sebastián Camilo Sánchez Cárdenas
