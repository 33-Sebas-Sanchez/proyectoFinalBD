# Entrega — Proyecto Final de Bases de Datos

Sistema de inventario, compras y ventas sobre **PostgreSQL** con arquitectura de
**6 microservicios** (una base por servicio en **Neon**), **fragmentación horizontal
por sede**, capa de **vistas de integración** y **20 consultas analíticas**.
Incluye backend (Spring Boot) y frontend (React + Vite) desplegados en la nube.

- **Repositorio:** <https://github.com/33-Sebas-Sanchez/proyectoFinalBD.git>
- **Integrantes:** Sergio Leonardo Moreno Granado · Sebastián Camilo Sánchez Cárdenas

---

## Despliegue en vivo

| Componente | URL |
|------------|-----|
| **Frontend (Vercel)** | <https://proyecto-final-bd.vercel.app> |
| catalogo-service (Render) | <https://catalogo-service-zcdo.onrender.com/api/health> |
| compras-service (Render) | <https://compras-service.onrender.com/api/health> |
| inventarios-service (Render) | <https://inventarios-service.onrender.com/api/health> |
| ventas-service (Render) | <https://ventas-service-0rya.onrender.com/api/health> |
| identidad-service (Render) | <https://identidad-service.onrender.com/api/health> |
| reportes-service (Render) | <https://reportes-service-8cfp.onrender.com/api/health> |

> Nota: los servicios de Render (plan free) se suspenden tras 15 minutos de
> inactividad; la primera petición tras el reposo puede tardar entre 30 y 60
> segundos mientras el servicio vuelve a iniciar. Usuario demo del frontend:
> `user1` / `pwd1`.

---

##  Mapa de entregables

Ubicación de cada uno de los quince elementos solicitados.

| #  | Requisito | Ubicación en el repositorio |
|----|-----------|-----------------------------|
| 1  | Descripción del problema, alcance, supuestos y reglas de negocio | `Documentos/Planteamiento_y_diseno_BD.pdf` |
| 2  | Diagrama de arquitectura de microservicios (responsables e interacciones) | `Documentos/Diagramas/Diagrama_de_microservicios_BD.pdf` |
| 3  | Modelo conceptual Entidad–Relación con cardinalidades | `Documentos/Diagramas/Diagrama_ER_proyecto_final_BD.pdf` |
| 4  | Modelo relacional, normalización 3FN y diccionario de datos | `Documentos/Planteamiento_y_diseno_BD.pdf` (relacional + 3FN) · `Documentos/Diccionario_de_datos_BD.pdf` |
| 5  | Descripción de esquemas, servicios, fragmentos por sede y vistas de integración | `Documentos/Planteamiento_y_diseno_BD.pdf` · `DESIGN.md` |
| 6  | Scripts de creación de esquemas, tablas, claves y restricciones | `Scripts sql/<servicio>/01_tablas.sql` y `02_constraints.sql` |
| 7  | Scripts de inserción / generación reproducible de datos de prueba | `Scripts sql/<servicio>/03_datos.sql` |
| 8  | Scripts de usuarios, roles, concesión y revocación de permisos | `Scripts sql/<servicio>/04_seguridad.sql` (incluye `reportes/04_seguridad.sql`) |
| 9  | Scripts de fragmentación de datos y vistas unificadas por sede | Particionamiento `PARTITION BY LIST (id_sede)` en `Scripts sql/inventarios_transferencias/01_tablas.sql` y `Scripts sql/ventas_pagos/01_tablas.sql` · Vistas unificadas `vista_inventarios_fragmentos_union` y `vista_pedidos_fragmentos_union` en `Scripts sql/reportes/02_vistas.sql` |
| 10 | Al menos diez vistas SQL | `Scripts sql/reportes/02_vistas.sql` (12 vistas) |
| 11 | Veinte consultas avanzadas numeradas | `Testing/03_consultas_analiticas.sql` (consultas 01–20) |
| 12 | Resultados y evidencias de consultas, restricciones y permisos | `Documentos/Resultados_y_pruebas_BD.pdf` · `Testing/evidencias/resultados_consultas.txt` · `Testing/evidencias/resultados_pruebas.txt` |
| 13 | Análisis de resultados, interpretación y justificación de la distribución | `Documentos/Resultados_y_pruebas_BD.pdf` |
| 14 | Manual de instalación y ejecución (PostgreSQL, pgAdmin o psql) | `Documentos/Manual_de_instalacion_BD.pdf` · `GUIA_PGADMIN_NEON.md` |
| 15 | Conclusiones, limitaciones y posibles extensiones | `Documentos/Resultados_y_pruebas_BD.pdf` (sección final) |

---

##  Estructura del repositorio

```text
Scripts sql/          DDL, constraints, datos reproducibles, RBAC, FDW y 12 vistas SQL
  ├── catalogo_terceros/           01_tablas · 02_constraints · 03_datos · 04_seguridad
  ├── identidad_accesos/           01..04
  ├── compras_abastecimiento/      01..04
  ├── inventarios_transferencias/  01..04  (01_tablas incluye PARTITION BY LIST)
  ├── ventas_pagos/                01..04  (01_tablas incluye PARTITION BY LIST)
  └── reportes/        01_fdw_integracion · 02_vistas · 03_consultas_analiticas · 04_seguridad · evidencias/
Backend/              6 microservicios Spring Boot + lanzador (launcher.mjs)
Frontend/             SPA Pixecodex (React + Vite + TypeScript)
Testing/              20 consultas analíticas, pruebas contra Neon y evidencias
Documentos/           Entregables en PDF (planteamiento, diccionario, diagramas, manual, resultados)
GUIA_PGADMIN_NEON.md  Guía para conectar las 6 bases en pgAdmin 4
README.md             Guía de ejecución local y en la nube
```

---

##  Cómo ejecutar

La guía completa de ejecución (local, Linux y Docker) está en el **`README.md`**.
Resumen rápido para ejecución local (requiere Java 25+, Node 20+ y las claves de Neon):

```bash
node Backend/launcher.mjs start
```

Esto levanta los 6 microservicios (`8081–8086`) y el frontend (`5173`), conectados
a las 6 bases en Neon. Para revisar las bases sin ejecutar el backend, sigue
`GUIA_PGADMIN_NEON.md`.
