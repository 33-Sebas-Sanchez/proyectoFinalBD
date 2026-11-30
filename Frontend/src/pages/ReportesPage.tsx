import { useEffect, useMemo, useState } from 'react'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import type { Column } from '../components/ui/DataTable'
import { FilterableDataTable } from '../components/ui/FilterableDataTable'
import { EmptyState } from '../components/ui/EmptyState'
import { Input, Select } from '../components/ui/Field'
import { Loading } from '../components/ui/Loading'
import { mensajeDeError } from '../lib/api'
import { formatCurrency, formatNumber } from '../lib/format'
import { consultarVista, listarVistas } from '../lib/reportes-api'
import type { FilaVista, VistaResumen } from '../lib/reportes-api'

const LIMITES = [25, 50, 100, 200]

const CAMPOS_MONEDA = [
  'monto',
  'valor_',
  'precio',
  'saldo',
  'costo',
  'total_ventas',
  'total_registrado',
  'total_pagado',
  'total_compra',
]
const CAMPOS_FECHA = ['fecha']

function etiqueta(campo: string): string {
  return campo.replaceAll('_', ' ')
}

function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es')
}

function esMoneda(campo: string): boolean {
  return CAMPOS_MONEDA.some((fragmento) => campo.includes(fragmento))
}

function esFecha(campo: string): boolean {
  return CAMPOS_FECHA.some((fragmento) => campo.includes(fragmento))
}

function formatearCelda(campo: string, valor: unknown): string {
  if (valor === null || valor === undefined) return '—'
  if (typeof valor === 'number') {
    return esMoneda(campo) ? formatCurrency(valor) : formatNumber(valor)
  }
  if (typeof valor === 'boolean') return valor ? 'SÍ' : 'NO'
  if (esFecha(campo) && typeof valor === 'string') {
    const fecha = new Date(valor)
    if (!Number.isNaN(fecha.getTime())) {
      return fecha.toLocaleDateString('es-CO')
    }
  }
  return String(valor)
}

function construirColumnas(filas: FilaVista[]): Array<Column<FilaVista>> {
  if (filas.length === 0) return []
  return Object.keys(filas[0]).map((campo) => ({
    key: campo,
    header: etiqueta(campo),
    align: typeof filas[0][campo] === 'number' ? 'right' : 'left',
    render: (fila) => formatearCelda(campo, fila[campo]),
  }))
}

