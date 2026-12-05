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
import { formatDate, todayIso } from '../lib/format'

type Transferencia = {
  id_transferencia: number
  id_almacen_origen: number
  id_almacen_destino: number
  fecha_solicitud: string
  fecha_despacho: string | null
  fecha_recepcion: string | null
  estado: string
}

type TransferenciaDetalleRespuesta = {
  transferencia: Transferencia
  detalle: Array<{
    id_transferencia: number
    id_producto: number
    cantidad_enviada: number
    cantidad_recibida: number | null
  }>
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
  estado: string
}

type LineaTransferencia = {
  id_producto: number
  cantidad_enviada: number
  cantidad_recibida: string
}

const ESTADOS_TRANSFERENCIA = ['Solicitada', 'Despachada', 'Recibida', 'Cancelada'] as const

function badgeToneTransferencia(estado: string) {
  if (estado === 'Recibida') return 'ok' as const
  if (estado === 'Solicitada' || estado === 'Despachada') return 'warn' as const
  return 'neutral' as const
}

/**
 * Consulta y registro de transferencias entre almacenes contra `inventarios-service`.
 */
export function TransferenciasPage() {
  const { session } = useAuth()
  const [transferencias, setTransferencias] = useState<Transferencia[]>([])
  const [almacenes, setAlmacenes] = useState<Almacen[]>([])
  const [productos, setProductos] = useState<Producto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [refresh, setRefresh] = useState(0)

  const [openCreate, setOpenCreate] = useState(false)
  const [idOrigen, setIdOrigen] = useState('')
  const [idDestino, setIdDestino] = useState('')
  const [fechaSolicitud, setFechaSolicitud] = useState(todayIso)
  const [fechaDespacho, setFechaDespacho] = useState('')
  const [fechaRecepcion, setFechaRecepcion] = useState('')
  const [estado, setEstado] = useState<string>('Solicitada')
  const [lineas, setLineas] = useState<LineaTransferencia[]>([])
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const [detalle, setDetalle] = useState<TransferenciaDetalleRespuesta | null>(null)
  const [loadingDetalle, setLoadingDetalle] = useState(false)
  const [detalleError, setDetalleError] = useState<string | null>(null)

  const puedeCrear = ['Administrador', 'Inventario'].includes(session?.rol ?? '')

  const almacenesActivos = useMemo(
    () => almacenes.filter((item) => item.estado === 'Activo'),
    [almacenes],
  )
  const productosActivos = useMemo(
    () => productos.filter((item) => item.estado === 'Activo'),
    [productos],
  )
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
    Promise.all([
      apiFetch<Transferencia[]>('inventarios', '/api/transferencias?limite=200'),
      apiFetch<Almacen[]>('catalogo', '/api/almacenes'),
      apiFetch<Producto[]>('catalogo', '/api/productos?limite=200'),
    ])
      .then(([transfers, warehouses, products]) => {
        if (!active) return
        setTransferencias(transfers)
        setAlmacenes(warehouses)
        setProductos(products)
        const activos = warehouses.filter((w) => w.estado === 'Activo')
        if (activos.length >= 1) setIdOrigen(String(activos[0].id_almacen))
        if (activos.length >= 2) setIdDestino(String(activos[1].id_almacen))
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

  function abrirCrear() {
    setFormError(null)
    setSuccess(null)
    setFechaSolicitud(todayIso())
    setFechaDespacho('')
    setFechaRecepcion('')
    setEstado('Solicitada')
    setLineas(
      productosActivos.length
        ? [{ id_producto: productosActivos[0].id_producto, cantidad_enviada: 1, cantidad_recibida: '' }]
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
      { id_producto: disponible.id_producto, cantidad_enviada: 1, cantidad_recibida: '' },
    ])
  }

  function actualizarLinea(index: number, patch: Partial<LineaTransferencia>) {
    setLineas((actual) =>
      actual.map((linea, pos) => (pos === index ? { ...linea, ...patch } : linea)),
    )
  }

  async function guardarTransferencia(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)
    if (idOrigen === idDestino) {
      setFormError('El almacén origen y el almacén destino deben ser distintos.')
      return
    }
    if (fechaDespacho && fechaDespacho < fechaSolicitud) {
      setFormError('La fecha de despacho debe ser igual o posterior a la fecha de solicitud.')
      return
    }
    if (fechaRecepcion && !fechaDespacho) {
      setFormError('Si indicas fecha de recepción debes indicar primero fecha de despacho.')
      return
    }
    if (fechaRecepcion && fechaDespacho && fechaRecepcion < fechaDespacho) {
      setFormError('La fecha de recepción debe ser igual o posterior a la fecha de despacho.')
      return
    }
    if (!lineas.length || lineas.some((linea) => linea.cantidad_enviada < 1)) {
      setFormError('Cada línea debe tener una cantidad enviada mayor que cero.')
      return
    }

    setSaving(true)
    try {
      const resp = await postJson<TransferenciaDetalleRespuesta>('inventarios', '/api/transferencias', {
        idAlmacenOrigen: Number(idOrigen),
        idAlmacenDestino: Number(idDestino),
        fechaSolicitud,
        fechaDespacho: fechaDespacho || null,
        fechaRecepcion: fechaRecepcion || null,
        estado,
        detalles: lineas.map((linea) => ({
          idProducto: linea.id_producto,
          cantidadEnviada: linea.cantidad_enviada,
          cantidadRecibida: linea.cantidad_recibida === '' ? null : Number(linea.cantidad_recibida),
        })),
      })
      setOpenCreate(false)
      setSuccess(`Transferencia #${resp.transferencia.id_transferencia} registrada correctamente.`)
      reload()
    } catch (cause) {
      setFormError(mensajeDeError(cause))
    } finally {
      setSaving(false)
    }
  }

  async function verDetalle(idTransferencia: number) {
    setDetalleError(null)
    setLoadingDetalle(true)
    setDetalle(null)
    try {
      const data = await apiFetch<TransferenciaDetalleRespuesta>(
        'inventarios',
        `/api/transferencias/${idTransferencia}`,
      )
      setDetalle(data)
    } catch (cause) {
      setDetalleError(mensajeDeError(cause))
    } finally {
      setLoadingDetalle(false)
    }
  }

  const columnas: Array<Column<Transferencia>> = [
    { key: 'id_transferencia', header: 'ID', render: (row) => `#${row.id_transferencia}` },
    {
      key: 'id_almacen_origen',
      header: 'Origen',
      render: (row) => almacenPorId.get(row.id_almacen_origen) ?? `#${row.id_almacen_origen}`,
    },
    {
      key: 'id_almacen_destino',
      header: 'Destino',
      render: (row) => almacenPorId.get(row.id_almacen_destino) ?? `#${row.id_almacen_destino}`,
    },
    { key: 'fecha_solicitud', header: 'Solicitud', render: (row) => formatDate(row.fecha_solicitud) },
    { key: 'fecha_despacho', header: 'Despacho', render: (row) => formatDate(row.fecha_despacho) },
    { key: 'fecha_recepcion', header: 'Recepción', render: (row) => formatDate(row.fecha_recepcion) },
    {
      key: 'estado',
      header: 'Estado',
      render: (row) => <Badge tone={badgeToneTransferencia(row.estado)}>{row.estado}</Badge>,
    },
    {
      key: 'acciones',
      header: 'Acciones',
      render: (row) => (
        <Button variant="ghost" size="sm" onClick={() => verDetalle(row.id_transferencia)}>
          Detalle
        </Button>
      ),
    },
  ]

  return (
    <div className="page">
      <header className="page__header">
        <div>
          <span className="page__eyebrow">Inventarios · traslados internos</span>
          <h1 className="page__title">Transferencias entre bodegas</h1>
          <p className="page__subtitle">
            Traslados entre almacenes distintos, seguimiento de fechas y detalle de productos.
          </p>
        </div>
        <div className="page__actions">
          <Badge tone="info">[::] inventarios</Badge>
          {puedeCrear && (
            <Button
              variant="accent"
              onClick={abrirCrear}
              disabled={almacenesActivos.length < 2 || !productosActivos.length}
            >
              [+] Nueva transferencia
            </Button>
          )}
        </div>
      </header>

      <Notice message={success} onClose={() => setSuccess(null)} />

      <Card
        title="Transferencias registradas"
        meta="últimos 200 registros"
        footer={
          <div className="row row--between">
            <span className="muted">
              Almacén origen, destino y productos se validan contra catalogo-service.
            </span>
            <Button variant="ghost" size="sm" disabled={loading} onClick={reload}>
              [R] Actualizar
            </Button>
          </div>
        }
      >
        {loading ? (
          <Loading text="Consultando transferencias…" />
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
            label="transferencias"
            empty="No hay transferencias registradas."
            columns={columnas}
            rows={transferencias}
            rowKey={(row) => row.id_transferencia}
          />
        )}
      </Card>

      <Modal
        open={openCreate}
        title="Nueva transferencia entre almacenes"
        onClose={() => !saving && setOpenCreate(false)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpenCreate(false)} disabled={saving}>
              Cancelar
            </Button>
            <Button variant="accent" type="submit" form="transfer-form" disabled={saving || !lineas.length}>
              {saving ? '[..] Guardando…' : '[+] Crear transferencia'}
            </Button>
          </>
        }
      >
        <form id="transfer-form" className="stack" onSubmit={guardarTransferencia}>
          <div className="grid grid--2">
            <Select label="Almacén origen" value={idOrigen} onChange={(e) => setIdOrigen(e.target.value)} required>
              {almacenesActivos.map((alm) => (
                <option key={alm.id_almacen} value={alm.id_almacen}>
                  #{alm.id_almacen} · {alm.nombre_almacen} ({alm.nombre_sede})
                </option>
              ))}
            </Select>
            <Select label="Almacén destino" value={idDestino} onChange={(e) => setIdDestino(e.target.value)} required>
              {almacenesActivos.map((alm) => (
                <option key={alm.id_almacen} value={alm.id_almacen}>
                  #{alm.id_almacen} · {alm.nombre_almacen} ({alm.nombre_sede})
                </option>
              ))}
            </Select>
            <Input
              label="Fecha solicitud"
              type="date"
              value={fechaSolicitud}
              onChange={(e) => setFechaSolicitud(e.target.value)}
              required
            />
            <Select label="Estado" value={estado} onChange={(e) => setEstado(e.target.value)} required>
              {ESTADOS_TRANSFERENCIA.map((est) => (
                <option key={est} value={est}>
                  {est}
                </option>
              ))}
            </Select>
            <Input
              label="Fecha despacho (opcional)"
              type="date"
              min={fechaSolicitud}
              value={fechaDespacho}
              onChange={(e) => setFechaDespacho(e.target.value)}
            />
            <Input
              label="Fecha recepción (opcional)"
              type="date"
              min={fechaDespacho || fechaSolicitud}
              value={fechaRecepcion}
              onChange={(e) => setFechaRecepcion(e.target.value)}
            />
          </div>

          <div className="row row--between">
            <h3 className="form-section-title">Productos a trasladar</h3>
            <Button variant="ghost" size="sm" onClick={agregarLinea} disabled={lineas.length >= productosActivos.length}>
              [+] Agregar línea
            </Button>
          </div>

          {lineas.map((linea, index) => (
            <div className="order-line" key={`tr-linea-${index}`}>
              <Select
                label={`Producto ${index + 1}`}
                value={linea.id_producto}
                onChange={(e) => actualizarLinea(index, { id_producto: Number(e.target.value) })}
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
                label="Enviada"
                type="number"
                min={1}
                step={1}
                value={linea.cantidad_enviada}
                onChange={(e) => actualizarLinea(index, { cantidad_enviada: Number(e.target.value) })}
                required
              />
              <Input
                label="Recibida (opc.)"
                type="number"
                min={0}
                step={1}
                value={linea.cantidad_recibida}
                placeholder="—"
                onChange={(e) => actualizarLinea(index, { cantidad_recibida: e.target.value })}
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

          {formError && <p className="field__error" role="alert">[!] {formError}</p>}
        </form>
      </Modal>

      <Modal
        open={Boolean(loadingDetalle || detalle || detalleError)}
        title={detalle ? `Transferencia #${detalle.transferencia.id_transferencia}` : 'Detalle de transferencia'}
        onClose={() => {
          setDetalle(null)
          setDetalleError(null)
        }}
      >
        {loadingDetalle ? (
          <Loading text="Cargando detalle de transferencia…" />
        ) : detalleError ? (
          <p className="field__error">[!] {detalleError}</p>
        ) : detalle ? (
          <div className="stack">
            <div className="grid grid--2">
              <Input
                label="Origen"
                value={almacenPorId.get(detalle.transferencia.id_almacen_origen) ?? `#${detalle.transferencia.id_almacen_origen}`}
                readOnly
              />
              <Input
                label="Destino"
                value={almacenPorId.get(detalle.transferencia.id_almacen_destino) ?? `#${detalle.transferencia.id_almacen_destino}`}
                readOnly
              />
              <Input label="Estado" value={detalle.transferencia.estado} readOnly />
              <Input label="Solicitud" value={formatDate(detalle.transferencia.fecha_solicitud)} readOnly />
            </div>
            <h3 className="form-section-title">Productos trasladados</h3>
            <DataTable
              rows={detalle.detalle}
              rowKey={(item) => item.id_producto}
              columns={[
                {
                  key: 'id_producto',
                  header: 'Producto',
                  render: (item) => productoPorId.get(item.id_producto) ?? `#${item.id_producto}`,
                },
                { key: 'cantidad_enviada', header: 'Enviada', align: 'right' },
                {
                  key: 'cantidad_recibida',
                  header: 'Recibida',
                  align: 'right',
                  render: (item) => (item.cantidad_recibida === null ? '—' : item.cantidad_recibida),
                },
              ]}
            />
          </div>
        ) : null}
      </Modal>
    </div>
  )
}
