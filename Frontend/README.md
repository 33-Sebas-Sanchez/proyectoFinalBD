# Pixecodex — Frontend

Interfaz del Proyecto Final de Bases de Datos. Estética pixel art editorial con
Source Sans 3 para lectura, IBM Plex Mono para código y micro-sprites a color
con la paleta Rivendel/Comarca/Lothlórien/Gondor/Rohan. Guía: [`../DESIGN.md`](../DESIGN.md).

En Windows puedes iniciar el frontend y el backend sin instalar Node/Java usando
[Docker Desktop y esta guía](README-WINDOWS.md).

## Requisitos

- Node.js 22 o superior
- Los seis microservicios del backend corriendo en local (o sus URLs públicas)

## Desarrollo

```bash
cd Frontend
npm install
cp .env.example .env
npm run dev
```

La aplicación queda en `http://localhost:5173`.

## Conexión de datos en la nube

El frontend de desarrollo corre en `localhost`, pero los seis servicios y todas
las consultas deben conectarse a Neon. No inicies `local-db.sh` para esta
configuración.

```bash
cd "Scripts sql" && ./neon-db.sh env
cd ../Backend && ./run-all.sh start
```

`neon-db.sh env` genera `Backend/.env` desde `claves_neon.txt` (archivo local
ignorado por Git). Después inicia los seis servicios conectados a Neon. La base
`reportes` de Neon usa postgres_fdw hacia las otras cinco bases cloud.

La sesión del frontend se conserva en `localStorage`. El backend actual no emite
JWT ni una cookie de sesión; el control de rutas/roles del navegador es solo de
presentación y no sustituye autorización en la API.

## Build

```bash
npm run build
npm run preview
```

El resultado se publica en `dist/`.

## Variables de entorno

| Variable | Servicio | Puerto local |
| --- | --- | --- |
| `VITE_CATALOGO_URL` | catálogo y terceros | 8081 |
| `VITE_COMPRAS_URL` | compras y abastecimiento | 8082 |
| `VITE_INVENTARIOS_URL` | inventarios y transferencias | 8083 |
| `VITE_VENTAS_URL` | ventas y pagos | 8084 |
| `VITE_IDENTIDAD_URL` | identidad y accesos | 8085 |
| `VITE_REPORTES_URL` | reportes corporativos | 8086 |

## Estructura

```
src/
├── components/
│   ├── layout/      AppShell
│   └── ui/          Button, Card, Table, Modal, sprites…
├── context/         AuthContext
├── lib/             cn, format, nav
├── pages/           Login, Dashboard, Reportes, listas de datos y StyleGuide
└── styles/          tokens, base, componentes y legibilidad
```

## Estado

- [x] Scaffold Vite + React + TypeScript
- [x] Sistema de diseño y styleguide (`/styleguide`)
- [x] Cascarón navegable con las rutas de los seis dominios
- [x] Capa de API y login contra identidad-service
- [x] Dashboard y reportes con datos reales
- [x] Listados en vivo de pedidos, inventario, compras y transferencias
- [x] Listados en vivo de catálogo e identidad/auditoría
- [x] Build local de producción
- [x] Creación de pedidos con productos, cliente y almacén cargados del catálogo
- [ ] Formularios de compras, recepción, transferencias y mantenimiento de catálogo
- [x] Búsqueda en tablas y filtros automáticos por estado/sede
- [x] Búsqueda de vistas y filtros por campos de sus resultados
- [ ] Revisión final del usuario
- [ ] Despliegue (no realizar hasta aprobación explícita)
