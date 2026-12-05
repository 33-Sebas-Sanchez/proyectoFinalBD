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

type Pedido = {
  id_pedido: number
  id_sede: number
  id_almacen: number
  id_cliente: number
  id_empleado: number
  fecha_pedido: string
  estado: string
  total_registrado: number
  total_pagado_confirmado: number
  saldo_pendiente: number
}

type Producto = {
  id_producto: number
  sku: string
  nombre: string
  precio_lista: number
  estado: string
}

type Cliente = {
  id_cliente: number
  nombre_completo_cliente: string
  estado: string
}

type Almacen = {
  id_almacen: number
  id_sede: number
  nombre_almacen: string
  estado: string
}

type Linea = {
  id_producto: number
  cantidad: number
  precio_unitario: number
}

type PedidoDetalleRespuesta = {
  pedido: Omit<Pedido, 'total_pagado_confirmado' | 'saldo_pendiente'>
  detalle: Array<{
    id_pedido: number
    id_producto: number
    cantidad: number
    precio_unitario: number
  }>
  pagos: Array<{
    id_pago: number
    id_pedido: number
    fecha_pago: string
    valor: number
    medio_pago: string
    estado: string
  }>
  devoluciones: Array<{
    id_devolucion: number
    id_pedido: number
    fecha_solicitud: string
    motivo: string
    estado: string
  }>
}

const MEDIOS_PAGO = ['Efectivo', 'Tarjeta Debito', 'Tarjeta Credito', 'Transferencia'] as const
const ESTADOS_PAGO = ['Confirmado', 'Pendiente', 'Rechazado'] as const

