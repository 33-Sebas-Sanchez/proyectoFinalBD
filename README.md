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

## Ejecutar en Windows (recomendado)

La base de datos usa exclusivamente las seis instancias de Neon. Para levantar
el frontend y los seis microservicios desde Windows, instala Docker Desktop,
coloca `claves_neon.txt` en la raíz del repo por un canal seguro y ejecuta en
PowerShell:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\run-windows.ps1
```

Abre <http://localhost:5173>. Para detenerlo usa `stop-windows.ps1`. La guía
completa está en [Frontend/README-WINDOWS.md](Frontend/README-WINDOWS.md).

Docker empaqueta las aplicaciones; **no inicia una base de datos local**. Los
seis servicios se conectan a Neon y `reportes` consulta las otras cinco mediante
FDW con TLS.

## Ejecutar manualmente en Linux/macOS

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
