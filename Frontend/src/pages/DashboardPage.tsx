import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { DataTable } from '../components/ui/DataTable'
import type { Column } from '../components/ui/DataTable'
import { EmptyState } from '../components/ui/EmptyState'
import { Loading } from '../components/ui/Loading'
import { PixelDivider } from '../components/ui/PixelDivider'
import { PixelSprite } from '../components/ui/PixelSprite'
import { StatCard } from '../components/ui/StatCard'
import { mensajeDeError } from '../lib/api'
import { cargarDashboard } from '../lib/dashboard-api'
import type { CorporativoSede, DashboardData } from '../lib/dashboard-api'
import { formatCurrency, formatNumber } from '../lib/format'

const COLUMNS: Array<Column<CorporativoSede>> = [
  {
    key: 'id_sede',
    header: 'Sede',
    render: (row) => `#${row.id_sede}`,
  },
  { key: 'nombre_sede', header: 'Nombre' },
  { key: 'tipo_sede', header: 'Tipo' },
  {
    key: 'unidades_inventario',
    header: 'Unidades',
    align: 'right',
    render: (row) => formatNumber(Number(row.unidades_inventario)),
  },
  {
    key: 'monto_ventas_completadas',
    header: 'Ventas',
    align: 'right',
    render: (row) => formatCurrency(Number(row.monto_ventas_completadas)),
  },
  {
    key: 'pedidos_completados',
    header: 'Pedidos',
    align: 'right',
    render: (row) => formatNumber(Number(row.pedidos_completados)),
  },
  {
    key: 'alertas_stock',
    header: 'Alertas',
    align: 'right',
    render: (row) =>
      Number(row.alertas_stock) > 0 ? (
        <Badge tone="warn">[!] {row.alertas_stock}</Badge>
      ) : (
        <Badge tone="ok">[■] 0</Badge>
      ),
  },
]

export function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [cargando, setCargando] = useState(true)
  const [intento, setIntento] = useState(0)

  useEffect(() => {
    let activo = true
    cargarDashboard()
      .then((nueva) => {
        if (activo) setData(nueva)
      })
      .catch((err) => {
        if (activo) setError(mensajeDeError(err))
      })
      .finally(() => {
        if (activo) setCargando(false)
      })
    return () => {
      activo = false
    }
  }, [intento])

  function recargar() {
    setCargando(true)
    setError(null)
    setIntento((n) => n + 1)
  }

  const alertas = [...(data?.alertas ?? [])].sort(
    (a, b) => Number(b.faltante) - Number(a.faltante),
  )

  return (
    <div className="page">
      <header className="page__header">
        <div>
          <span className="page__eyebrow">
            Panel de control · datos en vivo
          </span>
          <h1 className="page__title">Pixecodex · operaciones</h1>
          <p className="page__subtitle">
            Vista consolidada de las cinco sedes desde las vistas de reportes.
          </p>
        </div>
        <div className="page__actions">
          <Badge tone="info">[::] 6 servicios configurados</Badge>
          <Badge tone="info">[::] PostgreSQL 18</Badge>
        </div>
      </header>

      <section className="hero-banner">
        <PixelSprite name="book" size={64} />
        <div className="hero-banner__content">
          <h2 className="hero-banner__title">Tus datos están conectados</h2>
          <p className="hero-banner__text">
            Catálogo, inventarios, compras, ventas e identidad se leen en tiempo
            real a través de las vistas consolidadas por <code>postgres_fdw</code>.
          </p>
          <div className="row">
            <Link className="btn btn--accent btn--sm" to="/reportes">
              [::] Abrir reportes
            </Link>
            <Link className="btn btn--ghost btn--sm" to="/ventas/pedidos">
              [+] Ver pedidos
            </Link>
          </div>
        </div>
      </section>

      {cargando && <Loading text="Consultando las cinco sedes…" />}

      {!cargando && error && (
        <Card title="No se pudo cargar el dashboard" meta="error de conexión">
          <div className="stack">
            <p className="field__error">[!] {error}</p>
            <p className="muted">
              Verifica que los seis servicios estén en línea y que el servicio de
              reportes apunte a una base con las vistas creadas.
            </p>
            <div className="row">
              <Button variant="accent" size="sm" onClick={recargar}>
                [R] Reintentar
              </Button>
            </div>
          </div>
        </Card>
      )}

      {!cargando && data && (
        <>
          <section className="grid grid--4">
            <StatCard
              label="Ventas completadas"
              value={formatCurrency(data.totales.ventas)}
              hint={`${data.totales.pedidosCompletados} pedidos completados`}
              tone="primary"
            />
            <StatCard
              label="Unidades en inventario"
              value={formatNumber(data.totales.unidades)}
              hint={formatCurrency(data.totales.valorInventario)}
              tone="accent"
            />
            <StatCard
              label="Pedidos pendientes"
              value={formatNumber(data.totales.pedidosPendientes)}
              hint="Saldo por despachar"
              tone="border"
            />
            <StatCard
              label="Alertas de stock"
              value={formatNumber(data.totales.alertas)}
              hint="Existencia bajo mínimo"
              tone="border"
            />
          </section>

          <PixelDivider label={`:: REPORTE CORPORATIVO · ${data.fuente} ::`} />

          <Card
            title="Consolidado por sede"
            meta="vista_reporte_corporativo"
            footer={
              <span className="muted">
                Total: {formatNumber(data.totales.unidades)} unidades ·{' '}
                {formatCurrency(data.totales.ventas)} en ventas completadas.
              </span>
            }
          >
            <DataTable
              columns={COLUMNS}
              rows={data.sedes}
              rowKey={(row) => row.id_sede}
            />
          </Card>

          <section className="grid grid--2">
            <Card
              title="Alertas de reabastecimiento"
              meta={`${data.totales.alertas} registros`}
            >
              {alertas.length === 0 ? (
                <EmptyState
                  title="Sin alertas"
                  message="Todas las existencias están por encima del stock mínimo."
                />
              ) : (
                <div className="alert-list">
                  {alertas.map((alerta) => (
                    <div
                      className="alert-item"
                      key={`${alerta.id_sede}-${alerta.id_almacen}-${alerta.id_producto}`}
                    >
                      <span className="alert-item__mark">[!]</span>
                      <div className="alert-item__body">
                        <span className="alert-item__title">
                          {alerta.sku} · {alerta.nombre_producto}
                        </span>
                        <span className="alert-item__meta">
                          {alerta.nombre_sede} · {alerta.nombre_almacen} · faltan{' '}
                          {alerta.faltante} (mín. {alerta.stock_minimo})
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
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
          </section>
        </>
      )}
    </div>
  )
}
