import { memo, useEffect, useId, useRef, useLayoutEffect, useState } from 'react'
import { RoomProps } from './RoomProps'
import { roomWindow } from './roomWindow'
import type { Place } from './integration/mint'
import { mintURL } from './integration/assets'

// The image, clipped windows, clouds and hem share the plate's coordinates.
function Sky({ z, place, clearId }: { z: number; place: Place; clearId: string }) {
  const id = useId().replaceAll(':', '')
  const inside = place === 'indoor'
  const panes = [
    [
      [170, 349],
      [363, 571],
      [597, 778],
      [792, 978],
      [1007, 1188],
      [1202, 1390],
      [1417, 1605],
      [1619, 1803],
    ],
    [
      [50, 331],
      [344, 574],
      [598, 781],
      [794, 987],
      [1011, 1205],
      [1219, 1406],
      [1429, 1638],
      [1651, 1852],
    ],
    [
      [176, 349],
      [363, 570],
      [596, 778],
      [791, 1189],
      [1202, 1390],
      [1417, 1605],
      [1619, 1802],
    ],
    [
      [170, 352],
      [367, 570],
      [598, 780],
      [794, 978],
      [1010, 1190],
      [1204, 1390],
      [1420, 1607],
      [1622, 1804],
    ],
    [
      [178, 350],
      [363, 571],
      [595, 777],
      [791, 978],
      [1009, 1188],
      [1201, 1390],
      [1418, 1605],
      [1619, 1804],
    ],
  ][z]
  const colors = [
    ['#91ddb9', '#90ddba', '#90ddba', '#fcf9ee', '#fcf9f2'],
    ['#9ddaf3', '#9edaf3', '#9edaf3', '#fffbef', '#fcf9ee'],
    ['#fdbd9a', '#febd99', '#fdbd99', '#dc888c', '#f09380'],
    ['#6276c2', '#787fca', '#8d87cf', '#b8addf', '#b8addf'],
    ['#d8ceeb', '#e9d1e2', '#ffddd4', '#fff7ed', '#fff4ea'],
  ][z]

  const clear = [
    'M392 172H852V291H392Z M1448 190H1745V285H1448Z',
    'M383 171H859V295H383Z M1440 190H1790V289H1440Z',
    'M360 209H790V284H360Z M1420 243H1710V316H1420Z',
    'M390 215H721V308H390Z M1422 225H1670V319H1422Z',
    'M397 172H851V291H397Z M1452 189H1744V291H1452Z',
  ][z]

  const shapeA =
    'M0 73C1 67 16 62 41 62Q48 46 75 47C80 29 103 18 123 21C137 -2 168 -8 186 12Q211 10 222 31C244 24 259 34 265 51C296 53 321 61 324 69C284 77 80 82 0 73Z'
  const shapeB =
    'M0 65Q4 54 45 53C49 37 71 32 89 35C101 21 117 18 134 22C145 6 165 0 185 0C212 0 228 13 237 33Q270 31 277 48Q327 49 333 65C273 72 61 72 0 65Z'
  const rows = inside
    ? [
        [416, z === 2 ? 216 : z === 3 ? 229 : 187, 1.29, z === 2 ? 0.75 : z === 3 ? 0.85 : 1.18, 142],
        [1455, z === 2 ? 245 : z === 3 ? 244 : 207, 0.85, z === 2 ? 0.71 : 0.93, 184],
      ]
    : [
        [place === 'field' ? 558 : 225, 128, 1.11, 1.03, 150],
        [1373, 185, 1.23, 1.02, 185],
        [724, 270, 0.59, 0.44, 219],
      ]

  const left = place === 'field' ? 460 : place === 'alley' ? 20 : 172
  const width = place === 'field' ? 1530 : place === 'alley' ? 1895 : 1640
  return (
    <>
      <defs>
        <linearGradient id={id + 'Tone'} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="179" y2="329">
          {colors.slice(0, 3).map((color, i) => (
            <stop key={i} offset={i / 2} stopColor={color} />
          ))}
        </linearGradient>
        <clipPath id={id + 'Window'}>
          {inside ? (
            panes.map(([l, r]) => (
              <path
                key={l}
                d={`M${l} 158H${r}V264H${r - ([978, 1390, 571, 1803, 1804].includes(r) ? 0 : 9)}V306H${r}V337H${l}Z`}
              />
            ))
          ) : (
            <path d={place === 'alley' ? 'M22 110H1916V319H246V230H22Z' : 'M460 58H1998V276H1791V330H460Z'} />
          )}
        </clipPath>
        <linearGradient id={id + 'Mist'}>
          <stop stopColor="white" stopOpacity="0" />
          <stop offset=".09" stopColor="white" />
          <stop offset=".9" stopColor="white" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </linearGradient>
        <mask maskUnits="userSpaceOnUse" id={id + 'Ends'} x="0" y="0" width="2001" height="786">
          <rect x={left} width={width} height="450" fill={'url(#' + id + 'Mist)'} />
        </mask>
      </defs>
      <g clipPath={'url(#' + id + 'Window)'}>
        {inside && (
          <g id={clearId} clipPath={'url(#' + id + 'Window)'}>
            <path fill={'url(#' + id + 'Tone)'} d={clear} />
          </g>
        )}
        <g mask={'url(#' + id + 'Ends)'}>
          {rows.map(([x, y, k, h, t], i) => (
            <g
              className="drifting"
              key={i}
              style={{ animationDuration: t + 's' }}
              opacity={i === 2 ? 0.48 : (z === 3 ? 0.66 : z === 2 ? 0.65 : 0.9) - i * 0.08}
              fill={colors[i ? 4 : 3]}
            >
              {[-2080, 0].map((delta) => (
                <path
                  key={delta}
                  d={i === 0 ? shapeA : shapeB}
                  transform={`translate(${x + delta} ${y}) scale(${k} ${h})`}
                />
              ))}
            </g>
          ))}
        </g>
      </g>
    </>
  )
}

