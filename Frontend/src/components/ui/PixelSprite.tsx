import { cn } from '../../lib/cn'

export type SpriteName = 'book' | 'crate' | 'coin' | 'cart' | 'alert' | 'user' | 'chart'

const PALETTE: Record<string, string> = {
  x: 'var(--ink)',
  s: 'var(--surface)',
  b: 'var(--border)',
  a: 'var(--accent)',
  p: 'var(--primary)',
  g: 'var(--bg)',
}

const SPRITES: Record<SpriteName, string[]> = {
  book: [
    '.xxxxxx.',
    '.xssssx.',
    '.xsxxsx.',
    '.xsxxsx.',
    '.xsxxsx.',
    '.xssssx.',
    '.xxxxxx.',
    '........',
  ],
  crate: [
    '........',
    '.xxxxxx.',
    '.xbxxbx.',
    '.xbxxbx.',
    '.xbxxbx.',
    '.xbxxbx.',
    '.xxxxxx.',
    '........',
  ],
  coin: [
    '..xxxx..',
    '.xaaaax.',
    'xaxxxxax',
    'xaxxxxax',
    'xaxxxxax',
    '.xaaaax.',
    '..xxxx..',
    '........',
  ],
  cart: [
    '........',
    '.xx..xx.',
    '.xx..xx.',
    '.xxxxxx.',
    '.x....x.',
    '.xxxxxx.',
    '..xxxx..',
    '........',
  ],
  alert: [
    '...xx...',
    '..xaax..',
    '..xaax..',
    '..xaax..',
    '..xxxx..',
    '..xaax..',
    '...xx...',
    '........',
  ],
  user: [
    '..xxxx..',
    '.xssssx.',
    '.xsxxsx.',
    '.xsxxsx.',
    '..xxxx..',
    '.xxxxxx.',
    '.x....x.',
    '........',
  ],
  chart: [
    '........',
    '.x....x.',
    '.x..x.x.',
    '.x..x.x.',
    '.x.xx.x.',
    '.x.xx.x.',
    '.xxxxxx.',
    '........',
  ],
}

type PixelSpriteProps = {
  name: SpriteName
  size?: number
  className?: string
}

export function PixelSprite({ name, size = 32, className }: PixelSpriteProps) {
  const rows = SPRITES[name]
  const dimension = rows.length

  return (
    <svg
      className={cn('sprite', className)}
      width={size}
      height={size}
      viewBox={`0 0 ${dimension} ${dimension}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
    >
      {rows.flatMap((row, y) =>
        [...row].map((cell, x) =>
          cell === '.' ? null : (
            <rect
              key={`${x}-${y}`}
              x={x}
              y={y}
              width={1}
              height={1}
              fill={PALETTE[cell]}
            />
          ),
        ),
      )}
    </svg>
  )
}