export function ReportesPage() {
  const [vistas, setVistas] = useState<VistaResumen[]>([])
  const [seleccionada, setSeleccionada] = useState('vista_reporte_corporativo')
  const [limite, setLimite] = useState(50)
  const [filas, setFilas] = useState<FilaVista[]>([])
  const [cargandoVistas, setCargandoVistas] = useState(true)
  const [cargandoDatos, setCargandoDatos] = useState(false)
  const [recarga, setRecarga] = useState(0)
  const [busquedaVista, setBusquedaVista] = useState('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let activo = true
    listarVistas()
      .then((lista) => {
        if (!activo) return
        setVistas(lista)
        const existe = lista.some((v) => v.vista === seleccionada)
        if (!existe && lista.length > 0) setSeleccionada(lista[0].vista)
      })
      .catch((err) => {
        if (activo) setError(mensajeDeError(err))
      })
      .finally(() => {
        if (activo) setCargandoVistas(false)
      })
    return () => {
      activo = false
    }
    // Solo se listan las vistas una vez al entrar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!seleccionada) return
    let activo = true
    consultarVista(seleccionada, limite)
      .then((datos) => {
        if (activo) setFilas(datos)
      })
      .catch((err) => {
        if (activo) {
          setFilas([])
          setError(mensajeDeError(err))
        }
      })
      .finally(() => {
        if (activo) setCargandoDatos(false)
      })
    return () => {
      activo = false
    }
  }, [seleccionada, limite, recarga])

  const columnas = useMemo(() => construirColumnas(filas), [filas])
  const vistasFiltradas = useMemo(() => {
    const query = normalizar(busquedaVista.trim())
    if (!query) return vistas
    return vistas.filter((vista) =>
      normalizar(`${vista.esquema} ${vista.vista} ${etiqueta(vista.vista)}`).includes(query),
    )
  }, [busquedaVista, vistas])

  return (
    <div className="page">
      <header className="page__header">
        <div>
          <span className="page__eyebrow">Reportes · postgres_fdw</span>
          <h1 className="page__title">Vistas consolidadas</h1>
          <p className="page__subtitle">
            Doce vistas de solo lectura que unen los fragmentos de las seis bases.
          </p>
        </div>
        <div className="page__actions">
          <Badge tone="info">[::] {vistas.length} vistas</Badge>
          <Badge tone="ok">[■] solo lectura</Badge>
        </div>
      </header>

      {error && (
        <Card title="Error al consultar reportes" meta="servicio de reportes">
          <div className="stack">
            <p className="field__error">[!] {error}</p>
            <p className="muted">
              Revisa que reportes-service tenga acceso a la base con las vistas
              creadas y que el límite solicitado sea válido.
            </p>
            <div className="row">
              <Button
                variant="accent"
                size="sm"
                onClick={() => {
                  setCargandoDatos(true)
                  setError(null)
                  setRecarga((actual) => actual + 1)
                }}
              >
                [R] Reintentar
              </Button>
            </div>
          </div>
        </Card>
      )}

      <div className="reportes-layout">
        <Card title="Catálogo de vistas" meta={`${vistas.length} disponibles`}>
          {cargandoVistas ? (
            <Loading text="Leyendo information_schema…" />
          ) : (
            <div className="vista-catalog">
              <Input
                label="Buscar una vista"
                type="search"
                value={busquedaVista}
                onChange={(event) => setBusquedaVista(event.target.value)}
                placeholder="Ej.: alertas, ventas, pendientes"
              />
              <div className="vista-count" aria-live="polite">
                {vistasFiltradas.length} de {vistas.length} vistas
              </div>
              <nav className="vista-list" aria-label="Vistas de reportes">
                {vistasFiltradas.length ? vistasFiltradas.map((vista) => (
                  <button
                    key={`${vista.esquema}.${vista.vista}`}
                    type="button"
                    className={
                      vista.vista === seleccionada
                        ? 'vista-link vista-link--active'
                        : 'vista-link'
                    }
                    onClick={() => {
                      setCargandoDatos(true)
                      setError(null)
                      setSeleccionada(vista.vista)
                    }}
                  >
                    <span className="vista-link__schema">{vista.esquema}</span>
                    <span className="vista-link__name">{etiqueta(vista.vista)}</span>
                  </button>
                )) : (
                  <EmptyState
                    title="No hay vistas con ese nombre"
                    message="Prueba otra palabra o borra la búsqueda."
                  />
                )}
              </nav>
            </div>
          )}
        </Card>

        <div className="stack">
          <Card
            title={etiqueta(seleccionada)}
            meta={`reportes.${seleccionada}`}
            footer={
              <div className="row row--between">
                <span className="muted">
                  {filas.length} fila{filas.length === 1 ? '' : 's'} mostradas
                </span>
                <Select
                  label="Límite"
                  value={limite}
                  onChange={(event) => {
                    setCargandoDatos(true)
                    setError(null)
                    setLimite(Number(event.target.value))
                  }}
                >
                  {LIMITES.map((valor) => (
                    <option key={valor} value={valor}>
                      {valor} filas
                    </option>
                  ))}
                </Select>
              </div>
            }
          >
            {cargandoDatos ? (
              <Loading text="Consultando la vista…" />
            ) : columnas.length === 0 ? (
              <EmptyState
                title="Vista vacía"
                message="La consulta no devolvió filas para el límite seleccionado."
              />
            ) : columnas.length === 0 ? (
              <EmptyState
                title="Vista sin filas"
                message="La base respondió, pero esta vista no tiene datos para mostrar con el límite actual."
              />
            ) : (
              <FilterableDataTable
                label="filas"
                empty="La vista no devolvió filas."
                columns={columnas}
                rows={filas}
                rowKey={(_fila, indice) => String(indice)}
              />
            )}
          </Card>

          <Card title="Nota de arquitectura" meta="seis bases">
            <p className="muted">
              Las vistas viven en la base <code>reportes</code> y leen fragmentos
              remotos mediante <code>postgres_fdw</code>. El usuario de la
              aplicación solo tiene permisos de lectura; el frontend nunca
              escribe en estas vistas.
            </p>
          </Card>
        </div>
      </div>
    </div>
  )
}
