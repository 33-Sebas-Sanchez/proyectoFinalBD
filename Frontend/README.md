# Códice Pixelado — Frontend

Interfaz del Proyecto Final de Bases de Datos. Estética pixel art editorial
definida en [`../DESIGN.md`](../DESIGN.md).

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
├── pages/           Dashboard, StyleGuide, Placeholder
└── styles/          tokens, base y componentes
```

## Estado

- [x] Scaffold Vite + React + TypeScript
- [x] Sistema de diseño y styleguide (`/styleguide`)
- [x] Cascarón navegable con las rutas de los seis dominios
- [ ] Capa de API y login
- [ ] Dashboard y reportes con datos reales
- [ ] Pedidos e inventario
- [ ] Compras, transferencias y catálogo
- [ ] Identidad y auditoría
- [ ] Build de producción y despliegue
