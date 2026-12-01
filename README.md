# Proyecto Final de Bases de Datos

Sistema de inventario, compras y ventas en PostgreSQL con arquitectura de
**6 microservicios Spring Boot** (puertos `8081–8086`) y **Frontend React + Vite**
(`http://localhost:5173`).

Tanto el backend como el frontend corren en **local** como interfaces conectadas
a las **6 bases de datos en la nube (Neon)**.

## Estructura

```text
Scripts sql/          DDL, constraints, datos reproducibles, RBAC, FDW y 12 vistas SQL
Backend/              6 microservicios Spring Boot y lanzador multiplataforma (launcher.mjs)
Frontend/             SPA Pixecodex (React + Vite + TypeScript)
Testing/              Consultas analíticas, pruebas contra Neon y evidencias
Documentos/           Documentación final en PDF (diagramas, diccionario, roles y pruebas)
GUIA_PGADMIN_NEON.md  Guía para conectar e inspeccionar las 6 bases en pgAdmin 4
DESIGN.md             Guía de diseño visual del frontend
compose.yaml          Alternativa en Docker conectada a Neon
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
node Backend/launcher.mjs start
```

Este comando genera `Backend/.env` y `Frontend/.env` si faltan, compila los
microservicios la primera vez, instala las dependencias de `Frontend/` y levanta
los **6 microservicios (`8081–8086`) + Frontend (`5173`)**.

Comandos útiles:

```powershell
node Backend/launcher.mjs status                 # Ver estado y salud de cada servicio
node Backend/launcher.mjs stop                   # Detener los 6 microservicios y el frontend
node Backend/launcher.mjs env                    # Regenerar Backend/.env desde claves_neon.txt
node Backend/launcher.mjs start --build          # Forzar recompilación del backend
```

> **Si trabajas desde IntelliJ:** abre `Backend/pom.xml` con SDK **Java 25** para depurar o correr servicios puntuales (pasando `DB_URL`, `DB_USER` y `DB_PASSWORD` desde `Backend/.env`), y para el frontend ejecuta `cd Frontend; npm install; npm run dev`.

---

### 2. En Linux

Puedes usar el mismo lanzador con un solo comando:

```bash
node Backend/launcher.mjs start
```

O ejecutarlo manualmente por separado:

```bash
./Testing/neon-test.sh env
cd Backend && ./run-all.sh start && cd ..
cd Frontend && cp -n .env.example .env && npm install && npm run dev
```

Para detener los servicios iniciados manualmente con `run-all.sh`:

```bash
cd Backend && ./run-all.sh stop
```

---

### 3. En Docker (en su defecto)

Requiere **Docker** con `docker compose`, `claves_neon.txt` en la raíz y `Backend/.env` generado (`node Backend/launcher.mjs env`):

```bash
docker compose --env-file Backend/.env up -d --build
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

## Capa de datos y documentación (`Scripts sql/` y `Documentos/`)

- `Scripts sql/`: scripts SQL por microservicio (`01_tablas.sql` con particionamiento `PARTITION BY LIST (id_sede)` en `inventarios` y `pedidos_venta`, `02_constraints.sql`, `03_datos.sql`, `04_seguridad.sql`), integración `postgres_fdw` y 12 vistas SQL (`reportes/01_fdw_integracion.sql`, `02_vistas.sql`, incluidas `vista_inventarios_fragmentos_union` y `vista_pedidos_fragmentos_union`), además de `local-db.sh` y `neon-db.sh`.
- `Documentos/`: entregables en PDF (`Planteamiento_y_diseno_BD.pdf`, `Diccionario_de_datos_BD.pdf`, `Manual_de_instalacion_BD.pdf`, `Resultados_y_pruebas_BD.pdf`, diagramas ER/microservicios y matrices de roles/dimensiones).

## Testing y consultas (`Testing/`)

- `Testing/03_consultas_analiticas.sql`: las 20 consultas analíticas del proyecto.
- `Testing/neon-test.sh`: verificación y pruebas contra las bases en Neon (`status`, `pruebas`, `consultas`, `env`).
- `Testing/evidencias/`: salidas capturadas de las pruebas y consultas.

## Integrantes

- Sergio Leonardo Moreno Granado
- Sebastián Camilo Sánchez Cárdenas
