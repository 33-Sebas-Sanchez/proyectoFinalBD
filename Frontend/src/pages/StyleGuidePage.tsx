import { useState } from 'react'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { DataTable } from '../components/ui/DataTable'
import type { Column } from '../components/ui/DataTable'
import { EmptyState } from '../components/ui/EmptyState'
import { Input, Select, Textarea } from '../components/ui/Field'
import { Loading } from '../components/ui/Loading'
import { Modal } from '../components/ui/Modal'
import { PixelDivider } from '../components/ui/PixelDivider'
import { PixelSprite } from '../components/ui/PixelSprite'
import type { SpriteName } from '../components/ui/PixelSprite'
import { StatCard } from '../components/ui/StatCard'
import { Tabs } from '../components/ui/Tabs'
import { formatCurrency } from '../lib/format'

const PALETTE = [
  { token: 'bg', name: '--bg', use: 'Fondo general' },
  { token: 'surface', name: '--surface', use: 'Tarjetas y paneles' },
  { token: 'ink', name: '--ink', use: 'Texto y sombras' },
  { token: 'primary', name: '--primary', use: 'Acciones principales' },
  { token: 'border', name: '--border', use: 'Bordes y divisores' },
  { token: 'accent', name: '--accent', use: 'Estados activos' },
]

const SPRITES: SpriteName[] = ['book', 'crate', 'coin', 'cart', 'alert', 'user', 'chart']

type DemoRow = {
  id: number
  nombre: string
  estado: string
  monto: number
}

const DEMO_ROWS: DemoRow[] = [
  { id: 1, nombre: 'Pedido 350', estado: 'Completado', monto: 1250000 },
  { id: 2, nombre: 'Pedido 349', estado: 'Pendiente', monto: 890000 },
  { id: 3, nombre: 'Pedido 348', estado: 'Cancelado', monto: 0 },
]

const DEMO_COLUMNS: Array<Column<DemoRow>> = [
  { key: 'id', header: '#' },
  { key: 'nombre', header: 'Documento' },
  {
    key: 'estado',
    header: 'Estado',
    render: (row) => (
      <Badge tone={row.estado === 'Completado' ? 'ok' : row.estado === 'Pendiente' ? 'warn' : 'neutral'}>
        {row.estado === 'Completado' ? '[■]' : row.estado === 'Pendiente' ? '[!]' : '[x]'} {row.estado}
      </Badge>
    ),
  },
  {
    key: 'monto',
    header: 'Monto',
    align: 'right',
    render: (row) => formatCurrency(row.monto),
  },
]

