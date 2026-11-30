import { Link } from 'react-router-dom'
import { Badge } from '../components/ui/Badge'
import { Card } from '../components/ui/Card'
import { DataTable } from '../components/ui/DataTable'
import type { Column } from '../components/ui/DataTable'
import { PixelDivider } from '../components/ui/PixelDivider'
import { PixelSprite } from '../components/ui/PixelSprite'
import { StatCard } from '../components/ui/StatCard'
import { formatCurrency, formatNumber } from '../lib/format'

type SedeResumen = {
  idSede: number
  sede: string
  unidades: number
  ventas: number
  pedidos: number
  alertas: number
}

const CORPORATIVO: SedeResumen[] = [
  { idSede: 1, sede: 'Sede Norte Bogotá', unidades: 3091, ventas: 19855676, pedidos: 59, alertas: 8 },
  { idSede: 2, sede: 'Centro Distribución', unidades: 9764, ventas: 18639169, pedidos: 58, alertas: 0 },
  { idSede: 3, sede: 'Sede Regional Cali', unidades: 3777, ventas: 18556795, pedidos: 59, alertas: 8 },
  { idSede: 4, sede: 'Sede Sur Bogotá', unidades: 1476, ventas: 9045309, pedidos: 28, alertas: 5 },
  { idSede: 5, sede: 'Sede Barranquilla', unidades: 2805, ventas: 10008914, pedidos: 29, alertas: 0 },
]

const COLUMNS: Array<Column<SedeResumen>> = [
  { key: 'idSede', header: 'Sede', render: (row) => `#${row.idSede}` },
  { key: 'sede', header: 'Nombre' },
  { key: 'unidades', header: 'Unidades', align: 'right', render: (row) => formatNumber(row.unidades) },
  { key: 'ventas', header: 'Ventas', align: 'right', render: (row) => formatCurrency(row.ventas) },
  { key: 'pedidos', header: 'Pedidos', align: 'right', render: (row) => formatNumber(row.pedidos) },
  {
    key: 'alertas',
    header: 'Alertas',
    align: 'right',
    render: (row) =>
      row.alertas > 0 ? <Badge tone="warn">[!] {row.alertas}</Badge> : <Badge tone="ok">[■] 0</Badge>,
  },
]

export function DashboardPage() {
  return (
    <div className="page">
      <header className="page__header">
        <div>
          <span className="page__eyebrow">Panel de control · corte 2026-11-30</span>
          <h1 className="page__title">Códice de operaciones</h1>
          <p className="page__subtitle">
            Vista consolidada de las cinco sedes. Datos de ejemplo tomados del reporte corporativo real.
          </p>
        </div>
        <div className="page__actions">
          <Badge tone="ok">[■] 6 servicios</Badge>
          <Badge tone="info">[::] PostgreSQL 18</Badge>
        </div>
      </header>

      <section className="hero-banner">
        <PixelSprite name="book" size={64} />
        <div className="hero-banner__content">
          <h2 className="hero-banner__title">El pergamino está listo</h2>
          <p className="hero-banner__text">
            La capa de datos, las vistas y el backend están implementados. Esta interfaz es el
            siguiente capítulo: navegar, filtrar y operar sin perder la estética del códice.
          </p>
          <div className="row">
            <Link className="btn btn--accent btn--sm" to="/styleguide">
              [*] Ver styleguide
            </Link>
            <Link className="btn btn--ghost btn--sm" to="/reportes">
              [::] Abrir reportes
            </Link>
          </div>
        </div>
      </section>

      <section className="grid grid--4">
        <StatCard
          label="Ventas completadas"
          value={formatCurrency(76105863)}
          hint="5 sedes · 2026"
          tone="primary"
        />
        <StatCard
          label="Unidades en inventario"
          value={formatNumber(20913)}
          hint="140 registros de stock"
          tone="accent"
        />
        <StatCard
          label="Pedidos pendientes"
          value={formatNumber(58)}
          hint="Vista de pedidos pendientes"
          tone="border"
        />
        <StatCard
          label="Alertas de stock"
          value={formatNumber(21)}
          hint="Existencia bajo mínimo"
          tone="border"
        />
      </section>

      <PixelDivider label=":: REPORTE CORPORATIVO ::" />

      <section className="grid grid--2">
        <Card
          title="Consolidado por sede"
          meta="vista_reporte_corporativo"
          footer={
            <span className="muted">
              Total: {formatNumber(20913)} unidades · {formatCurrency(76105863)} en ventas completadas.
            </span>
          }
        >
          <DataTable columns={COLUMNS} rows={CORPORATIVO} rowKey={(row) => row.idSede} />
        </Card>

        <div className="stack">
          <Card title="Alertas de reabastecimiento" meta="21 registros">
            <div className="alert-list">
              <div className="alert-item">
                <span className="alert-item__mark">[!]</span>
                <div className="alert-item__body">
                  <span className="alert-item__title">SKU-00003 · Tienda Norte</span>
                  <span className="alert-item__meta">Déficit de 104 unidades · pedido 306</span>
                </div>
              </div>
              <div className="alert-item">
                <span className="alert-item__mark">[!]</span>
                <div className="alert-item__body">
                  <span className="alert-item__title">SKU-00001 · Tienda Cali</span>
                  <span className="alert-item__meta">Déficit de 58 unidades · pedido 45</span>
                </div>
              </div>
              <div className="alert-item">
                <span className="alert-item__mark">[!]</span>
                <div className="alert-item__body">
                  <span className="alert-item__title">SKU-00004 · Tienda Barranquilla</span>
                  <span className="alert-item__meta">Déficit de 25 unidades · pedido 72</span>
                </div>
              </div>
            </div>
          </Card>

          <Card title="Accesos rápidos" meta="operación">
            <div className="quick-links">
              <Link className="quick-link" to="/ventas/pedidos">
                <PixelSprite name="coin" size={20} /> Pedidos
              </Link>
              <Link className="quick-link" to="/inventario">
                <PixelSprite name="crate" size={20} /> Inventario
              </Link>
              <Link className="quick-link" to="/compras/ordenes">
                <PixelSprite name="cart" size={20} /> Compras
              </Link>
              <Link className="quick-link" to="/reportes">
                <PixelSprite name="chart" size={20} /> Reportes
              </Link>
            </div>
          </Card>
        </div>
      </section>
    </div>
  )
}
