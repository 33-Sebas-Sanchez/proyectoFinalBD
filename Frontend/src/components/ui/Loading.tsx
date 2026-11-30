type LoadingProps = {
  text?: string
}

export function Loading({ text = 'Cargando datos…' }: LoadingProps) {
  return (
    <div className="loading" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      <span>{text}</span>
    </div>
  )
}
