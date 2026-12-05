type NoticeProps = {
  message: string | null
  onClose: () => void
}

/**
 * Banner de confirmación reutilizable tras operaciones de escritura.
 */
export function Notice({ message, onClose }: NoticeProps) {
  if (!message) return null
  return (
    <div className="notice notice--ok" role="status">
      <span>{message}</span>
      <button type="button" className="notice__close" onClick={onClose} aria-label="Cerrar">
        [X]
      </button>
    </div>
  )
}
