type PixelDividerProps = {
  label?: string
}

export function PixelDivider({ label = '::' }: PixelDividerProps) {
  return (
    <div className="divider" role="separator" aria-label={label}>
      <span>{label}</span>
    </div>
  )
}