function Curtain({ zone }: { zone: number }) {
  const rooms = [
    ['#f9f5ed', '#1b324d', 123.6, 187, 91, 238, 221, 337, 307, 412, 107, 436],
    null, // Open hallway, no curtain.
    ['#fdd3b7', '#292844', 122.4, 189, 92, 240, 207, 344, 276, 409, 159, 431],
    ['#92c7c0', '#203455', 102.8, 238, 86, 257, 202, 355, 285, 424, 103, 446],
    ['#b9e7d6', '#1c3856', 124.6, 187, 92, 238, 224, 337, 309, 410, 108, 436],
  ] as const
  if (!rooms[zone]) return null
  const [color, ink, ax, ay, fx, fy, cx, cy, tx, ty, bx, by] = rooms[zone]
  const sunset = zone === 2,
    night = zone === 3
  const round = (n: number) => Math.round(n * 10) / 10
  const point = (x: number, y: number) => round(x) + ' ' + round(y)
  const frame = (phase: number) => {
    // The same gust crosses the fold, hem, then the tip with a small delay.
    const gust = (lag: number) =>
      0.5 +
      0.29 * Math.sin(3 * phase - lag) +
      0.145 * Math.sin(5 * phase - 1.32 * lag + 0.5) +
      0.065 * Math.sin(2 * phase - 0.8 * lag - 0.6)
    const a = gust(0),
      b = gust(0.63),
      c = gust(1.26),
      d = gust(1.8)
    const hx = cx + 4 + 6 * b,
      hy = cy - 2 - 10 * a
    const px = tx + 3 + 15 * d,
      py = ty + 8 - 19 * c
    const seam = night ? 108 : 125,
      sy = night ? 307 : 290
    const bottom = by + 3 - 7 * b
    const end = point(hx, hy)
    const midX = sunset ? 212 + 7 * c : night ? 205 + 6 * d : 223 + 6 * d
    const midY = sunset ? bottom - 16 + 2 * b : py + 2 - 12 * b
    const qx = sunset ? 232 + 6 * d : px - 55
    const qy = sunset ? py - 14 : py - 26 - 5 * c
    const tangent = point(midX + 0.66 * (midX - qx), midY + 0.66 * (midY - qy))
    const hem = sunset
      ? [
          'C',
          point(px - 24, py - 22 - 6 * d),
          point(qx, qy),
          point(midX, midY),
          'C',
          tangent,
          point(177, bottom + 2),
          point(bx, by),
        ]
      : [
          'C',
          point(px - 21, py - 22 - 6 * d),
          point(qx, qy),
          point(midX, midY),
          'C',
          tangent,
          point(175, bottom),
          point(150, bottom - 10),
          'Q',
          point(123, by - 23),
          point(bx, by),
        ]
    const edge = [
      'M',
      point(ax, ay),
      'C',
      point(ax + (night ? 14 : 3) + 3 * a, ay + (night ? 45 : 60)),
      point(hx - 56, hy - (sunset ? 34 : 27)),
      end,
      'C',
      point(hx + (sunset ? 43 : 53), hy + 9 + 5 * b),
      point(px + 7, py - 50 - 8 * c),
      point(px, py),
      ...hem,
    ].join(' ')
    const fill =
      edge +
      (sunset ? ' L161 402 142 390 105 390 85 344' : night ? ' L104 409 88 358' : ' L106 401 94 350') +
      ' L81 319 77 281 ' +
      point(fx + 4, fy + 2) +
      ' Z'
    const fold = [
      'M',
      point(seam, sy),
      'Q',
      point(seam + 13 + 7 * a, sy + 21),
      point(hx + (night ? -8 : 0), hy - 2),
      'L',
      point(hx + 12, hy + 5),
      'Q',
      point(seam + 15 + 6 * a, sy + 28),
      point(seam, sy),
      'Z',
    ].join(' ')
    const ex = (night ? 164 : 167) + 10 * b,
      ey = (night ? 408 : 402) - 9 * a
    const crease = [
      'M',
      point(fx, fy),
      'C',
      point(fx + 3 * a, fy + 67),
      point(ex - 40, ey - 30),
      point(ex, ey),
      'C',
      point(ex - 33, ey - 16),
      point(fx - 2, fy + 83),
      point(fx, fy),
      'Z',
    ].join(' ')
    return [fill, edge, fold, crease]
  }
  // Detail seen through the small gap under the hem as it lifts.
  const sky = ['#90ddba', null, '#febd96', '#9e8bd0', '#c7ebdc'][zone]
  const wire = ['#428786', null, '#b57874', '#344883', '#5cada7'][zone]
  const y = night ? 405 : sunset ? 394 : zone === 4 ? 395 : 396
  const end = night ? 292 : sunset ? 283 : 315

  const frames = Array.from({ length: 49 }, (_, i) => frame((i * Math.PI) / 24))
  const gap = sunset
    ? 'M161 421L191 392L218 371H265L283 389V420H218L198 436H161Z'
    : night
      ? 'M121 425L155 414L216 389H264L292 408V431H236L211 448H121Z'
      : 'M142 409L158 397L241 367H289L315 392V420H228L211 438H142Z'
  return (
    <g className="mint-curtain" fill={ink}>
      <path fill={sky ?? undefined} d={gap} />
      <path
        fill="none"
        stroke={wire ?? undefined}
        opacity=".62"
        strokeWidth="1.3"
        d={`M223 ${y - 1} Q278 ${y} ${end} ${y} M223 ${y + 5} Q278 ${y + 6} ${end} ${y + 6}`}
      />
      {frames[0].map((d, k) => (
        <path
          key={k}
          d={d}
          fill={k === 0 ? color : k === 1 ? 'none' : ink}
          stroke={k === 1 ? ink : 'none'}
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <animate
            attributeName="d"
            values={frames.map((f) => f[k]).join(';')}
            dur="16s"
            repeatCount="indefinite"
          />
        </path>
      ))}
    </g>
  )
}

