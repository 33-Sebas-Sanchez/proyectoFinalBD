import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { useAuth } from '../context/useAuth'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import type { Column } from '../components/ui/DataTable'
import { FilterableDataTable } from '../components/ui/FilterableDataTable'
import { Input } from '../components/ui/Field'
import { Loading } from '../components/ui/Loading'
import { Modal } from '../components/ui/Modal'
import { Notice } from '../components/ui/Notice'
import { apiFetch, mensajeDeError, patchJson } from '../lib/api'
import { formatDate, formatNumber } from '../lib/format'

type InventarioRow = {
  id_sede: number
  id_almacen: number
  id_producto: number
  existencia_actual: number
  stock_minimo: number
  faltante: number
  fecha_actualizacion: string
}

type Almacen = {
  id_almacen: number
  id_sede: number
  nombre_sede: string
  nombre_almacen: string
}

type Producto = {
  id_producto: number
  sku: string
  nombre: string
}

/**
 * Consulta de existencias por sede/almacén y ajuste de stock contra `inventarios-service`.
 */
export function InventarioPage() {
  const { session } = useAuth()
  const [rows, setRows] = useState<InventarioRow[]>([])
  const [almacenes, setAlmacenes] = useState<Almacen[]>([])
  const [productos, setProductos] = useState<Producto[]>([])
  const [soloAlertas, setSoloAlertas] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [refresh, setRefresh] = useState(0)

  const [editing, setEditing] = useState<InventarioRow | null>(null)
  const [existenciaActual, setExistenciaActual] = useState('0')
  const [stockMinimo, setStockMinimo] = useState('0')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const puedeEditar = ['Administrador', 'Inventario'].includes(session?.rol ?? '')

  const almacenPorId = useMemo(
    () => new Map(almacenes.map((a) => [a.id_almacen, `${a.nombre_almacen} (${a.nombre_sede})`])),
    [almacenes],
  )
  const productoPorId = useMemo(
    () => new Map(productos.map((p) => [p.id_producto, `${p.sku} · ${p.nombre}`])),
    [productos],
  )

  useEffect(() => {
    let active = true
    const query = soloAlertas ? '/api/inventarios?soloAlertas=true&limite=200' : '/api/inventarios?limite=200'
    Promise.all([
      apiFetch<InventarioRow[]>('inventarios', query),
      apiFetch<Almacen[]>('catalogo', '/api/almacenes'),
      apiFetch<Producto[]>('catalogo', '/api/productos?limite=200'),
    ])
      .then(([inv, warehouses, products]) => {
        if (!active) return
        setRows(inv)
        setAlmacenes(warehouses)
        setProductos(products)
        setError(null)
      })
      .catch((cause) => {
        if (active) setError(mensajeDeError(cause))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [refresh, soloAlertas])

  function reload() {
    setLoading(true)
    setError(null)
    setRefresh((n) => n + 1)
  }

  function abrirEdicion(row: InventarioRow) {
    setEditing(row)
    setExistenciaActual(String(row.existencia_actual))
    setStockMinimo(String(row.stock_minimo))
    setFormError(null)
    setSuccess(null)
  }

  async function guardarStock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!editing) return
    const nuevaExistencia = Number(existenciaActual)
    const nuevoMinimo = Number(stockMinimo)
    if (
      !Number.isInteger(nuevaExistencia) ||
      nuevaExistencia < 0 ||
      !Number.isInteger(nuevoMinimo) ||
      nuevoMinimo < 0
    ) {
      setFormError('Existencia actual y stock mínimo deben ser enteros mayores o iguales a cero.')
      return
    }

    setSaving(true)
    setFormError(null)
    try {
      await patchJson<InventarioRow>(
        'inventarios',
        `/api/inventarios/${editing.id_almacen}/${editing.id_producto}`,
        {
          existenciaActual: nuevaExistencia,
          stockMinimo: nuevoMinimo,
        },
      )
      const label = productoPorId.get(editing.id_producto) ?? `Producto #${editing.id_producto}`
      setEditing(null)
      setSuccess(`Stock actualizado para ${label} en almacén #${editing.id_almacen}.`)
      reload()
    } catch (cause) {
      setFormError(mensajeDeError(cause))
    } finally {
      setSaving(false)
    }
  }

  const columnas: Array<Column<InventarioRow>> = [
    { key: 'id_sede', header: 'Sede', align: 'right' },
    {
      key: 'id_almacen',
      header: 'Almacén',
      render: (row) => almacenPorId.get(row.id_almacen) ?? `#${row.id_almacen}`,
    },
    {
      key: 'id_producto',
      header: 'Producto',
      render: (row) => productoPorId.get(row.id_producto) ?? `#${row.id_producto}`,
    },
    {
      key: 'existencia_actual',
      header: 'Existencia',
      align: 'right',
      render: (row) => formatNumber(Number(row.existencia_actual)),
    },
    {
      key: 'stock_minimo',
      header: 'Mínimo',
      align: 'right',
      render: (row) => formatNumber(Number(row.stock_minimo)),
    },
    {
      key: 'alerta',
      header: 'Estado',
      render: (row) =>
        row.existencia_actual === 0 || row.existencia_actual < row.stock_minimo ? (
          <Badge tone="warn">[!] Alerta ({row.faltante})</Badge>
        ) : (
          <Badge tone="ok">[■] Normal</Badge>
        ),
    },
    {
      key: 'fecha_actualizacion',
      header: 'Actualización',
      render: (row) => formatDate(row.fecha_actualizacion),
    },
    ...(puedeEditar
      ? [
          {
            key: 'acciones',
            header: 'Acciones',
            render: (row: InventarioRow) => (
              <Button variant="ghost" size="sm" onClick={() => abrirEdicion(row)}>
                Ajustar
              </Button>
            ),
          },
        ]
      : []),
  ]

  return (
    <div className="page">
      <header className="page__header">
        <div>
          <span className="page__eyebrow">Inventarios · tabla particionada por sede</span>
          <h1 className="page__title">Inventario</h1>
          <p className="page__subtitle">
            Existencias por sede, almacén y producto con ajuste directo de stock y alertas.
          </p>
        </div>
        <div className="page__actions">
          <Badge tone="info">[::] inventarios</Badge>
          <Button
            variant={soloAlertas ? 'accent' : 'ghost'}
            onClick={() => {
              setLoading(true)
              setSoloAlertas((v) => !v)
            }}
          >
            {soloAlertas ? '[!] Mostrando solo alertas' : '[!] Filtrar alertas'}
          </Button>
        </div>
      </header>

      <Notice message={success} onClose={() => setSuccess(null)} />

      <Card
        title={soloAlertas ? 'Productos en alerta de reabastecimiento' : 'Existencias actuales'}
        meta="últimos 200 registros"
        footer={
          <div className="row row--between">
            <span className="muted">
              Los registros viven en particiones físicas `inventarios_sede_1..5`.
            </span>
            <Button variant="ghost" size="sm" disabled={loading} onClick={reload}>
              [R] Actualizar
            </Button>
          </div>
        }
      >
        {loading ? (
          <Loading text="Consultando inventario…" />
        ) : error ? (
          <div className="stack">
            <p className="field__error">[!] {error}</p>
            <div>
              <Button variant="accent" size="sm" onClick={reload}>
                [R] Reintentar
              </Button>
            </div>
          </div>
        ) : (
          <FilterableDataTable
            label="registros de inventario"
            empty="No hay registros de inventario para mostrar."
            columns={columnas}
            rows={rows}
            rowKey={(row) => `${row.id_sede}-${row.id_almacen}-${row.id_producto}`}
          />
        )}
      </Card>

      <Modal
        open={Boolean(editing)}
        title="Ajustar existencias y stock mínimo"
        onClose={() => !saving && setEditing(null)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditing(null)} disabled={saving}>
              Cancelar
            </Button>
            <Button variant="accent" type="submit" form="stock-form" disabled={saving}>
              {saving ? '[..] Guardando…' : '[■] Guardar ajuste'}
            </Button>
          </>
        }
      >
        {editing && (
          <form id="stock-form" className="stack" onSubmit={guardarStock}>
            <Input
              label="Almacén"
              value={almacenPorId.get(editing.id_almacen) ?? `#${editing.id_almacen}`}
              readOnly
            />
            <Input
              label="Producto"
              value={productoPorId.get(editing.id_producto) ?? `#${editing.id_producto}`}
              readOnly
            />
            <div className="grid grid--2">
              <Input
                label="Existencia actual"
                type="number"
                min={0}
                step={1}
                value={existenciaActual}
                onChange={(e) => setExistenciaActual(e.target.value)}
                required
              />
              <Input
                label="Stock mínimo"
                type="number"
                min={0}
                step={1}
                value={stockMinimo}
                onChange={(e) => setStockMinimo(e.target.value)}
                required
              />
            </div>
            {formError && <p className="field__error" role="alert">[!] {formError}</p>}
          </form>
        )}
      </Modal>
    </div>
  )
}