export function StyleGuidePage() {
  const [modalOpen, setModalOpen] = useState(false)
  const [tab, setTab] = useState('resumen')

  return (
    <div className="page">
      <header className="page__header">
        <div>
          <span className="page__eyebrow">Paso 1 · cascarón visual</span>
          <h1 className="page__title">Styleguide del códice</h1>
          <p className="page__subtitle">
            Todos los componentes y reglas de <code>DESIGN.md</code> en una sola página.
          </p>
        </div>
        <Badge tone="warn">[*] validar estética</Badge>
      </header>

      <Card title="Paleta de color" meta="solo variables permitidas">
        <div className="swatch-grid">
          {PALETTE.map((item) => (
            <div className="swatch" key={item.token}>
              <div
                className="swatch__color"
                style={{ background: `var(--${item.token})` }}
              />
              <div className="swatch__label">
                <strong>{item.name}</strong>
                {item.use}
              </div>
            </div>
          ))}
        </div>
      </Card>

      <PixelDivider label=":: TIPOGRAFÍA ::" />

      <section className="grid grid--2">
        <Card title="Silkscreen" meta="encabezados">
          <div className="stack">
            <h1 style={{ fontSize: 28 }}>Códice pixelado</h1>
            <h2 style={{ fontSize: 20 }}>Inventario y ventas</h2>
            <h3 style={{ fontSize: 14 }}>Título de tarjeta</h3>
          </div>
        </Card>
        <Card title="IBM Plex Mono" meta="cuerpo, inputs y botones">
          <div className="stack">
            <p>
              Texto de cuerpo para tablas, formularios y mensajes del sistema. La legibilidad
              manda: 14 px base y 1.6 de interlineado.
            </p>
            <code>SELECT * FROM reportes.vista_reporte_corporativo;</code>
            <span className="muted">Texto secundario en --border.</span>
          </div>
        </Card>
      </section>

      <PixelDivider label=":: BOTONES ::" />

      <Card title="Variantes y tamaños" meta="movimiento seco">
        <div className="row">
          <Button>Primario</Button>
          <Button variant="accent">Acento</Button>
          <Button variant="ghost">Fantasma</Button>
          <Button variant="danger">Peligro</Button>
          <Button size="sm">Pequeño</Button>
          <Button disabled>Deshabilitado</Button>
        </div>
      </Card>

      <PixelDivider label=":: BADGES ::" />

      <Card title="Estados" meta="ASCII, sin emojis">
        <div className="row">
          <Badge tone="ok">[■] Activo</Badge>
          <Badge tone="warn">[!] Alerta</Badge>
          <Badge tone="info">[::] En tránsito</Badge>
          <Badge tone="neutral">[ ] Pendiente</Badge>
        </div>
      </Card>

      <PixelDivider label=":: FORMULARIOS ::" />

      <Card title="Campos" meta="bordes duros, sin curvas">
        <div className="grid grid--2">
          <Input label="Nombre del producto" placeholder="Producto 01" hint="Texto de ayuda" />
          <Input label="SKU" defaultValue="SKU-00001" error="El SKU ya existe" />
          <Select label="Sede" defaultValue="1">
            <option value="1">Sede Norte Bogotá</option>
            <option value="2">Centro Distribución</option>
            <option value="3">Sede Regional Cali</option>
            <option value="4">Sede Sur Bogotá</option>
            <option value="5">Sede Barranquilla</option>
          </Select>
          <Textarea label="Observaciones" placeholder="Notas de la operación…" />
        </div>
      </Card>

      <PixelDivider label=":: TARJETAS Y MÉTRICAS ::" />

      <section className="grid grid--4">
        <StatCard label="Ventas" value={formatCurrency(76105863)} hint="Completadas" />
        <StatCard label="Inventario" value="20.913" hint="Unidades" tone="accent" />
        <StatCard label="Pendientes" value="58" hint="Pedidos" tone="border" />
        <StatCard label="Alertas" value="21" hint="Stock bajo" tone="border" />
      </section>

      <Card title="Tarjeta protagonista" meta="sombra escalonada" hero>
        <p>
          Para banners y contenedores principales se usa la sombra doble de 4 px en
          <code>--border</code> y 8 px en <code>--ink</code>. Sin blur, sin degradados.
        </p>
      </Card>

      <PixelDivider label=":: TABLA ::" />

      <Card title="Tabla de ejemplo" meta="filas alternadas">
        <DataTable columns={DEMO_COLUMNS} rows={DEMO_ROWS} rowKey={(row) => row.id} />
      </Card>

      <PixelDivider label=":: TABS Y MODAL ::" />

      <Card title="Navegación local" meta="tabs">
        <div className="stack">
          <Tabs
            items={[
              { id: 'resumen', label: 'Resumen' },
              { id: 'detalle', label: 'Detalle' },
              { id: 'auditoria', label: 'Auditoría' },
            ]}
            active={tab}
            onChange={setTab}
          />
          <p className="muted">Contenido activo: {tab}</p>
          <div className="row">
            <Button variant="accent" onClick={() => setModalOpen(true)}>
              [X] Abrir modal
            </Button>
          </div>
        </div>
      </Card>

      <Modal
        open={modalOpen}
        title="Confirmar operación"
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancelar
            </Button>
            <Button variant="accent" onClick={() => setModalOpen(false)}>
              Confirmar
            </Button>
          </>
        }
      >
        <p>
          Esta es la confirmación de ejemplo. El modal usa fondo sólido, borde de 2 px y sombra
          de 8 px en <code>--accent</code>.
        </p>
      </Modal>

      <PixelDivider label=":: SPRITES 8×8 ::" />

      <Card title="Micro-sprites" meta="shape-rendering=crispEdges">
        <div className="row" style={{ gap: 24 }}>
          {SPRITES.map((name) => (
            <div className="stack stack--tight" key={name} style={{ alignItems: 'center' }}>
              <PixelSprite name={name} size={40} />
              <code>{name}</code>
            </div>
          ))}
        </div>
      </Card>

      <PixelDivider label=":: ESTADOS VACÍOS ::" />

      <section className="grid grid--2">
        <EmptyState
          title="Sin registros"
          message="Cuando una consulta no devuelva filas, se muestra este bloque con una acción sugerida."
          action={<Button size="sm">Crear registro</Button>}
        />
        <Card title="Cargando" meta="spinner pixel">
          <Loading text="Consultando el códice…" />
        </Card>
      </section>

      <PixelDivider label=":: REGLAS ::" />

      <Card title="Checklist de DESIGN.md" meta="obligatorio">
        <ul className="checklist">
          <li className="checklist__item">Solo los 6 colores de la paleta.</li>
          <li className="checklist__item">Cero border-radius y cero blur.</li>
          <li className="checklist__item">Sombras duras desplazadas.</li>
          <li className="checklist__item">Silkscreen + IBM Plex Mono.</li>
          <li className="checklist__item">Iconos ASCII o sprites 8×8 / 16×16.</li>
          <li className="checklist__item">Espaciados en múltiplos de 8 px.</li>
          <li className="checklist__item">Movimiento en pasos, no ease-in-out.</li>
        </ul>
      </Card>
    </div>
  )
}
