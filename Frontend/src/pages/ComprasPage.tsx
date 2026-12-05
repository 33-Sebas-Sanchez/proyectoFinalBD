import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { useAuth } from '../context/useAuth'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { DataTable } from '../components/ui/DataTable'
import type { Column } from '../components/ui/DataTable'
import { FilterableDataTable } from '../components/ui/FilterableDataTable'
import { Input, Select } from '../components/ui/Field'
import { Loading } from '../components/ui/Loading'
import { Modal } from '../components/ui/Modal'
import { Notice } from '../components/ui/Notice'
import { apiFetch, mensajeDeError, postJson } from '../lib/api'
import { formatCurrency, formatDate, todayIso } from '../lib/format'

type OrdenCompra = {
  id_orden_compra: number
  id_proveedor: number
  id_almacen_destino: number
  id_empleado: number
  fecha_orden: string
  fecha_estimada: string
  estado: string
  total_orden: number
}

type OrdenDetalleRespuesta = {
  orden: Omit<OrdenCompra, 'total_orden'>
  detalle: Array<{
    id_orden_compra: number
    id_producto: number
    cantidad_solicitada: number
    costo_unitario: number
  }>
  recepciones: Array<{
    id_recepcion: number
    id_orden_compra: number
    fecha_recepcion: string
    estado: string
  }>
}

type Proveedor = {
  id_proveedor: number
  razon_social: string
  estado: string
}

type Almacen = {
  id_almacen: number
  id_sede: number
  nombre_sede: string
  nombre_almacen: string
  estado: string
}

type Producto = {
  id_producto: number
  sku: string
  nombre: string
  precio_lista: number
  estado: string
}

type LineaOrden = {
  id_producto: number
  cantidad_solicitada: number
  costo_unitario: number
}

type LineaRecepcion = {
  id_producto: number
  cantidad_solicitada: number
  cantidad_recibida: number
}

const ESTADOS_RECEPCION = ['Procesado', 'Parcial', 'Anulado'] as const

function badgeToneOrden(estado: string) {
  if (estado === 'Recibida Total') return 'ok' as const
  if (estado === 'Recibida Parcial' || estado === 'Pendiente') return 'warn' as const
  return 'neutral' as const
}

/**
 * Gestión de órdenes de compra y registro de recepciones contra `compras-service`.
 */
