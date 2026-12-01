import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { useAuth } from '../context/useAuth'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import type { Column } from '../components/ui/DataTable'
import { FilterableDataTable } from '../components/ui/FilterableDataTable'
import { Input, Select } from '../components/ui/Field'
import { Loading } from '../components/ui/Loading'
import { Modal } from '../components/ui/Modal'
import { Notice } from '../components/ui/Notice'
import { apiFetch, mensajeDeError, postJson } from '../lib/api'

type Cliente = {
  id_cliente: number
  tipo_documento: string
  num_documento: number
  nombre_completo_cliente: string
  correo_cliente: string
  telefono_cliente: number
  estado: string
}

const TIPOS_DOCUMENTO = ['CC', 'NIT', 'CE', 'Pasaporte'] as const
const ESTADOS = ['Activo', 'Inactivo'] as const

/**
 * Consulta y registro de clientes contra `catalogo-service`.
 */
export function ClientesPage() {
  const { session } = useAuth()
  const [clientes, setClientes] = useState<Cliente[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [refresh, setRefresh] = useState(0)

  const [open, setOpen] = useState(false)
  const [tipoDocumento, setTipoDocumento] = useState<string>('CC')
  const [numDocumento, setNumDocumento] = useState('')
  const [nombreCompleto, setNombreCompleto] = useState('')
  const [correo, setCorreo] = useState('')
  const [telefono, setTelefono] = useState('')
  const [estado, setEstado] = useState<string>('Activo')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const puedeCrear = ['Administrador', 'Vendedor'].includes(session?.rol ?? '')

  useEffect(() => {
    let active = true
    apiFetch<Cliente[]>('catalogo', '/api/clientes?limite=200')
      .then((data) => {
        if (!active) return
        setClientes(data)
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
    setTipoDocumento('CC')
    setNumDocumento('')
    setNombreCompleto('')
    setCorreo('')
    setTelefono('')
    setEstado('Activo')
    setFormError(null)
    setSuccess(null)
    setOpen(true)
  }

  async function guardarCliente(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)
    const docNum = Number(numDocumento)
    const telNum = Number(telefono)
    if (!Number.isInteger(docNum) || docNum <= 0) {
      setFormError('El número de documento debe ser un entero positivo.')
      return
    }
    if (!Number.isInteger(telNum) || telNum <= 0) {
      setFormError('El teléfono debe ser numérico y positivo.')
      return
    }
    if (!nombreCompleto.trim() || !correo.trim()) {
      setFormError('Nombre completo y correo son obligatorios.')
      return
    }

    setSaving(true)
    try {
      const creado = await postJson<Cliente>('catalogo', '/api/clientes', {
        tipoDocumento,
        numDocumento: docNum,
        nombreCompleto: nombreCompleto.trim(),
        correo: correo.trim(),
        telefono: telNum,
        estado,
      })
      setOpen(false)
      setSuccess(`Cliente #${creado.id_cliente} (${creado.nombre_completo_cliente}) creado correctamente.`)
      reload()
    } catch (cause) {
      setFormError(mensajeDeError(cause))
    } finally {
      setSaving(false)
    }
  }

  const columnas: Array<Column<Cliente>> = [
    { key: 'id_cliente', header: 'ID', render: (row) => `#${row.id_cliente}` },
    { key: 'tipo_documento', header: 'Tipo' },
    { key: 'num_documento', header: 'Documento', align: 'right' },
    { key: 'nombre_completo_cliente', header: 'Nombre completo' },
    { key: 'correo_cliente', header: 'Correo' },
    { key: 'telefono_cliente', header: 'Teléfono', align: 'right' },
    {
      key: 'estado',
      header: 'Estado',
      render: (row) => <Badge tone={row.estado === 'Activo' ? 'ok' : 'neutral'}>{row.estado}</Badge>,
    },
  ]

  return (
    <div className="page">
      <header className="page__header">
        <div>
          <span className="page__eyebrow">Catálogo · terceros</span>
          <h1 className="page__title">Clientes</h1>
          <p className="page__subtitle">
            Clientes registrados, documento único y estado de sus cuentas.
          </p>
        </div>
        <div className="page__actions">
          <Badge tone="info">[::] catalogo</Badge>
          {puedeCrear && (
            <Button variant="accent" onClick={abrirCrear}>
              [+] Nuevo cliente
            </Button>
          )}
        </div>
      </header>

      <Notice message={success} onClose={() => setSuccess(null)} />

      <Card
        title="Clientes registrados"
        meta="últimos 200 registros"
        footer={
          <div className="row row--between">
            <span className="muted">
              Documento único y tipo permitido validados en PostgreSQL (`catalogo_terceros`).
            </span>
            <Button variant="ghost" size="sm" disabled={loading} onClick={reload}>
              [R] Actualizar
            </Button>
          </div>
        }
      >
        {loading ? (
          <Loading text="Consultando clientes…" />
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
            label="clientes"
            empty="No hay clientes registrados."
            columns={columnas}
            rows={clientes}
            rowKey={(row) => row.id_cliente}
          />
        )}
      </Card>

      <Modal
        open={open}
        title="Registrar nuevo cliente"
        onClose={() => !saving && setOpen(false)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)} disabled={saving}>
              Cancelar
            </Button>
            <Button variant="accent" type="submit" form="cliente-form" disabled={saving}>
              {saving ? '[..] Guardando…' : '[+] Crear cliente'}
            </Button>
          </>
        }
      >
        <form id="cliente-form" className="stack" onSubmit={guardarCliente}>
          <div className="grid grid--2">
            <Select label="Tipo de documento" value={tipoDocumento} onChange={(e) => setTipoDocumento(e.target.value)} required>
              {TIPOS_DOCUMENTO.map((tipo) => (
                <option key={tipo} value={tipo}>
                  {tipo}
                </option>
              ))}
            </Select>
            <Input
              label="Número de documento"
              type="number"
              min={1}
              step={1}
              value={numDocumento}
              onChange={(e) => setNumDocumento(e.target.value)}
              required
            />
          </div>

          <Input
            label="Nombre completo"
            value={nombreCompleto}
            onChange={(e) => setNombreCompleto(e.target.value)}
            maxLength={60}
            required
          />

          <div className="grid grid--3">
            <Input
              label="Correo electrónico"
              type="email"
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              maxLength={50}
              required
            />
            <Input
              label="Teléfono"
              type="number"
              min={1}
              step={1}
              value={telefono}
              onChange={(e) => setTelefono(e.target.value)}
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

          {formError && <p className="field__error" role="alert">[!] {formError}</p>}
        </form>
      </Modal>
    </div>
  )
}
