import { cn } from '../../lib/cn'

export type ChartPoint = {
  label: string
  value: number
}

type BarChartProps = {
  points: ChartPoint[]
  formatValue: (value: number) => string
  ariaLabel: string
}

export function BarChart({ points, formatValue, ariaLabel }: BarChartProps) {
  const maximo = Math.max(...points.map((point) => Math.abs(point.value)), 1)

  return (
    <div className="chart" role="img" aria-label={ariaLabel}>
      {points.map((point) => {
        const ancho = point.value === 0
          ? 0
          : Math.max((Math.abs(point.value) / maximo) * 100, 2)
        return (
          <div className="chart__row" key={point.label}>
            <span className="chart__label" title={point.label}>
              {point.label}
            </span>
            <div className="chart__track">
              <div
                className={cn('chart__bar', point.value < 0 && 'chart__bar--negative')}
                style={{ width: `${ancho}%` }}
              />
            </div>
            <span className="chart__value">{formatValue(point.value)}</span>
          </div>
        )
      })}
    </div>
  )
}
