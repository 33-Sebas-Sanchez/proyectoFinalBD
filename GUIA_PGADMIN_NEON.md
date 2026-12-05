# Guía para añadir y revisar las 6 bases de datos en pgAdmin 4

El proyecto ya está configurado para trabajar contra **6 bases de datos independientes en Neon (PostgreSQL en la nube)**, cuyas credenciales están en `claves_neon.txt` y `Backend/.env`.

---

## Opción 1: Conectar pgAdmin 4 a las bases que ya están en Neon (recomendada)

Como en Neon cada base vive en un servidor (host) distinto, debes registrar **6 servidores** en pgAdmin 4.

### Pasos en pgAdmin 4 (repetir para cada una de las 6 bases)

1. En el panel izquierdo (**Object Explorer**), haz clic derecho sobre **Servers** → **Register** → **Server...**
2. En la pestaña **General**:
   - **Name:** un nombre descriptivo (por ejemplo, `1. catalogo_terceros`).
   - *(Opcional)* En **Server Group**, crea un grupo llamado `ProyectoFinalBD` para mantener las 6 conexiones juntas.
3. En la pestaña **Connection**:
   - **Host name/address:** el host correspondiente de la tabla de abajo.
   - **Port:** `5432`
   - **Maintenance database:** `neondb` (para las 5 bases operacionales) o `reportes` (para la sexta).
   - **Username:** `neondb_owner` (o `usr_reportes_app` en `reportes`).
   - **Password:** cópiala desde `Backend/.env` o `claves_neon.txt` y marca **Save password**.
4. En la pestaña **Parameters**:
   - Haz clic en **`+`** para agregar un parámetro.
   - **Name:** `sslmode`
   - **Value:** `require`
5. Haz clic en **Save**.

### Datos de las 6 conexiones

| Nombre sugerido | Host name/address | Port | Maintenance DB | Username | Variable de contraseña en `Backend/.env` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `1. catalogo_terceros` | `ep-royal-wave-bdrjn7v7.c-8.us-east-2.aws.neon.tech` | `5432` | `neondb` | `neondb_owner` | `CATALOGO_DB_PASSWORD` |
| `2. compras_abastecimiento` | `ep-delicate-math-bez7vbjh.c-9.us-east-2.aws.neon.tech` | `5432` | `neondb` | `neondb_owner` | `COMPRAS_DB_PASSWORD` |
| `3. inventarios_transferencias` | `ep-dark-rice-bepfgks0.c-9.us-east-2.aws.neon.tech` | `5432` | `neondb` | `neondb_owner` | `INVENTARIOS_DB_PASSWORD` |
| `4. ventas_pagos` | `ep-flat-mountain-bdtwkqqb.c-8.us-east-2.aws.neon.tech` | `5432` | `neondb` | `neondb_owner` | `VENTAS_DB_PASSWORD` |
| `5. identidad_accesos` | `ep-red-river-bdho2130.c-8.us-east-2.aws.neon.tech` | `5432` | `neondb` | `neondb_owner` | `IDENTIDAD_DB_PASSWORD` |
| `6. reportes` | `ep-empty-sky-be09611u.c-9.us-east-2.aws.neon.tech` | `5432` | `reportes` | `usr_reportes_app` *(solo lectura)* o `neondb_owner` *(admin, clave en `claves_neon.txt`)* | `REPORTES_DB_PASSWORD` |

### Qué revisar dentro de pgAdmin

- En `inventarios_transferencias` y `ventas_pagos`: expande **Schemas → `public` → Tables → `inventarios` / `pedidos_venta` → Partitions** para ver las 5 particiones por sede (`_sede_1` a `_sede_5`).
- En `reportes`: expande **Schemas → `reportes` → Views** para ver las 12 vistas (10 obligatorias + 2 `UNION ALL`), y abre el **Query Tool** para ejecutar `Testing/03_consultas_analiticas.sql`.

---

## Opción 2: Crear las 6 bases en un PostgreSQL local en pgAdmin

Si prefieres tener las bases en una instancia local de PostgreSQL (sin depender de Neon):

1. Abre tu servidor local en pgAdmin (`PostgreSQL`).
2. Haz clic derecho sobre **Databases** → **Create** → **Database...** y crea las 6 bases con encoding `UTF8`:
   - `catalogo_terceros`
   - `compras_abastecimiento`
   - `inventarios_transferencias`
   - `ventas_pagos`
   - `identidad_accesos`
   - `reportes`
3. Usa la carpeta `Scripts sql/` del repositorio y sigue el orden indicado en `Documentos/Manual_de_instalacion_BD.pdf`:
   - En cada una de las 5 bases operacionales: `01_tablas.sql` → `02_constraints.sql` → `03_datos.sql` → `04_seguridad.sql`.
   - En `reportes`: `01_fdw_integracion.sql` → `02_vistas.sql` → `04_seguridad.sql` → `03_consultas_analiticas.sql`.
4. Actualiza `Backend/.env` para que las URLs apunten a `jdbc:postgresql://localhost:5432/<nombre_base>` con tu usuario y contraseña local.

---

## Levantar el sistema completo (Backend + Frontend)

Desde la raíz del proyecto en PowerShell:

```powershell
node Backend/launcher.mjs start
```

- **Frontend:** http://localhost:5173 (usuario demo: `user1` / `pwd1`)
- **Microservicios:** puertos `8081` al `8086` (`/api/health`)
