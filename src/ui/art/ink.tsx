// Pen strokes for the new school objects. The shared card frame supplies
// its subject wash. All highlights, silhouettes and cast edges are vectors.
export const ink = '#182441',
  paper = '#fff9de',
  white = '#ffffff',
  blue = '#54c6fa',
  glass = '#d0f9ff',
  red = '#fb5a4c',
  amber = '#ffaf2f',
  gold = '#ffdb50',
  mint = '#6ce2ae',
  steel = '#accade',
  navy = '#355587',
  bronze = '#c46c30',
  lilac = '#b69bff'

export const fill = (d: string, color: string, width = 2.8) => <path d={d} fill={color} strokeWidth={width} />
export const line = (d: string, color = ink, width = 2.4) => (
  <path d={d} fill="none" stroke={color} strokeWidth={width} />
)
export const dot = (cx: number, cy: number, r: number, color: string, width = 2.5) => (
  <circle cx={cx} cy={cy} r={r} fill={color} strokeWidth={width} />
)
export const glimmer = (x: number, y: number, size = 1) => (
  <path
    transform={`translate(${x} ${y}) scale(${size})`}
    d="M0-9 2-3 8 0 2 3 0 9-2 3-8 0-3-2Z"
    fill={paper}
    strokeWidth="2"
  />
)
export const shine = (d: string) => line(d, white, 3.2)
export const speed = (d: string) => (
  <>
    {line(d, ink, 5)}
    {line(d, paper, 2)}
  </>
)