export const Scenery = memo(function Scenery({
  zone,
  place,
  path,
  curtain,
  reduced,
}: {
  zone: number
  place: Place
  path: string
  curtain: boolean
  reduced: boolean
}) {
  const scene = useRef<SVGSVGElement>(null)
  const base = useId().replaceAll(':', '')
  const [{ ratio, ground }, setFrame] = useState({ ratio: 0, ground: 0.882 })
  useLayoutEffect(() => {
    const node = scene.current!
    if (!node.parentElement?.classList.contains('field')) return
    const update = (w: number, h: number) => {
      // Account for the camera's overscan above and below the field.
      if (w > 0 && h > 0)
        setFrame({ ratio: w / h, ground: 0.5 + (0.382 * node.parentElement!.clientHeight) / h })
    }
    update(node.clientWidth, node.clientHeight)
    const watch = new ResizeObserver(
      ([
        {
          contentRect: { width, height },
        },
      ]) => update(width, height),
    )
    watch.observe(node)
    return () => watch.disconnect()
  }, [])
  const layout = ratio ? roomWindow(ratio, zone, place, ground) : undefined
  const sections = layout?.slices ?? []
  const first = sections[0]
  useEffect(() => {
    const node = scene.current!
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const pause = () => {
      const stop = document.hidden || reduced || media.matches
      node.dataset.hushed = String(stop)
      if (stop) node.pauseAnimations()
      else node.unpauseAnimations()
    }
    pause()
    document.addEventListener('visibilitychange', pause)
    media.addEventListener('change', pause)
    return () => {
      document.removeEventListener('visibilitychange', pause)
      media.removeEventListener('change', pause)
    }
  }, [reduced])
  return (
    <svg
      className="room mint-room"
      ref={scene}
      data-place={place}
      data-mint-zone={zone}
      viewBox={layout?.viewBox.join(' ') ?? '0 0 2001 786'}
      preserveAspectRatio={layout ? 'none' : 'xMinYMax slice'}
      aria-hidden="true"
      focusable="false"
    >
      <g transform={first ? 'scale(' + first.width / first.span + ' 1)' : undefined}>
        <g id={base + 'plate'}>
          <g id={base + 'still'}>
            <image
              id={base + 'image'}
              className="mint-plate"
              href={mintURL(path)}
              width="2001"
              height="786"
              preserveAspectRatio="none"
            />
            {layout && layout.viewBox[1] + layout.viewBox[3] > 785 && (
              <svg
                x="0"
                y="785"
                height="100"
                width="2001"
                viewBox="0 751 2001 35"
                preserveAspectRatio="none"
                style={{ overflow: 'hidden' }}
              >
                <use href={'#' + base + 'image'} />
              </svg>
            )}
          </g>
          {zone === 3 && place === 'indoor' && !reduced && (
            <g data-festival-lights="" fill="#fff4b0">
              {[
                [369, 33, 10],
                [532, 43, 14],
                [694, 44, 14],
                [856, 44, 14],
                [1019, 45, 14],
                [1188, 44, 14],
                [1350, 44, 14],
                [1512, 38, 13],
                [1677, 33, 12],
              ].map(([cx, cy, r], i) => (
                <g key={cx}>
                  <circle cx={cx} cy={cy} r={r * 1.85} opacity=".15" />
                  <circle cx={cx} cy={cy} r={r} />
                  <animate
                    attributeName="opacity"
                    values=".12;.77;.12"
                    dur="5.8s"
                    begin={-(i % 5) * 1.1 + 's'}
                    repeatCount="indefinite"
                  />
                </g>
              ))}
            </g>
          )}
          <Sky z={zone} place={place} clearId={base + 'sky'} />
          {curtain && !reduced && <Curtain zone={zone} />}
          {ratio > 0 && place === 'indoor' && !reduced && <RoomProps zone={zone} image={base + 'image'} />}
        </g>
      </g>
      {sections.slice(1).map(({ x, left, width, span }, i) => (
        <svg
          key={i}
          x={x - 1}
          width={width + 1}
          height="885"
          y="0"
          viewBox={[left - 1, 0, span + 1, 885].join(' ')}
          preserveAspectRatio="none"
          style={{ overflow: 'hidden' }}
        >
          {i < sections.length - 3 ? (
            <>
              <use href={'#' + base + 'still'} />
              <use href={'#' + base + 'sky'} />
            </>
          ) : (
            <use href={'#' + base + 'plate'} />
          )}
        </svg>
      ))}
    </svg>
  )
})
