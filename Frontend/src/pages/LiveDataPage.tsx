import { useEffect, useMemo, useState } from 'react'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import type { Column } from '../components/ui/DataTable'
import { FilterableDataTable } from '../components/ui/FilterableDataTable'
import { Loading } from '../components/ui/Loading'
import { apiFetch, mensajeDeError } from '../lib/api'
import type { Servicio } from '../lib/endpoints'
import { formatCurrency, formatNumber } from '../lib/format'

type Row = Record<string, unknown>

type LiveDataPageProps = {
  title: string
  subtitle: string
  service: Servicio
  endpoint: string
  eyebrow?: string
}

const MONEY_FIELDS = [
  'precio',
  'costo',
  'monto',
  'valor_',
  'saldo',
  'total_orden',
  'total_registrado',
  'total_pagado',
]

function formatCell(field: string, value: unknown): string {
  if (value === null || value === undefined || value === '') return '—'
  if (typeof value === 'boolean') return value ? 'SÍ' : 'NO'
  if (typeof value === 'number') {
    const money = MONEY_FIELDS.some((part) => field.includes(part))
    return money ? formatCurrency(value) : formatNumber(value)
  }
  if (field.includes('fecha') && typeof value === 'string') {
    const date = new Date(value)
    if (!Number.isNaN(date.getTime())) return date.toLocaleDateString('es-CO')
  }
  return String(value)
}

function makeColumns(rows: Row[]): Array<Column<Row>> {
  if (!rows.length) return []
  return Object.keys(rows[0]).map((field) => ({
    key: field,
    header: field.replaceAll('_', ' '),
    align: typeof rows[0][field] === 'number' ? 'right' : 'left',
    render: (row) => formatCell(field, row[field]),
  }))
}

export function LiveDataPage({
  title,
  subtitle,
  service,
  endpoint,
  eyebrow = 'Operación · consulta en vivo',
}: LiveDataPageProps) {
  const [rows, setRows] = useState<Row[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    let active = true
    apiFetch<Row[]>(service, endpoint)
      .then((data) => {
        if (active) setRows(data)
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
  }, [endpoint, refresh, service])

  const columns = useMemo(() => makeColumns(rows), [rows])

  function reload() {
    setLoading(true)
    setError(null)
    setRefresh((current) => current + 1)
  }

  return (
    <div className="page">
      <header className="page__header">
        <div>
          <span className="page__eyebrow">{eyebrow}</span>
          <h1 className="page__title">{title}</h1>
          <p className="page__subtitle">{subtitle}</p>
        </div>
        <div className="page__actions">
          <Badge tone="info">[::] {service}</Badge>
          {!loading && !error && <Badge tone="ok">[■] {rows.length} filas</Badge>}
        </div>
      </header>

      <Card
        title={title}
        meta={`${service} · ${endpoint}`}
        footer={
          <div className="row row--between">
            <span className="muted">
              Consulta de solo lectura · se muestran hasta 200 registros.
            </span>
            <Button variant="ghost" size="sm" disabled={loading} onClick={reload}>
              [R] Actualizar
            </Button>
          </div>
        }
      >
        {loading ? (
          <Loading text={`Consultando ${title.toLowerCase()}…`} />
        ) : error ? (
          <div className="stack">
            <p className="field__error">[!] {error}</p>
            <div className="row">
              <Button variant="accent" size="sm" onClick={reload}>
                [R] Reintentar
              </Button>
            </div>
          </div>
        ) : (
          <FilterableDataTable
            label={title.toLocaleLowerCase('es')}
            empty="El servicio respondió correctamente, pero no hay filas para mostrar."
            columns={columns}
            rows={rows}
            rowKey={(row, index) =>
              String(
                row.id_pedido ??
                  row.id_orden_compra ??
                  row.id_producto ??
                  row.id_usuario ??
                  row.id_empleado ??
                  row.id_sede ??
                  row.id_auditoria ??
                  row.id_transferencia ??
                  index,
              )
            }
          />
        )}
      </Card>

      <Card title="Contrato consultado" meta="API local">
        <pre className="code-block">GET {endpoint}</pre>
      </Card>
    </div>
  )
}
