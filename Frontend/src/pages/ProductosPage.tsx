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
import { apiFetch, mensajeDeError, postJson, putJson } from '../lib/api'
import { formatCurrency } from '../lib/format'

type Producto = {
  id_producto: number
  sku: string
  nombre: string
  id_categoria: number
  nombre_categoria: string
  unidad_medida: string
  precio_lista: number
  estado: string
}

type Categoria = {
  id_categoria: number
  nombre_categoria: string
  estado: string
}

type ProductoProveedor = {
  id_producto: number
  id_proveedor: number
  razon_social: string
  ciudad_proveedor: string
  costo_referencia: number
  plazo_entrega: number
}

const UNIDADES_SUGERIDAS = ['Unidad', 'Caja', 'Paquete', 'Kilogramo', 'Gramo', 'Litro'] as const
const ESTADOS = ['Activo', 'Inactivo'] as const

/**
 * Catálogo maestro de productos con creación, edición y consulta de proveedores.
 */
export function ProductosPage() {
  const { session } = useAuth()
  const [productos, setProductos] = useState<Producto[]>([])
  const [categorias, setCategorias] = useState<Categoria[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [refresh, setRefresh] = useState(0)

  const [openForm, setOpenForm] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [sku, setSku] = useState('')
  const [nombre, setNombre] = useState('')
  const [idCategoria, setIdCategoria] = useState('')
  const [unidadMedida, setUnidadMedida] = useState('Unidad')
  const [precioLista, setPrecioLista] = useState('0')
  const [estado, setEstado] = useState('Activo')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const [provProducto, setProvProducto] = useState<Producto | null>(null)
  const [proveedoresProd, setProveedoresProd] = useState<ProductoProveedor[]>([])
  const [loadingProv, setLoadingProv] = useState(false)
  const [provError, setProvError] = useState<string | null>(null)

  const puedeEditar = ['Administrador', 'Compras'].includes(session?.rol ?? '')

  const categoriasActivas = useMemo(
    () => categorias.filter((c) => c.estado === 'Activo'),
    [categorias],
  )

  useEffect(() => {
    let active = true
    Promise.all([
      apiFetch<Producto[]>('catalogo', '/api/productos?limite=200'),
      apiFetch<Categoria[]>('catalogo', '/api/categorias'),
    ])
      .then(([products, categories]) => {
        if (!active) return
        setProductos(products)
        setCategorias(categories)
        const firstCat = categories.find((c) => c.estado === 'Activo') ?? categories[0]
        if (firstCat) setIdCategoria(String(firstCat.id_categoria))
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
    setEditingId(null)
    setSku('')
    setNombre('')
    setIdCategoria(String(categoriasActivas[0]?.id_categoria ?? categorias[0]?.id_categoria ?? ''))
    setUnidadMedida('Unidad')
    setPrecioLista('0')
    setEstado('Activo')
    setFormError(null)
    setSuccess(null)
    setOpenForm(true)
  }

  function abrirEditar(producto: Producto) {
    setEditingId(producto.id_producto)
    setSku(producto.sku)
    setNombre(producto.nombre)
    setIdCategoria(String(producto.id_categoria))
    setUnidadMedida(producto.unidad_medida)
    setPrecioLista(String(producto.precio_lista))
    setEstado(producto.estado)
    setFormError(null)
    setSuccess(null)
    setOpenForm(true)
  }

  async function guardarProducto(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)
    const precio = Number(precioLista)
    if (!sku.trim() || !nombre.trim() || !unidadMedida.trim()) {
      setFormError('SKU, nombre y unidad de medida son obligatorios.')
      return
    }
    if (Number.isNaN(precio) || precio < 0) {
      setFormError('El precio de lista debe ser mayor o igual a cero.')
      return
    }

    setSaving(true)
    const payload = {
      sku: sku.trim(),
      nombre: nombre.trim(),
      idCategoria: Number(idCategoria),
      unidadMedida: unidadMedida.trim(),
      precioLista: precio,
      estado,
    }
    try {
      if (editingId === null) {
        const creado = await postJson<Producto>('catalogo', '/api/productos', payload)
        setSuccess(`Producto #${creado.id_producto} (${creado.sku}) creado correctamente.`)
      } else {
        const actualizado = await putJson<Producto>('catalogo', `/api/productos/${editingId}`, payload)
        setSuccess(`Producto #${actualizado.id_producto} (${actualizado.sku}) actualizado.`)
      }
      setOpenForm(false)
      reload()
    } catch (cause) {
      setFormError(mensajeDeError(cause))
    } finally {
      setSaving(false)
    }
  }

  async function verProveedores(producto: Producto) {
    setProvProducto(producto)
    setProveedoresProd([])
    setProvError(null)
    setLoadingProv(true)
    try {
      const lista = await apiFetch<ProductoProveedor[]>(
        'catalogo',
        `/api/productos/${producto.id_producto}/proveedores`,
      )
      setProveedoresProd(lista)
    } catch (cause) {
      setProvError(mensajeDeError(cause))
    } finally {
      setLoadingProv(false)
    }
  }

  const columnas: Array<Column<Producto>> = [
    { key: 'id_producto', header: 'ID', render: (row) => `#${row.id_producto}` },
    { key: 'sku', header: 'SKU' },
    { key: 'nombre', header: 'Nombre' },
    { key: 'nombre_categoria', header: 'Categoría' },
    { key: 'unidad_medida', header: 'Unidad' },
    {
      key: 'precio_lista',
      header: 'Precio lista',
      align: 'right',
      render: (row) => formatCurrency(Number(row.precio_lista)),
    },
    {
      key: 'estado',
      header: 'Estado',
      render: (row) => <Badge tone={row.estado === 'Activo' ? 'ok' : 'neutral'}>{row.estado}</Badge>,
    },
    {
      key: 'acciones',
      header: 'Acciones',
      render: (row) => (
        <div className="row">
          <Button variant="ghost" size="sm" onClick={() => verProveedores(row)}>
            Proveedores
          </Button>
          {puedeEditar && (
            <Button variant="accent" size="sm" onClick={() => abrirEditar(row)}>
              Editar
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
          <span className="page__eyebrow">Catálogo · maestro de productos</span>
          <h1 className="page__title">Productos</h1>
          <p className="page__subtitle">
            Catálogo maestro de productos, categorías, precios de lista y proveedores asociados.
          </p>
        </div>
        <div className="page__actions">
          <Badge tone="info">[::] catalogo</Badge>
          {puedeEditar && (
            <Button variant="accent" onClick={abrirCrear} disabled={!categorias.length}>
              [+] Nuevo producto
            </Button>
          )}
        </div>
      </header>

      <Notice message={success} onClose={() => setSuccess(null)} />

      <Card
        title="Productos registrados"
        meta="últimos 200 registros"
        footer={
          <div className="row row--between">
            <span className="muted">
              SKU único y precio de lista &gt;= 0 validados en PostgreSQL (`catalogo_terceros`).
            </span>
            <Button variant="ghost" size="sm" disabled={loading} onClick={reload}>
              [R] Actualizar
            </Button>
          </div>
        }
      >
        {loading ? (
          <Loading text="Consultando productos…" />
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
            label="productos"
            empty="No hay productos registrados."
            columns={columnas}
            rows={productos}
            rowKey={(row) => row.id_producto}
          />
        )}
      </Card>

      <Modal
        open={openForm}
        title={editingId === null ? 'Nuevo producto' : `Editar producto #${editingId}`}
        onClose={() => !saving && setOpenForm(false)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpenForm(false)} disabled={saving}>
              Cancelar
            </Button>
            <Button variant="accent" type="submit" form="producto-form" disabled={saving}>
              {saving ? '[..] Guardando…' : editingId === null ? '[+] Crear producto' : '[■] Guardar cambios'}
            </Button>
          </>
        }
      >
        <form id="producto-form" className="stack" onSubmit={guardarProducto}>
          <div className="grid grid--2">
            <Input
              label="SKU"
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              placeholder="SKU-00101"
              maxLength={50}
              required
            />
            <Select label="Categoría" value={idCategoria} onChange={(e) => setIdCategoria(e.target.value)} required>
              {categorias.map((cat) => (
                <option key={cat.id_categoria} value={cat.id_categoria}>
                  #{cat.id_categoria} · {cat.nombre_categoria}
                </option>
              ))}
            </Select>
          </div>

          <Input
            label="Nombre del producto"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            maxLength={60}
            required
          />

          <div className="grid grid--3">
            <Input
              label="Unidad de medida"
              list="unidades-medida"
              value={unidadMedida}
              onChange={(e) => setUnidadMedida(e.target.value)}
              maxLength={20}
              required
            />
            <Input
              label="Precio lista"
              type="number"
              min={0}
              step="0.01"
              value={precioLista}
              onChange={(e) => setPrecioLista(e.target.value)}
              required
            />
            <Select label="Estado" value={estado} onChange={(e) => setEstado(e.target.value)} required>
              {ESTADOS.map((est) => (
                <option key={est} value={est}>
                  {est}
                </option>
              ))}
            </Select>
          </div>
          <datalist id="unidades-medida">
            {UNIDADES_SUGERIDAS.map((u) => (
              <option key={u} value={u} />
            ))}
          </datalist>

          {formError && <p className="field__error" role="alert">[!] {formError}</p>}
        </form>
      </Modal>

      <Modal
        open={Boolean(provProducto)}
        title={provProducto ? `Proveedores · ${provProducto.sku} (${provProducto.nombre})` : 'Proveedores'}
        onClose={() => setProvProducto(null)}
      >
        {loadingProv ? (
          <Loading text="Consultando proveedores del producto…" />
        ) : provError ? (
          <p className="field__error">[!] {provError}</p>
        ) : (
          <DataTable
            rows={proveedoresProd}
            rowKey={(item) => item.id_proveedor}
            empty="Este producto no tiene proveedores asociados en producto_proveedor."
            columns={[
              { key: 'id_proveedor', header: 'ID', render: (r) => `#${r.id_proveedor}` },
              { key: 'razon_social', header: 'Razón social' },
              { key: 'ciudad_proveedor', header: 'Ciudad' },
              {
                key: 'costo_referencia',
                header: 'Costo ref.',
                align: 'right',
                render: (r) => formatCurrency(Number(r.costo_referencia)),
              },
              { key: 'plazo_entrega', header: 'Plazo (días)', align: 'right' },
            ]}
          />
        )}
      </Modal>
    </div>
  )
}
