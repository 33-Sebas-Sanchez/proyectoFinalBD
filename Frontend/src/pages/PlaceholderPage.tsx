import { Link } from 'react-router-dom'
import { Badge } from '../components/ui/Badge'
import { Card } from '../components/ui/Card'
import { EmptyState } from '../components/ui/EmptyState'

type PlaceholderPageProps = {
  title: string
  subtitle: string
  endpoint?: string
  phase?: string
}

export function PlaceholderPage({
  title,
  subtitle,
  endpoint,
  phase = 'Fase de datos',
}: PlaceholderPageProps) {
  return (
    <div className="page">
      <header className="page__header">
        <div>
          <span className="page__eyebrow">{phase} · en construcción</span>
          <h1 className="page__title">{title}</h1>
          <p className="page__subtitle">{subtitle}</p>
        </div>
        <Badge tone="warn">[ ] pendiente</Badge>
      </header>

      <Card title="Vista reservada" meta={endpoint ?? 'sin endpoint'}>
        <EmptyState
          title="Todavía no está conectada"
          message="El cascarón visual ya existe. En la siguiente fase se conecta al endpoint real, con filtros, tabla y estados de carga."
          action={
            <Link className="btn btn--ghost btn--sm" to="/">
              [&lt;] Volver al inicio
            </Link>
          }
        />
      </Card>

      {endpoint && (
        <Card title="Contrato previsto" meta="API REST">
          <pre className="code-block">GET {endpoint}</pre>
        </Card>
      )}
    </div>
  )
}
