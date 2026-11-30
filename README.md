# Proyecto Final de Bases de Datos

Sistema de inventario, compras y ventas en PostgreSQL: modelo de datos,
arquitectura distribuida por microservicios, fragmentación horizontal por sede,
diccionario de datos, matriz de roles RBAC, vistas consolidadas, 20 consultas
analíticas y backend Spring Boot.

## Estructura

```
LaTeX/          Fuentes editables (.tex y .sty)
Documentos/     PDF finales listos para entregar
Scripts sql/    Scripts PostgreSQL por microservicio (tablas, constraints, datos, seguridad, FDW, vistas y consultas)
Backend/        Seis microservicios Spring Boot (una base de datos por servicio)
Frontend/       SPA Pixecodex (React + Vite + TypeScript)
render.yaml     Blueprint de Render para desplegar los microservicios
Makefile        Compila y publica todos los PDF en Documentos/
```

### Fuentes (`LaTeX/`) y documentos finales (`Documentos/`)

| PDF (`Documentos/`)                              | Fuente (`LaTeX/`)         | Contenido                                                       |
| ------------------------------------------------ | ------------------------- | --------------------------------------------------------------- |
| `Planteamiento_y_diseno_BD.pdf`                  | `planteamiento.tex`       | Planteamiento, alcance, supuestos, reglas, 3FN y fragmentación  |
| `Diagramas/Diagrama_ER_proyecto_final_BD.pdf`    | `diagrama_er.tex`         | Diagrama entidad-relación (TikZ, notación de Chen)              |
| `Diagramas/Diagrama_de_microservicios_BD.pdf`    | `microservicios.tex`      | Arquitectura de microservicios (TikZ)                           |
| `Diccionario_de_datos_BD.pdf`                    | `diccionario.tex`         | Diccionario de datos actualizado con particiones LIST           |
| `Matrices/Matriz_roles_BD.pdf`                   | `roles.tex`               | Matriz de roles y permisos (RBAC)                               |
| `Matrices/Modificacion_de_datos_BD.pdf`          | `dimensiones.tex`         | Propuesta delimitada de dimensiones                             |
| `Resultados_y_pruebas_BD.pdf`                    | `resultados_pruebas.tex`  | Evidencias de las 20 consultas, 10 pruebas y conclusiones       |
| `Manual_de_instalacion_BD.pdf`                   | `manual_instalacion.tex`  | Manual paso a paso (local, psql/pgAdmin, Neon y Spring Boot)    |

### Scripts SQL (`Scripts sql/`)

- `catalogo_terceros/`, `compras_abastecimiento/`, `inventarios_transferencias/`, `ventas_pagos/`, `identidad_accesos/`:
  cada carpeta contiene `01_tablas.sql` (con particionamiento `PARTITION BY LIST (id_sede)` en `inventarios` y `pedidos_venta`), `02_constraints.sql`, `03_datos.sql` y `04_seguridad.sql`.
- `reportes/`: contiene `01_fdw_integracion.sql` (`postgres_fdw` solo lectura), `02_vistas.sql` (10 vistas obligatorias + 2 vistas `UNION ALL` de fragmentos = 12 vistas), `03_consultas_analiticas.sql` (20 consultas numeradas), `04_seguridad.sql`, `ejecutar_pruebas.sh` y `evidencias/`.
- `local-db.sh`: gestiona una instancia PostgreSQL local en `.pgdata/` (puerto `5433`).
- `neon-db.sh`: carga los scripts, configura `postgres_fdw` con TLS (`sslmode 'require'`), genera `Backend/.env` y ejecuta pruebas/consultas contra las 6 bases en Neon leyendo `claves_neon.txt`.

## Ejecutar con Docker (recomendado — 100% autocontenido)

El proyecto es **independiente del sistema operativo** y no requiere instalar Java,
Maven, Node.js ni PostgreSQL en el equipo, ni contar con credenciales externas.
Docker levanta automáticamente:

- **PostgreSQL 18** (`Scripts sql/Dockerfile`) inicializando las 6 bases de datos,
  particiones por sede, datos semilla, roles RBAC, enlaces `postgres_fdw` y 12 vistas.
- **6 microservicios Spring Boot** (puertos `8081–8086`).
- **Frontend Pixecodex** en Nginx (puerto `5173`).

