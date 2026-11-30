import { cn } from '../../lib/cn'

export type SpriteName =
  | 'book'
  | 'crate'
  | 'coin'
  | 'cart'
  | 'alert'
  | 'user'
  | 'chart'
  | 'home'
  | 'transfer'
  | 'tag'
  | 'people'
  | 'truck'
  | 'store'
  | 'scroll'
  | 'key'
  | 'spark'

const PALETTE: Record<string, string> = {
  x: 'var(--ink)',
  s: 'var(--surface)',
  b: 'var(--border)',
  a: 'var(--accent)',
  p: 'var(--primary)',
  g: 'var(--bg)',
  r: 'var(--granate)',
  f: 'var(--bosque)',
  i: 'var(--indigo)',
  u: 'var(--purpura)',
  o: 'var(--naranja)',
}

// Sprites 8×8 y 16×16 con acentos cromáticos, siluetas pixeladas y sin emojis.
const SPRITES: Record<SpriteName, string[]> = {
  book: [
    '...xxxxxxxxxx...',
    '..xxxxxxxxxxxx..',
    '.xpbppppppppppx.',
    '.xpbpgggggggbpx.',
    '.xpbpgggggggbpx.',
    '.xpbpggaaaagbpx.',
    '.xpbpgggggggbpx.',
    '.xpbpgggggggbpx.',
    '.xpbpggaaaagbpx.',
    '.xpbpgggggggbpx.',
    '.xpbpgggggggbpx.',
    '.xpbppppppppppx.',
    '..xxxxxxxxxxxx..',
    '.......aa.......',
    '.......aa.......',
    '.......a........',
  ],
  crate: [
    '........',
    '.xxxxxx.',
    '.xppppx.',
    '.xrrbbx.',
    '.xoforx.',
    '.xrrbbx.',
    '.xxxxxx.',
    '........',
  ],
  coin: [
    '..xxxx..',
    '.xrrrrx.',
    'xbaaabax',
    'xabbbbax',
    'xabbbbax',
    'xbaaabax',
    '.xbbbbx.',
    '..xxxx..',
  ],
  cart: [
    '........',
    'xx......',
    '.xxxxxx.',
    '.xofipx.',
    '.xppppx.',
    '.xbbbbx.',
    '..x..x..',
    '........',
  ],
  alert: [
    '...xx...',
    '..xoxx..',
    '..xoxx..',
    '..xoxx..',
    '..xxxx..',
    '..xbax..',
    '...xx...',
    '........',
  ],
  user: [
    '..xxxx..',
    '.xppppx.',
    '.xiuuix.',
    '.xiuuix.',
    '..xxxx..',
    '.xbbbbx.',
    '.x....x.',
    '........',
  ],
  chart: [
    '........',
    '.x....x.',
    '.x..a.x.',
    '.x..a.x.',
    '.xpriox.',
    '.xfioux.',
    '.xxxxxx.',
    '........',
  ],
  home: [
    '...xx...',
    '..xppx..',
    '.xpbbpx.',
    'xpbbbbpx',
    'xbbggbbx',
    'xbbggbbx',
    'xbbggbbx',
    '.xxxxxx.',
  ],
  transfer: [
    '........',
    '.xppppx.',
    '....xx..',
    'xxxxxx..',
    '..xxxx..',
    '.xaaaax.',
    '...xx...',
    '........',
  ],
  tag: [
    'xxxxxx..',
    'xppppxx.',
    'xbxxbpx.',
    'xpxxpax.',
    'xppppxx.',
    'xxxxxx..',
    '..xx....',
    '........',
  ],
  people: [
    '.xx..xx.',
    'xppxxppx',
    'xsgxxsgx',
    '.xx..xx.',
    '.xbbbbx.',
    'xppppppx',
    'x......x',
    '........',
  ],
  truck: [
    '........',
    '.xxxxxx.',
    '.xppppxx',
    '.xppppbx',
    '.xbbbbbx',
    '.xxxxxxx',
    '..xx.xx.',
    '........',
  ],
  store: [
    '..xxxx..',
    '.xoooox.',
    'xaxaxax.',
    'xppppppx',
    'xbggggbx',
    'xbggggbx',
    'xbbxxbbx',
    '.xxxxxx.',
  ],
  scroll: [
    '.xxxxxx.',
    'xppppppx',
    'xbrrbbbx',
    'xbppbbbx',
    'xbxxbbbx',
    'xbppbbbx',
    'xppppppx',
    '.xxxxxx.',
  ],
  key: [
    '..xxxx..',
    '.xaaaax.',
    'xaiuuoax',
    '.xaaaax.',
    '...xx...',
    '...xbx..',
    '...xbx..',
    '....xx..',
  ],
  spark: [
    '...a....',
    '...x....',
    '.xpxxpx.',
    '..xppx..',
    '...xx...',
    '..x..x..',
    '.x....x.',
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