export function PedidosPage() {
  const { session } = useAuth()
  const [pedidos, setPedidos] = useState<Pedido[]>([])
  const [productos, setProductos] = useState<Producto[]>([])
  const [clientes, setClientes] = useState<Cliente[]>([])
  const [almacenes, setAlmacenes] = useState<Almacen[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const [refresh, setRefresh] = useState(0)
  const [idCliente, setIdCliente] = useState('')
  const [idAlmacen, setIdAlmacen] = useState('')
  const [lineas, setLineas] = useState<Linea[]>([])
  const [saving, setSaving] = useState(false)

  const [detallePedido, setDetallePedido] = useState<PedidoDetalleRespuesta | null>(null)
  const [loadingDetalle, setLoadingDetalle] = useState(false)
  const [detalleError, setDetalleError] = useState<string | null>(null)

  const [pagoPedido, setPagoPedido] = useState<Pedido | null>(null)
  const [fechaPago, setFechaPago] = useState(todayIso)
  const [valorPago, setValorPago] = useState('')
  const [medioPago, setMedioPago] = useState<string>('Efectivo')
  const [estadoPago, setEstadoPago] = useState<string>('Confirmado')
  const [savingPago, setSavingPago] = useState(false)
  const [pagoError, setPagoError] = useState<string | null>(null)

  const almacenesSede = useMemo(
    () => almacenes.filter((almacen) => almacen.id_sede === session?.idSede && almacen.estado === 'Activo'),
    [almacenes, session?.idSede],
  )
  const clientesActivos = useMemo(
    () => clientes.filter((cliente) => cliente.estado === 'Activo'),
    [clientes],
  )
  const productosActivos = useMemo(
    () => productos.filter((producto) => producto.estado === 'Activo'),
    [productos],
  )
  const total = lineas.reduce(
    (sum, linea) => sum + linea.cantidad * linea.precio_unitario,
    0,
  )
  const puedeCrear = ['Administrador', 'Vendedor'].includes(session?.rol ?? '')

  const productoPorId = useMemo(
    () => new Map(productos.map((p) => [p.id_producto, `${p.sku} · ${p.nombre}`])),
    [productos],
  )

  useEffect(() => {
    let active = true
    Promise.all([
      apiFetch<Pedido[]>('ventas', '/api/pedidos?limite=200'),
      apiFetch<Producto[]>('catalogo', '/api/productos?limite=100'),
      apiFetch<Cliente[]>('catalogo', '/api/clientes?limite=200'),
      apiFetch<Almacen[]>('catalogo', '/api/almacenes'),
    ])
      .then(([orders, products, customers, warehouses]) => {
        if (!active) return
        setPedidos(orders)
        setProductos(products)
        setClientes(customers)
        setAlmacenes(warehouses)
        const firstCustomer = customers.find((customer) => customer.estado === 'Activo')
        const firstWarehouse = warehouses.find(
          (warehouse) => warehouse.id_sede === session?.idSede && warehouse.estado === 'Activo',
        )
        const firstProduct = products.find((product) => product.estado === 'Activo')
        if (firstCustomer) setIdCliente(String(firstCustomer.id_cliente))
        if (firstWarehouse) setIdAlmacen(String(firstWarehouse.id_almacen))
        if (firstProduct) {
          setLineas([
            {
              id_producto: firstProduct.id_producto,
              cantidad: 1,
              precio_unitario: Number(firstProduct.precio_lista),
            },
          ])
        }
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
  }, [refresh, session?.idSede])

  function agregarLinea() {
    const producto = productosActivos.find(
      (item) => !lineas.some((linea) => linea.id_producto === item.id_producto),
    )
    if (!producto) return
    setLineas((actual) => [
      ...actual,
      {
        id_producto: producto.id_producto,
        cantidad: 1,
        precio_unitario: Number(producto.precio_lista),
      },
    ])
  }

  function actualizarLinea(index: number, patch: Partial<Linea>) {
    setLineas((actual) =>
      actual.map((linea, posicion) =>
        posicion === index ? { ...linea, ...patch } : linea,
      ),
    )
  }

  function seleccionarProducto(index: number, id: number) {
    const producto = productosActivos.find((item) => item.id_producto === id)
    actualizarLinea(index, {
      id_producto: id,
      precio_unitario: Number(producto?.precio_lista ?? 0),
    })
  }

  function abrirFormulario() {
    setFormError(null)
    setSuccess(null)
    setLineas(
      productosActivos.length
        ? [
            {
              id_producto: productosActivos[0].id_producto,
              cantidad: 1,
              precio_unitario: Number(productosActivos[0].precio_lista),
            },
          ]
        : [],
    )
    setOpen(true)
  }

  async function crearPedido(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)
    if (!session) return
    if (!almacenesSede.some((almacen) => almacen.id_almacen === Number(idAlmacen))) {
      setFormError('Selecciona un almacén activo de tu sede.')
      return
    }
    if (!lineas.length || lineas.some((linea) => linea.cantidad < 1 || linea.precio_unitario < 0)) {
      setFormError('Agrega productos con cantidades mayores que cero y precios válidos.')
      return
    }

    setSaving(true)
    try {
      const created = await apiFetch<{ pedido?: { id_pedido: number } } | { id_pedido: number }>(
        'ventas',
        '/api/pedidos',
        {
          method: 'POST',
          body: JSON.stringify({
            idSede: session.idSede,
            idAlmacen: Number(idAlmacen),
            idCliente: Number(idCliente),
            idEmpleado: session.idEmpleado,
            fechaPedido: todayIso(),
            estado: 'Pendiente',
            detalles: lineas.map((linea) => ({
              idProducto: linea.id_producto,
              cantidad: linea.cantidad,
              precioUnitario: linea.precio_unitario,
            })),
          }),
        },
      )
      const id = 'id_pedido' in created ? created.id_pedido : created.pedido?.id_pedido
      setOpen(false)
      setSuccess(`Pedido #${id ?? ''} creado correctamente.`)
      setLoading(true)
      setRefresh((current) => current + 1)
    } catch (cause) {
      setFormError(mensajeDeError(cause))
    } finally {
      setSaving(false)
    }
  }

  async function verDetalle(idPedido: number) {
    setDetalleError(null)
    setLoadingDetalle(true)
    setDetallePedido(null)
    try {
      const data = await apiFetch<PedidoDetalleRespuesta>('ventas', `/api/pedidos/${idPedido}`)
      setDetallePedido(data)
    } catch (cause) {
      setDetalleError(mensajeDeError(cause))
    } finally {
      setLoadingDetalle(false)
    }
  }

  function abrirPago(pedido: Pedido) {
    setPagoPedido(pedido)
    setFechaPago(todayIso())
    setValorPago(String(Number(pedido.saldo_pendiente) > 0 ? Number(pedido.saldo_pendiente) : Number(pedido.total_registrado)))
    setMedioPago('Efectivo')
    setEstadoPago('Confirmado')
    setPagoError(null)
    setSuccess(null)
  }

  async function registrarPago(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!pagoPedido) return
    setPagoError(null)
    const valor = Number(valorPago)
    if (Number.isNaN(valor) || valor <= 0) {
      setPagoError('El valor del pago debe ser mayor que cero.')
      return
    }

    setSavingPago(true)
    try {
      const creado = await postJson<{ id_pago: number }>('ventas', '/api/pagos', {
        idPedido: pagoPedido.id_pedido,
        fechaPago,
        valor,
        medioPago,
        estado: estadoPago,
      })
      const idPed = pagoPedido.id_pedido
      setPagoPedido(null)
      setSuccess(`Pago #${creado.id_pago} registrado para el pedido #${idPed}.`)
      setLoading(true)
      setRefresh((current) => current + 1)
    } catch (cause) {
      setPagoError(mensajeDeError(cause))
    } finally {
      setSavingPago(false)
    }
  }

  const columnas: Array<Column<Pedido>> = [
    { key: 'id_pedido', header: 'Pedido', render: (row) => `#${row.id_pedido}` },
    { key: 'id_sede', header: 'Sede', align: 'right' },
    { key: 'id_almacen', header: 'Almacén', align: 'right' },
    { key: 'id_cliente', header: 'Cliente', align: 'right' },
    {
      key: 'fecha_pedido',
      header: 'Fecha',
      render: (row) => formatDate(row.fecha_pedido),
    },
    { key: 'estado', header: 'Estado' },
    {
      key: 'total_registrado',
      header: 'Total',
      align: 'right',
      render: (row) => formatCurrency(Number(row.total_registrado)),
    },
    {
      key: 'total_pagado_confirmado',
      header: 'Pagado',
      align: 'right',
      render: (row) => formatCurrency(Number(row.total_pagado_confirmado)),
    },
    {
      key: 'saldo_pendiente',
      header: 'Saldo',
      align: 'right',
      render: (row) => formatCurrency(Number(row.saldo_pendiente)),
    },
    {
      key: 'acciones',
      header: 'Acciones',
      render: (row) => (
        <div className="row">
          <Button variant="ghost" size="sm" onClick={() => verDetalle(row.id_pedido)}>
            Detalle
          </Button>
          {puedeCrear && row.estado !== 'Cancelado' && (
            <Button variant="accent" size="sm" onClick={() => abrirPago(row)}>
              Pagar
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
          <span className="page__eyebrow">Ventas · sede #{session?.idSede}</span>
          <h1 className="page__title">Pedidos de venta</h1>
          <p className="page__subtitle">
            Consulta y crea pedidos con productos, clientes y almacenes existentes.
          </p>
        </div>
        <div className="page__actions">
          <Badge tone="info">[::] {session?.rol}</Badge>
          {puedeCrear && (
            <Button
              variant="accent"
              onClick={abrirFormulario}
              disabled={!productosActivos.length || !clientesActivos.length || !almacenesSede.length}
            >
              [+] Nuevo pedido
            </Button>
          )}
        </div>
      </header>

      <Notice message={success} onClose={() => setSuccess(null)} />

      <Card
        title="Pedidos recientes"
        meta="últimos 200 registros"
        footer={
          <div className="row row--between">
            <span className="muted">Las operaciones se registran en la sede de tu sesión.</span>
            <Button
              variant="ghost"
              size="sm"
              disabled={loading}
              onClick={() => {
                setLoading(true)
                setRefresh((current) => current + 1)
              }}
            >
              [R] Actualizar
            </Button>
          </div>
        }
      >
        {loading ? (
          <Loading text="Consultando pedidos…" />
        ) : error ? (
          <div className="stack">
            <p className="field__error">[!] {error}</p>
            <Button
              variant="accent"
              size="sm"
              onClick={() => {
                setLoading(true)
                setError(null)
                setRefresh((n) => n + 1)
              }}
            >
              [R] Reintentar
            </Button>
          </div>
        ) : (
          <FilterableDataTable
            label="pedidos"
            empty="No se encontraron pedidos para mostrar."
            columns={columnas}
            rows={pedidos}
            rowKey={(pedido) => pedido.id_pedido}
          />
        )}
      </Card>

      <Modal
        open={open}
        title="Crear pedido de venta"
        onClose={() => !saving && setOpen(false)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)} disabled={saving}>
              Cancelar
            </Button>
            <Button variant="accent" type="submit" form="pedido-form" disabled={saving || !lineas.length}>
              {saving ? '[..] Guardando…' : '[+] Crear pedido'}
            </Button>
          </>
        }
      >
        <form id="pedido-form" className="stack" onSubmit={crearPedido}>
          <div className="grid grid--2">
            <Input label="Sede de sesión" value={`#${session?.idSede ?? '—'}`} readOnly />
            <Input label="Empleado" value={session?.nombreCompleto ?? ''} readOnly />
            <Select label="Almacén" value={idAlmacen} onChange={(event) => setIdAlmacen(event.target.value)} required>
              {almacenesSede.map((almacen) => (
                <option key={almacen.id_almacen} value={almacen.id_almacen}>
                  #{almacen.id_almacen} · {almacen.nombre_almacen}
                </option>
              ))}
            </Select>
            <Select label="Cliente" value={idCliente} onChange={(event) => setIdCliente(event.target.value)} required>
              {clientesActivos.map((cliente) => (
                <option key={cliente.id_cliente} value={cliente.id_cliente}>
                  #{cliente.id_cliente} · {cliente.nombre_completo_cliente}
                </option>
              ))}
            </Select>
          </div>

          <div className="row row--between">
            <h3 className="form-section-title">Detalle del pedido</h3>
            <Button variant="ghost" size="sm" onClick={agregarLinea} disabled={lineas.length >= productosActivos.length}>
              [+] Agregar línea
            </Button>
          </div>

          {lineas.map((linea, index) => (
            <div className="order-line" key={`linea-${index}`}>
              <Select
                label={`Producto ${index + 1}`}
                value={linea.id_producto}
                onChange={(event) => seleccionarProducto(index, Number(event.target.value))}
                required
              >
                {productosActivos.map((producto) => (
                  <option
                    key={producto.id_producto}
                    value={producto.id_producto}
                    disabled={lineas.some((item, pos) => pos !== index && item.id_producto === producto.id_producto)}
                  >
                    {producto.sku} · {producto.nombre}
                  </option>
                ))}
              </Select>
              <Input
                label="Cantidad"
                type="number"
                min={1}
                step={1}
                value={linea.cantidad}
                onChange={(event) => actualizarLinea(index, { cantidad: Number(event.target.value) })}
                required
              />
              <Input
                label="Precio unitario"
                type="number"
                min={0}
                step="0.01"
                value={linea.precio_unitario}
                onChange={(event) => actualizarLinea(index, { precio_unitario: Number(event.target.value) })}
                required
              />
              <Button
                variant="danger"
                size="sm"
                aria-label={`Quitar producto ${index + 1}`}
                disabled={lineas.length === 1}
                onClick={() => setLineas((actual) => actual.filter((_, pos) => pos !== index))}
              >
                [X]
              </Button>
            </div>
          ))}

          <div className="order-total">
            <span>Total calculado</span>
            <strong>{formatCurrency(total)}</strong>
          </div>

          {formError && <p className="field__error" role="alert">[!] {formError}</p>}
          <p className="field__hint">
            El backend vuelve a validar sede, almacén, cliente, empleado y productos antes de guardar.
          </p>
        </form>
      </Modal>

      <Modal
        open={Boolean(loadingDetalle || detallePedido || detalleError)}
        title={detallePedido ? `Pedido #${detallePedido.pedido.id_pedido}` : 'Detalle del pedido'}
        onClose={() => {
          setDetallePedido(null)
          setDetalleError(null)
        }}
      >
        {loadingDetalle ? (
          <Loading text="Cargando detalle del pedido…" />
        ) : detalleError ? (
          <p className="field__error">[!] {detalleError}</p>
        ) : detallePedido ? (
          <div className="stack">
            <div className="grid grid--2">
              <Input label="Sede" value={`#${detallePedido.pedido.id_sede}`} readOnly />
              <Input label="Estado" value={detallePedido.pedido.estado} readOnly />
              <Input label="Fecha" value={formatDate(detallePedido.pedido.fecha_pedido)} readOnly />
              <Input
                label="Total registrado"
                value={formatCurrency(Number(detallePedido.pedido.total_registrado))}
                readOnly
              />
            </div>

            <h3 className="form-section-title">Productos del pedido</h3>
            <DataTable
              rows={detallePedido.detalle}
              rowKey={(item) => item.id_producto}
              columns={[
                {
                  key: 'id_producto',
                  header: 'Producto',
                  render: (item) => productoPorId.get(item.id_producto) ?? `#${item.id_producto}`,
                },
                { key: 'cantidad', header: 'Cantidad', align: 'right' },
                {
                  key: 'precio_unitario',
                  header: 'Precio unitario',
                  align: 'right',
                  render: (item) => formatCurrency(Number(item.precio_unitario)),
                },
              ]}
            />

            <h3 className="form-section-title">Pagos registrados</h3>
            <DataTable
              rows={detallePedido.pagos}
              rowKey={(item) => item.id_pago}
              empty="Sin pagos registrados para este pedido."
              columns={[
                { key: 'id_pago', header: 'Pago', render: (p) => `#${p.id_pago}` },
                { key: 'fecha_pago', header: 'Fecha', render: (p) => formatDate(p.fecha_pago) },
                { key: 'medio_pago', header: 'Medio' },
                {
                  key: 'valor',
                  header: 'Valor',
                  align: 'right',
                  render: (p) => formatCurrency(Number(p.valor)),
                },
                { key: 'estado', header: 'Estado' },
              ]}
            />

            <h3 className="form-section-title">Devoluciones</h3>
            <DataTable
              rows={detallePedido.devoluciones}
              rowKey={(item) => item.id_devolucion}
              empty="Sin devoluciones asociadas."
              columns={[
                { key: 'id_devolucion', header: 'Dev.', render: (d) => `#${d.id_devolucion}` },
                { key: 'fecha_solicitud', header: 'Fecha', render: (d) => formatDate(d.fecha_solicitud) },
                { key: 'motivo', header: 'Motivo' },
                { key: 'estado', header: 'Estado' },
              ]}
            />
          </div>
        ) : null}
      </Modal>

      <Modal
        open={Boolean(pagoPedido)}
        title={`Registrar pago · Pedido #${pagoPedido?.id_pedido ?? ''}`}
        onClose={() => !savingPago && setPagoPedido(null)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setPagoPedido(null)} disabled={savingPago}>
              Cancelar
            </Button>
            <Button variant="accent" type="submit" form="pago-form" disabled={savingPago}>
              {savingPago ? '[..] Guardando…' : '[+] Registrar pago'}
            </Button>
          </>
        }
      >
        {pagoPedido && (
          <form id="pago-form" className="stack" onSubmit={registrarPago}>
            <div className="grid grid--2">
              <Input
                label="Total pedido"
                value={formatCurrency(Number(pagoPedido.total_registrado))}
                readOnly
              />
              <Input
                label="Saldo pendiente"
                value={formatCurrency(Number(pagoPedido.saldo_pendiente))}
                readOnly
              />
              <Input
                label="Fecha de pago"
                type="date"
                value={fechaPago}
                onChange={(e) => setFechaPago(e.target.value)}
                required
              />
              <Input
                label="Valor a pagar"
                type="number"
                min={0.01}
                step="0.01"
                value={valorPago}
                onChange={(e) => setValorPago(e.target.value)}
                required
              />
              <Select label="Medio de pago" value={medioPago} onChange={(e) => setMedioPago(e.target.value)} required>
                {MEDIOS_PAGO.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </Select>
              <Select label="Estado del pago" value={estadoPago} onChange={(e) => setEstadoPago(e.target.value)} required>
                {ESTADOS_PAGO.map((e) => (
                  <option key={e} value={e}>
                    {e}
                  </option>
                ))}
              </Select>
            </div>
            {pagoError && <p className="field__error" role="alert">[!] {pagoError}</p>}
          </form>
        )}
      </Modal>
    </div>
  )
}
