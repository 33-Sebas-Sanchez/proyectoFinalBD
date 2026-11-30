import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'

export type Column<T> = {
  key: string
  header: ReactNode
  render?: (row: T) => ReactNode
  align?: 'left' | 'right'
}

type DataTableProps<T> = {
  columns: Array<Column<T>>
  rows: T[]
  rowKey: (row: T, index: number) => string | number
  empty?: ReactNode
}

export function DataTable<T>({ columns, rows, rowKey, empty }: DataTableProps<T>) {
  if (rows.length === 0) {
    return <div className="table__empty">{empty ?? 'Sin registros para mostrar.'}</div>
  }

  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            {columns.map((column) => (
              <th
                key={column.key}
                className={cn(column.align === 'right' && 'is-right')}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={rowKey(row, index)}>
              {columns.map((column) => {
                const raw = (row as unknown as Record<string, unknown>)[column.key]
                return (
                  <td
                    key={column.key}
                    className={cn(column.align === 'right' && 'is-right')}
                  >
                    {column.render
                      ? column.render(row)
                      : raw === null || raw === undefined
                        ? '—'
                        : String(raw)}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
