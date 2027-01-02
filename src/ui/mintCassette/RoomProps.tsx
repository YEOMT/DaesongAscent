import { useId } from 'react'

// All coordinates below refer to the original 2001 × 786 indoor plates.
// Reuse the existing <image>. The patches cover only the moving cutouts;
// the desk, bench, piano and local shadow stay in the floor plane.
const radios = [
  [63, 476, 109, 46, 454],
  [27, 577, 108, 44, 560],
  [54, 411, 108, 45, 394],
  [64, 475, 109, 46, 453],
  [64, 477, 108, 47, 456],
]
const coral = ['#fc734b', '#fa8460', '#f37c48', '#eb6b58', '#ff794d']
const ink = '#212e48'
type Rect = [number, number, number, number]

export function RoomProps({ zone: z, image }: { zone: number; image: string }) {
  const id = useId().replaceAll(':', '')
  const [x, y, w, h, top] = radios[z],
    bottom = y + h,
    mid = x + w / 2
  const sample = (src: Rect, [left, up, width, height]: Rect = src) => (
    <svg
      x={left}
      y={up}
      width={width}
      height={height}
      viewBox={src.join(' ')}
      preserveAspectRatio="none"
      style={{ overflow: 'hidden' }}
    >
      <use href={'#' + image} />
    </svg>
  )
  const sx = z === 3 ? 192 : 187,
    left = z === 3 ? 103 : 109
  const cloth = ['#f8f6ef', '', '', '#92c8bf', '#b8e9d4'][z]
  const hem = 'M49 ' + (y + 4) + ' Q103 ' + (y + 23) + ' 106 ' + (top - 2)
  const chalk = z === 3 ? 4 : z === 4 ? 1 : 0
  const clock = z === 0 ? 1898 : 1899
  return (
    <>
      <g data-prop-side="left" display="none" strokeLinejoin="round">
        {z === 1 ? (
          sample([148, 552, 58, 67], [24, 552, 116, 67])
        ) : z === 2 ? (
          <>
            {sample([168, 389, 28, 67], [51, 389, 114, 67])}
            <path d="M93 388Q99 412 100 427Q124 436 166 431" fill="none" stroke="#30304b" strokeWidth="3" />
          </>
        ) : (
          <>
            {sample([sx, top - 2, 24, bottom - top], [left - 3, top - 2, x + w - left + 9, bottom - top])}
            {sample([sx, y + 10, 19, 14], [x - 2, y - 6, w + 5, h + 4])}
            {sample([54, top - 1, 6, y - top], [77, top - 1, left - 77, y - top])}
            <path d={hem + ' L50 ' + (top - 2) + ' Z'} fill={cloth} />
            <path d={hem} fill="none" stroke={z === 3 ? '#233254' : '#183550'} strokeWidth="4" />
          </>
        )}
        <ellipse cx={mid} cy={bottom + 1} rx="42" ry="3" fill={ink} opacity=".19" />
        <g data-room-prop="radio" data-pivot={mid + ' ' + bottom}>
          <rect
            x={x + 18}
            y={top + 4}
            width={w - 36}
            height={y - top + 6}
            rx="5"
            fill="none"
            stroke={ink}
            strokeWidth="8"
          />
          <rect
            x={x + 18}
            y={top + 4}
            width={w - 36}
            height={y - top + 6}
            rx="5"
            fill="none"
            stroke={coral[z]}
            strokeWidth="2.4"
          />
          <rect
            x={x + 28}
            y={y - 3}
            width="30"
            height="6"
            rx="2"
            fill={coral[z]}
            stroke={ink}
            strokeWidth="2.5"
          />
          <rect
            x={x + 66}
            y={y - 3}
            width="13"
            height="6"
            rx="1"
            fill={coral[z]}
            stroke={ink}
            strokeWidth="2.5"
          />
          <clipPath id={id + 'radio'}>
            <rect x={x + 0.8} y={y + 0.7} width={w - 1.6} height={h - 1} rx="7" />
          </clipPath>
          <use href={'#' + image} clipPath={'url(#' + id + 'radio)'} />
          <rect
            x={x + 0.8}
            y={y + 0.7}
            width={w - 1.6}
            height={h - 1}
            rx="7"
            fill="none"
            stroke={ink}
            strokeWidth="2.1"
          />
        </g>
      </g>
      <g data-prop-side="right" display="none">
        {(z === 0 || z === 4) && (
          <>
            {sample([1831, 46, 15, 105], [1845, 44, 106, 105])}
            <clipPath id={id + 'clock'}>
              <circle cx={clock} cy="96" r="50" />
            </clipPath>
            <g data-room-prop="clock" data-pivot={clock + ' 49'}>
              <use href={'#' + image} clipPath={'url(#' + id + 'clock)'} />
            </g>
          </>
        )}
        {(z === 0 || z === 3 || z === 4) &&
          [0, 1].map((i) => {
            const u = i ? 1948 : 1892,
              v = (i ? 442 : 431) + chalk,
              a = i ? 33 : 45,
              b = i ? 8 : 17
            return (
              <g key={i}>
                {sample([1900, v - 26, 33, b + 1], [u - 1, v - 1, a + 2, b + 1])}
                <g data-room-prop="chalk" data-index={i} data-pivot={u + a / 2 + ' ' + (v + b)}>
                  {sample([u - 1, v - 1, a + 2, b + 1])}
                </g>
              </g>
            )
          })}
        {z === 1 &&
          [0, 1, 2].map((i) => {
            const lx = 1803 + 64 * i
            return (
              <g key={i}>
                <rect x={lx} y="387" width="61" height="289" fill={ink} />
                <g data-room-prop="locker" data-index={i}>
                  {sample([lx, 387, 61, 289])}
                </g>
              </g>
            )
          })}
        {z === 2 && (
          <>
            <clipPath id={id + 'guitar'}>
              <path d="M1881 519 L1907 432 L1902 421 L1915 385 Q1920 378 1952 391 L1955 412 Q1942 437 1930 439 L1909 522 Q1959 533 1938 584 C1929 615 1962 660 1913 679 Q1893 691 1850 677 C1797 667 1797 620 1816 595 Q1839 572 1838 554 Q1840 513 1881 519Z" />
            </clipPath>
            <g clipPath={'url(#' + id + 'guitar)'}>
              {sample([1872, 377, 12, 114], [1892, 377, 57, 114])}
              {sample([1786, 490, 17, 206], [1796, 490, 150, 206])}
              <path d="M1948 382V647" stroke="#362a47" strokeWidth="3" />
            </g>
            <g data-room-prop="guitar" data-pivot="1879 674">
              <use href={'#' + image} clipPath={'url(#' + id + 'guitar)'} />
            </g>
          </>
        )}
        {z === 3 && (
          <>
            {sample([1837, 528, 10, 66], [1847, 529, 120, 66])}
            <g data-room-prop="box" data-pivot="1906 596">
              {sample([1847, 530, 120, 67])}
            </g>
          </>
        )}
        {z === 4 && (
          <>
            {sample([1662, 485, 98, 10], [1651, 494, 115, 28])}
            <clipPath id={id + 'diploma'}>
              <path d="M1652 523V497H1690V492H1735V497H1764V523Z" />
            </clipPath>
            <g data-room-prop="diploma" data-pivot="1712 523">
              <use href={'#' + image} clipPath={'url(#' + id + 'diploma)'} />
            </g>
          </>
        )}
      </g>
    </>
  )
}
