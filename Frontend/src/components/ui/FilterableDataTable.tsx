import { useMemo, useState } from 'react'
import type { Column } from './DataTable'
import { DataTable } from './DataTable'
import { EmptyState } from './EmptyState'
import { Input, Select } from './Field'
import { Button } from './Button'

type FilterableDataTableProps<T> = {
  rows: T[]
  columns: Array<Column<T>>
  rowKey: (row: T, index: number) => string | number
  label?: string
  empty?: string
}

function clean(value: unknown): string {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('es')
}

function fieldValue<T>(row: T, key: string): unknown {
  return (row as Record<string, unknown>)[key]
}

function uniqueValues<T>(rows: T[], field?: string): string[] {
  if (!field) return []
  return [...new Set(rows.map((row) => String(fieldValue(row, field) ?? '')).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, 'es', { numeric: true }))
}

export function FilterableDataTable<T>({
  rows,
  columns,
  rowKey,
  label = 'registros',
  empty = 'La consulta no devolvió registros.',
}: FilterableDataTableProps<T>) {
  const [query, setQuery] = useState('')
  const [estado, setEstado] = useState('')
  const [sede, setSede] = useState('')

  const keys = rows.length ? Object.keys(rows[0] as Record<string, unknown>) : []
  const estadoField = keys.find((key) => key.toLowerCase() === 'estado')
    ?? keys.find((key) => key.toLowerCase().startsWith('estado_'))
  const sedeField = keys.find((key) => key.toLowerCase() === 'id_sede')
  const estados = useMemo(() => uniqueValues(rows, estadoField), [rows, estadoField])
  const sedes = useMemo(() => uniqueValues(rows, sedeField), [rows, sedeField])
  const needle = clean(query.trim())

  const filtered = useMemo(
    () => rows.filter((row) => {
      const matchesQuery = !needle || Object.values(row as Record<string, unknown>)
        .some((value) => clean(value).includes(needle))
      const matchesEstado = !estado || String(fieldValue(row, estadoField ?? '')) === estado
      const matchesSede = !sede || String(fieldValue(row, sedeField ?? '')) === sede
      return matchesQuery && matchesEstado && matchesSede
    }),
    [rows, needle, estado, estadoField, sede, sedeField],
  )

  function clearFilters() {
    setQuery('')
    setEstado('')
    setSede('')
  }

  const hasFilters = Boolean(query || estado || sede)

  return (
    <div className="filterable-table">
      <div className="filter-bar" aria-label={`Filtros de ${label}`}>
        <Input
          label={`Buscar ${label}`}
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Nombre, código, ID…"
        />
        {estados.length > 1 && estadoField && (
          <Select label="Estado" value={estado} onChange={(event) => setEstado(event.target.value)}>
            <option value="">Todos</option>
            {estados.map((value) => <option value={value} key={value}>{value}</option>)}
          </Select>
        )}
        {sedes.length > 1 && sedeField && (
          <Select label="Sede" value={sede} onChange={(event) => setSede(event.target.value)}>
            <option value="">Todas</option>
            {sedes.map((value) => <option value={value} key={value}>Sede {value}</option>)}
          </Select>
        )}
        {hasFilters && (
          <Button variant="ghost" size="sm" onClick={clearFilters}>
            Limpiar filtros
          </Button>
        )}
      </div>
      <div className="filter-summary" aria-live="polite">
        Mostrando <strong>{filtered.length}</strong> de <strong>{rows.length}</strong> {label}
      </div>
      {filtered.length ? (
        <DataTable columns={columns} rows={filtered} rowKey={rowKey} />
      ) : (
        <EmptyState
          title="No hay coincidencias"
          message={rows.length ? 'Prueba con otro texto o limpia los filtros.' : empty}
          action={hasFilters ? <Button variant="ghost" size="sm" onClick={clearFilters}>Limpiar filtros</Button> : undefined}
        />
      )}
    </div>
  )
}