### En Windows (desde cero)

1. Descarga o clona el repositorio y abre la carpeta raíz.
2. Haz **doble clic en [`iniciar-windows.bat`](iniciar-windows.bat)** (o ejecuta
   en PowerShell `powershell -NoProfile -ExecutionPolicy Bypass -File .\run-windows.ps1`).

Si el equipo no tiene Docker Desktop ni WSL 2, el script los instala
automáticamente, inicia Docker, construye todos los contenedores, verifica los
servicios y abre <http://localhost:5173> (usuario demo: `user1` / `pwd1`).
Para detener todo, haz doble clic en [`detener-windows.bat`](detener-windows.bat)
(o ejecuta `.\stop-windows.ps1`). La guía completa está en
[Frontend/README-WINDOWS.md](Frontend/README-WINDOWS.md).

### En Linux / macOS

Requisitos: Docker Engine / Docker Desktop con `docker compose`.

```bash
./iniciar.sh      # Construye, levanta PostgreSQL + 6 APIs + frontend y verifica salud
./detener.sh      # Detiene los contenedores (conserva los datos en el volumen Docker)
```

También puedes usar directamente:

```bash
docker compose up -d --build
```

### Modo opcional con Neon (cloud)

Si deseas conectar los contenedores a las 6 bases en Neon en lugar del
PostgreSQL local en Docker, coloca `claves_neon.txt` en la raíz y ejecuta:

- Windows: `powershell -NoProfile -ExecutionPolicy Bypass -File .\run-windows.ps1 -Neon`
- Linux/macOS: `./iniciar.sh --neon`

## Lanzador multiplataforma (sin Docker ni WSL)

Si prefieres ejecutar todo de forma nativa en **Windows, macOS o Linux** sin instalar Docker ni WSL, primero asegura **Java 25+** y **Node.js 20+** (el script los instala automáticamente si faltan) y luego usa el lanzador en Node.js (`scripts/launcher.mjs`) con una base PostgreSQL accesible (`claves_neon.txt` en la raíz o `Backend/.env`):

- **Windows:** `powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\setup-native.ps1`
- **macOS / Linux:** `bash ./scripts/setup-native.sh`

Una vez instalados los runtimes (o pasando `-Start` / `--start` al instalador):

```bash
node scripts/launcher.mjs start    # Genera .env, compila si falta, levanta 6 APIs + frontend
node scripts/launcher.mjs status   # Verifica estado y salud HTTP de cada servicio
node scripts/launcher.mjs stop     # Detiene los 6 microservicios y el frontend
node scripts/launcher.mjs env      # Regenera Backend/.env desde claves_neon.txt
```

Opciones de `start`: `--build` (fuerza recompilación con `mvnw`/`mvnw.cmd`) y `--neon-env` (regenera `Backend/.env` desde `claves_neon.txt`).

## Ejecutar manualmente en Linux/macOS (sin Docker)

```bash
cd "Scripts sql"
./neon-db.sh status   # Verifica las seis bases y las vistas consolidadas
./neon-db.sh env      # Genera Backend/.env desde claves_neon.txt (ignorado por Git)
cd ../Backend
./run-all.sh start
./run-all.sh status

# En otra terminal
cd ../Frontend
cp .env.example .env
npm install
npm run dev -- --host 0.0.0.0
```

No ejecutes `local-db.sh` para el modo de la aplicación. Tampoco vuelvas a
correr `neon-db.sh init` sobre bases ya pobladas: esa acción se usa solo al
crear un entorno Neon vacío.

## Modo local aislado (pruebas/offline)

`local-db.sh` existe únicamente para pruebas aisladas sin conexión a Neon; sus
bases en `.pgdata/` no forman parte del modo de la aplicación.

```bash
cd "Scripts sql"
./local-db.sh init
./local-db.sh pruebas
./local-db.sh consultas
```

## Compilar documentación LaTeX

```bash
make          # compila todo y actualiza Documentos/
make limpio   # elimina temporales
```

Requiere XeLaTeX y las tipografías **STIX Two Text**, **STIX Two Math**,
**Source Sans 3** y **JetBrains Mono**.

## Integrantes

- Sergio Leonardo Moreno Granado
- Sebastián Camilo Sánchez Cárdenas