export function ComprasPage() {
  const { session } = useAuth()
  const [ordenes, setOrdenes] = useState<OrdenCompra[]>([])
  const [proveedores, setProveedores] = useState<Proveedor[]>([])
  const [almacenes, setAlmacenes] = useState<Almacen[]>([])
  const [productos, setProductos] = useState<Producto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [refresh, setRefresh] = useState(0)

  const [openCreate, setOpenCreate] = useState(false)
  const [idProveedor, setIdProveedor] = useState('')
  const [idAlmacenDestino, setIdAlmacenDestino] = useState('')
  const [fechaOrden, setFechaOrden] = useState(todayIso)
  const [fechaEstimada, setFechaEstimada] = useState(todayIso)
  const [lineas, setLineas] = useState<LineaOrden[]>([])
  const [savingOrden, setSavingOrden] = useState(false)
  const [ordenFormError, setOrdenFormError] = useState<string | null>(null)

  const [detalleOrden, setDetalleOrden] = useState<OrdenDetalleRespuesta | null>(null)
  const [loadingDetalle, setLoadingDetalle] = useState(false)
  const [detalleError, setDetalleError] = useState<string | null>(null)

  const [recepcionOrdenId, setRecepcionOrdenId] = useState<number | null>(null)
  const [fechaRecepcion, setFechaRecepcion] = useState(todayIso)
  const [estadoRecepcion, setEstadoRecepcion] = useState<string>('Procesado')
  const [lineasRecepcion, setLineasRecepcion] = useState<LineaRecepcion[]>([])
  const [loadingRecepcion, setLoadingRecepcion] = useState(false)
  const [savingRecepcion, setSavingRecepcion] = useState(false)
  const [recepcionError, setRecepcionError] = useState<string | null>(null)

  const puedeOperar = ['Administrador', 'Compras'].includes(session?.rol ?? '')

  const proveedoresActivos = useMemo(
    () => proveedores.filter((item) => item.estado === 'Activo'),
    [proveedores],
  )
  const almacenesActivos = useMemo(
    () => almacenes.filter((item) => item.estado === 'Activo'),
    [almacenes],
  )
  const productosActivos = useMemo(
    () => productos.filter((item) => item.estado === 'Activo'),
    [productos],
  )
  const productoPorId = useMemo(
    () => new Map(productos.map((item) => [item.id_producto, item])),
    [productos],
  )
  const proveedorPorId = useMemo(
    () => new Map(proveedores.map((item) => [item.id_proveedor, item.razon_social])),
    [proveedores],
  )
  const almacenPorId = useMemo(
    () => new Map(almacenes.map((item) => [item.id_almacen, `${item.nombre_almacen} (${item.nombre_sede})`])),
    [almacenes],
  )

  const totalOrden = lineas.reduce(
    (sum, linea) => sum + linea.cantidad_solicitada * linea.costo_unitario,
    0,
  )

  useEffect(() => {
    let active = true
    Promise.all([
      apiFetch<OrdenCompra[]>('compras', '/api/ordenes-compra?limite=200'),
      apiFetch<Proveedor[]>('catalogo', '/api/proveedores'),
      apiFetch<Almacen[]>('catalogo', '/api/almacenes'),
      apiFetch<Producto[]>('catalogo', '/api/productos?limite=200'),
    ])
      .then(([orders, providers, warehouses, products]) => {
        if (!active) return
        setOrdenes(orders)
        setProveedores(providers)
        setAlmacenes(warehouses)
        setProductos(products)
        const firstProvider = providers.find((item) => item.estado === 'Activo')
        const firstWarehouse = warehouses.find((item) => item.estado === 'Activo')
        if (firstProvider) setIdProveedor(String(firstProvider.id_proveedor))
        if (firstWarehouse) setIdAlmacenDestino(String(firstWarehouse.id_almacen))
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
  }, [refresh])

  function reload() {
    setLoading(true)
    setError(null)
    setRefresh((n) => n + 1)
  }

  function abrirCrearOrden() {
    const hoy = todayIso()
    setOrdenFormError(null)
    setSuccess(null)
    setFechaOrden(hoy)
    setFechaEstimada(hoy)
    setLineas(
      productosActivos.length
        ? [
            {
              id_producto: productosActivos[0].id_producto,
              cantidad_solicitada: 1,
              costo_unitario: Number(productosActivos[0].precio_lista),
            },
          ]
        : [],
    )
    setOpenCreate(true)
  }

  function agregarLinea() {
    const disponible = productosActivos.find(
      (item) => !lineas.some((linea) => linea.id_producto === item.id_producto),
    )
    if (!disponible) return
    setLineas((actual) => [
      ...actual,
      {
        id_producto: disponible.id_producto,
        cantidad_solicitada: 1,
        costo_unitario: Number(disponible.precio_lista),
      },
    ])
  }

  function actualizarLinea(index: number, patch: Partial<LineaOrden>) {
    setLineas((actual) =>
      actual.map((linea, pos) => (pos === index ? { ...linea, ...patch } : linea)),
    )
  }

  async function guardarOrden(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setOrdenFormError(null)
    if (!session) return
    if (fechaEstimada < fechaOrden) {
      setOrdenFormError('La fecha estimada debe ser igual o posterior a la fecha de la orden.')
      return
    }
    if (
      !lineas.length ||
      lineas.some((linea) => linea.cantidad_solicitada < 1 || linea.costo_unitario < 0)
    ) {
      setOrdenFormError('Agrega al menos un producto con cantidad > 0 y costo >= 0.')
      return
    }

    setSavingOrden(true)
    try {
      const resp = await postJson<OrdenDetalleRespuesta>('compras', '/api/ordenes-compra', {
        idProveedor: Number(idProveedor),
        idAlmacenDestino: Number(idAlmacenDestino),
        idEmpleado: session.idEmpleado,
        fechaOrden,
        fechaEstimada,
        estado: 'Pendiente',
        detalles: lineas.map((linea) => ({
          idProducto: linea.id_producto,
          cantidadSolicitada: linea.cantidad_solicitada,
          costoUnitario: linea.costo_unitario,
        })),
      })
      setOpenCreate(false)
      setSuccess(`Orden de compra #${resp.orden.id_orden_compra} creada correctamente.`)
      reload()
    } catch (cause) {
      setOrdenFormError(mensajeDeError(cause))
    } finally {
      setSavingOrden(false)
    }
  }

  async function verDetalle(idOrden: number) {
    setDetalleError(null)
    setLoadingDetalle(true)
    setDetalleOrden(null)
    try {
      const data = await apiFetch<OrdenDetalleRespuesta>('compras', `/api/ordenes-compra/${idOrden}`)
      setDetalleOrden(data)
    } catch (cause) {
      setDetalleError(mensajeDeError(cause))
    } finally {
      setLoadingDetalle(false)
    }
  }

  async function abrirRecepcion(idOrden: number) {
    setRecepcionOrdenId(idOrden)
    setRecepcionError(null)
    setSuccess(null)
    setFechaRecepcion(todayIso())
    setEstadoRecepcion('Procesado')
    setLineasRecepcion([])
    setLoadingRecepcion(true)
    try {
      const data = await apiFetch<OrdenDetalleRespuesta>('compras', `/api/ordenes-compra/${idOrden}`)
      setLineasRecepcion(
        data.detalle.map((item) => ({
          id_producto: item.id_producto,
          cantidad_solicitada: item.cantidad_solicitada,
          cantidad_recibida: item.cantidad_solicitada,
        })),
      )
    } catch (cause) {
      setRecepcionError(mensajeDeError(cause))
    } finally {
      setLoadingRecepcion(false)
    }
  }

  async function guardarRecepcion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!recepcionOrdenId) return
    setRecepcionError(null)
    if (
      !lineasRecepcion.length ||
      lineasRecepcion.some((linea) => linea.cantidad_recibida < 0)
    ) {
      setRecepcionError('Las cantidades recibidas deben ser mayores o iguales a cero.')
      return
    }

    setSavingRecepcion(true)
    try {
      await postJson<OrdenDetalleRespuesta>('compras', '/api/recepciones', {
        idOrdenCompra: recepcionOrdenId,
        fechaRecepcion,
        estado: estadoRecepcion,
        detalles: lineasRecepcion.map((linea) => ({
          idProducto: linea.id_producto,
          cantidadRecibida: linea.cantidad_recibida,
        })),
      })
      const id = recepcionOrdenId
      setRecepcionOrdenId(null)
      setSuccess(`Recepción registrada para la orden de compra #${id}.`)
      reload()
    } catch (cause) {
      setRecepcionError(mensajeDeError(cause))
    } finally {
      setSavingRecepcion(false)
    }
  }

  const columnas: Array<Column<OrdenCompra>> = [
    { key: 'id_orden_compra', header: 'Orden', render: (row) => `#${row.id_orden_compra}` },
    {
      key: 'id_proveedor',
      header: 'Proveedor',
      render: (row) => proveedorPorId.get(row.id_proveedor) ?? `#${row.id_proveedor}`,
    },
    {
      key: 'id_almacen_destino',
      header: 'Destino',
      render: (row) => almacenPorId.get(row.id_almacen_destino) ?? `#${row.id_almacen_destino}`,
    },
    { key: 'fecha_orden', header: 'Ordenada', render: (row) => formatDate(row.fecha_orden) },
    { key: 'fecha_estimada', header: 'Estimada', render: (row) => formatDate(row.fecha_estimada) },
    {
      key: 'estado',
      header: 'Estado',
      render: (row) => <Badge tone={badgeToneOrden(row.estado)}>{row.estado}</Badge>,
    },
    {
      key: 'total_orden',
      header: 'Valor',
      align: 'right',
      render: (row) => formatCurrency(Number(row.total_orden)),
    },
    {
      key: 'acciones',
      header: 'Acciones',
      render: (row) => (
        <div className="row">
          <Button variant="ghost" size="sm" onClick={() => verDetalle(row.id_orden_compra)}>
            Detalle
          </Button>
          {puedeOperar && row.estado !== 'Cancelada' && (
            <Button variant="accent" size="sm" onClick={() => abrirRecepcion(row.id_orden_compra)}>
              Recibir
            </Button>
          )}
        </div>
      ),
    },
  ]

  return (
    <div className="page">
      <header className="page__header">
        <div>
          <span className="page__eyebrow">Compras y abastecimiento</span>
          <h1 className="page__title">Órdenes de compra</h1>
          <p className="page__subtitle">
            Consulta órdenes, crea nuevas solicitudes a proveedores y registra recepciones en bodega.
          </p>
        </div>
        <div className="page__actions">
          <Badge tone="info">[::] compras</Badge>
          {puedeOperar && (
            <Button
              variant="accent"
              onClick={abrirCrearOrden}
              disabled={!proveedoresActivos.length || !almacenesActivos.length || !productosActivos.length}
            >
              [+] Nueva orden
            </Button>
          )}
        </div>
      </header>

      <Notice message={success} onClose={() => setSuccess(null)} />

      <Card
        title="Órdenes registradas"
        meta="últimos 200 registros"
        footer={
          <div className="row row--between">
            <span className="muted">
              Proveedor, almacén, empleado y productos se validan contra catálogo e identidad.
            </span>
            <Button variant="ghost" size="sm" disabled={loading} onClick={reload}>
              [R] Actualizar
            </Button>
          </div>
        }
      >
        {loading ? (
          <Loading text="Consultando órdenes de compra…" />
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
            label="órdenes de compra"
            empty="No hay órdenes de compra registradas."
            columns={columnas}
            rows={ordenes}
            rowKey={(row) => row.id_orden_compra}
          />
        )}
      </Card>

      <Modal
        open={openCreate}
        title="Nueva orden de compra"
        onClose={() => !savingOrden && setOpenCreate(false)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpenCreate(false)} disabled={savingOrden}>
              Cancelar
            </Button>
            <Button variant="accent" type="submit" form="orden-form" disabled={savingOrden || !lineas.length}>
              {savingOrden ? '[..] Guardando…' : '[+] Crear orden'}
            </Button>
          </>
        }
      >
        <form id="orden-form" className="stack" onSubmit={guardarOrden}>
          <div className="grid grid--2">
            <Select label="Proveedor" value={idProveedor} onChange={(e) => setIdProveedor(e.target.value)} required>
              {proveedoresActivos.map((prov) => (
                <option key={prov.id_proveedor} value={prov.id_proveedor}>
                  #{prov.id_proveedor} · {prov.razon_social}
                </option>
              ))}
            </Select>
            <Select
              label="Almacén destino"
              value={idAlmacenDestino}
              onChange={(e) => setIdAlmacenDestino(e.target.value)}
              required
            >
              {almacenesActivos.map((alm) => (
                <option key={alm.id_almacen} value={alm.id_almacen}>
                  #{alm.id_almacen} · {alm.nombre_almacen} ({alm.nombre_sede})
                </option>
              ))}
            </Select>
            <Input
              label="Fecha orden"
              type="date"
              value={fechaOrden}
              onChange={(e) => setFechaOrden(e.target.value)}
              required
            />
            <Input
              label="Fecha estimada"
              type="date"
              min={fechaOrden}
              value={fechaEstimada}
              onChange={(e) => setFechaEstimada(e.target.value)}
              required
            />
          </div>

          <div className="row row--between">
            <h3 className="form-section-title">Productos solicitados</h3>
            <Button variant="ghost" size="sm" onClick={agregarLinea} disabled={lineas.length >= productosActivos.length}>
              [+] Agregar línea
            </Button>
          </div>

          {lineas.map((linea, index) => (
            <div className="order-line" key={`oc-linea-${index}`}>
              <Select
                label={`Producto ${index + 1}`}
                value={linea.id_producto}
                onChange={(e) => {
                  const id = Number(e.target.value)
                  const prod = productoPorId.get(id)
                  actualizarLinea(index, {
                    id_producto: id,
                    costo_unitario: Number(prod?.precio_lista ?? 0),
                  })
                }}
                required
              >
                {productosActivos.map((prod) => (
                  <option
                    key={prod.id_producto}
                    value={prod.id_producto}
                    disabled={lineas.some((item, pos) => pos !== index && item.id_producto === prod.id_producto)}
                  >
                    {prod.sku} · {prod.nombre}
                  </option>
                ))}
              </Select>
              <Input
                label="Cantidad"
                type="number"
                min={1}
                step={1}
                value={linea.cantidad_solicitada}
                onChange={(e) => actualizarLinea(index, { cantidad_solicitada: Number(e.target.value) })}
                required
              />
              <Input
                label="Costo unitario"
                type="number"
                min={0}
                step="0.01"
                value={linea.costo_unitario}
                onChange={(e) => actualizarLinea(index, { costo_unitario: Number(e.target.value) })}
                required
              />
              <Button
                variant="danger"
                size="sm"
                aria-label={`Quitar línea ${index + 1}`}
                disabled={lineas.length === 1}
                onClick={() => setLineas((actual) => actual.filter((_, pos) => pos !== index))}
              >
                [X]
              </Button>
            </div>
          ))}

          <div className="order-total">
            <span>Total estimado</span>
            <strong>{formatCurrency(totalOrden)}</strong>
          </div>

          {ordenFormError && <p className="field__error" role="alert">[!] {ordenFormError}</p>}
        </form>
      </Modal>

      <Modal
        open={Boolean(loadingDetalle || detalleOrden || detalleError)}
        title={detalleOrden ? `Orden de compra #${detalleOrden.orden.id_orden_compra}` : 'Detalle de orden'}
        onClose={() => {
          setDetalleOrden(null)
          setDetalleError(null)
        }}
      >
        {loadingDetalle ? (
          <Loading text="Cargando detalle de orden…" />
        ) : detalleError ? (
          <p className="field__error">[!] {detalleError}</p>
        ) : detalleOrden ? (
          <div className="stack">
            <div className="grid grid--2">
              <Input
                label="Proveedor"
                value={proveedorPorId.get(detalleOrden.orden.id_proveedor) ?? `#${detalleOrden.orden.id_proveedor}`}
                readOnly
              />
              <Input
                label="Almacén destino"
                value={almacenPorId.get(detalleOrden.orden.id_almacen_destino) ?? `#${detalleOrden.orden.id_almacen_destino}`}
                readOnly
              />
              <Input label="Estado" value={detalleOrden.orden.estado} readOnly />
              <Input label="Fecha estimada" value={formatDate(detalleOrden.orden.fecha_estimada)} readOnly />
            </div>

            <h3 className="form-section-title">Ítems de la orden</h3>
            <DataTable
              rows={detalleOrden.detalle}
              rowKey={(item) => item.id_producto}
              columns={[
                {
                  key: 'id_producto',
                  header: 'Producto',
                  render: (item) => {
                    const p = productoPorId.get(item.id_producto)
                    return p ? `${p.sku} · ${p.nombre}` : `#${item.id_producto}`
                  },
                },
                { key: 'cantidad_solicitada', header: 'Cantidad', align: 'right' },
                {
                  key: 'costo_unitario',
                  header: 'Costo unitario',
                  align: 'right',
                  render: (item) => formatCurrency(Number(item.costo_unitario)),
                },
              ]}
            />

            <h3 className="form-section-title">Recepciones registradas</h3>
            <DataTable
              rows={detalleOrden.recepciones}
              rowKey={(item) => item.id_recepcion}
              empty="Aún no hay recepciones para esta orden."
              columns={[
                { key: 'id_recepcion', header: 'Recepción', render: (r) => `#${r.id_recepcion}` },
                { key: 'fecha_recepcion', header: 'Fecha', render: (r) => formatDate(r.fecha_recepcion) },
                { key: 'estado', header: 'Estado' },
              ]}
            />
          </div>
        ) : null}
      </Modal>

      <Modal
        open={recepcionOrdenId !== null}
        title={`Registrar recepción · Orden #${recepcionOrdenId ?? ''}`}
        onClose={() => !savingRecepcion && setRecepcionOrdenId(null)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setRecepcionOrdenId(null)} disabled={savingRecepcion}>
              Cancelar
            </Button>
            <Button
              variant="accent"
              type="submit"
              form="recepcion-form"
              disabled={savingRecepcion || loadingRecepcion || !lineasRecepcion.length}
            >
              {savingRecepcion ? '[..] Guardando…' : '[+] Registrar recepción'}
            </Button>
          </>
        }
      >
        {loadingRecepcion ? (
          <Loading text="Cargando productos de la orden…" />
        ) : (
          <form id="recepcion-form" className="stack" onSubmit={guardarRecepcion}>
            <div className="grid grid--2">
              <Input
                label="Fecha de recepción"
                type="date"
                value={fechaRecepcion}
                onChange={(e) => setFechaRecepcion(e.target.value)}
                required
              />
              <Select
                label="Estado de recepción"
                value={estadoRecepcion}
                onChange={(e) => setEstadoRecepcion(e.target.value)}
                required
              >
                {ESTADOS_RECEPCION.map((est) => (
                  <option key={est} value={est}>
                    {est}
                  </option>
                ))}
              </Select>
            </div>

            <h3 className="form-section-title">Cantidades recibidas por producto</h3>
            {lineasRecepcion.map((linea, index) => {
              const prod = productoPorId.get(linea.id_producto)
              return (
                <div className="grid grid--2" key={`rec-${linea.id_producto}`}>
                  <Input
                    label={`Solicitado: ${linea.cantidad_solicitada}`}
                    value={prod ? `${prod.sku} · ${prod.nombre}` : `Producto #${linea.id_producto}`}
                    readOnly
                  />
                  <Input
                    label="Cantidad recibida"
                    type="number"
                    min={0}
                    step={1}
                    value={linea.cantidad_recibida}
                    onChange={(e) =>
                      setLineasRecepcion((actual) =>
                        actual.map((item, pos) =>
                          pos === index ? { ...item, cantidad_recibida: Number(e.target.value) } : item,
                        ),
                      )
                    }
                    required
                  />
                </div>
              )
            })}

            {recepcionError && <p className="field__error" role="alert">[!] {recepcionError}</p>}
          </form>
        )}
      </Modal>
    </div>
  )
}
