import type { Unit } from '../domain/model.ts'
import { plates, discs } from '../domain/plates.ts'
import { fmt } from '../domain/units.ts'
const paints = ['#b3312d', '#23528a', '#eec246', '#20764a', '#eceae3', '#363739', '#a1a29e']
export function PlateSleeve({ weight, bar, u }: { weight: number; bar: number; u: Unit }) {
  const p = plates(weight, bar, u)
  const colors = u === 'kg' ? paints : [paints[1], paints[2], paints[3], paints[4], paints[5], paints[6]]
  const size = (n: number) => 10 + 24 * Math.sqrt(n / discs[u][0])
  const visible = p.side.slice(0, 24)
  const full = Math.max(465, visible.reduce((s, n) => s + size(n), 0) + 155)
  let pos = 97
  return (
    <div className="sleeve">
      <div className="line">
        <h3>Barbell loader</h3>
        <b>
          {fmt(p.total, 2)} {u}
        </b>
      </div>
      <svg
        viewBox={'0 0 ' + full + ' 190'}
        role="img"
        aria-label={'Right sleeve, ' + p.side.length + ' plates'}
      >
        <defs>
          <linearGradient id="iron" x2="0" y2="1">
            <stop stopColor="#606260" />
            <stop offset=".23" stopColor="#fdfdfb" />
            <stop offset=".48" stopColor="#aeadab" />
            <stop offset=".75" stopColor="#d0cfcc" />
            <stop offset="1" stopColor="#515151" />
          </linearGradient>
        </defs>
        <rect width="100%" height="100%" rx="10" fill="var(--paper)" />
        {Array.from({ length: Math.floor(full / 10) }, (_, i) => (
          <path key={i} d={'M' + i * 10 + ' 0v' + (i % 5 ? 5 : 10)} stroke="var(--line)" />
        ))}
        <g stroke="#656460" fill="url(#iron)">
          <rect x="-8" y="85" width="89" height="20" />
          <rect x="80" y="80" rx="4" width={full - 102} height="30" />
          <rect x="76" y="66" width="20" height="58" rx="3" />
        </g>
        {visible.map((n, i) => {
          const ratio = Math.sqrt(n / discs[u][0]),
            h = 52 + ratio * 103,
            w = size(n),
            x = pos
          pos += w
          return (
            <g key={i}>
              <rect
                x={x}
                y={95 - h / 2}
                width={w - 1}
                height={h}
                rx="4"
                fill={colors[discs[u].indexOf(n)]}
                stroke="#171717"
                strokeWidth=".65"
              />
              <rect x={x + 2} y={99 - h / 2} width={w - 5} height="5" rx="2" fill="#fff" opacity=".2" />
              <path
                d={'M' + (x + 3) + ' ' + (91 + h / 2) + 'h' + (w - 7)}
                stroke="black"
                opacity=".3"
                strokeWidth="4"
              />
              <text
                transform={'translate(' + (x + w / 2 + 4) + ',95) rotate(-90)'}
                textAnchor="middle"
                fill={
                  ['#eceae3', '#eec246', '#a1a29e'].includes(colors[discs[u].indexOf(n)])
                    ? '#171717'
                    : 'white'
                }
                fontWeight={800}
                fontSize="13"
              >
                {n} {u.toUpperCase()}
              </text>
            </g>
          )
        })}
      </svg>
      <div className="overline">Each side</div>
      <div className="actions">
        {!p.side.length
          ? 'Empty bar'
          : Array.from(new Set(p.side)).map((n) => (
              <span className="platekey" key={n}>
                <i style={{ background: colors[discs[u].indexOf(n)] }} />
                {p.side.filter((v) => v === n).length} × {n} {u}
              </span>
            ))}
      </div>
      {p.below && (
        <p className="muted">The target is below this bar’s weight. A lighter bar may be needed.</p>
      )}
      {p.side.length > 24 && <p>First 24 plates shown. Check sleeve capacity before loading.</p>}
    </div>
  )
}
