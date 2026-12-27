import type { Enemy } from '../core'
import './faculty.css'

// All coordinates here are in the 256-unit actor viewport. Only the part of
// the instrument above the fingers is replaced, using the hand as its pivot.
export function Faculty({ enemy: e }: { enemy: Enemy }) {
  const record = e.recordedKind
  if (e.id === 'korean')
    return (
      <>
        <g className="idle-accessory">
          <g className="teacher-pen">
            <path d="M92 76l-2-9-1-6 3 4 4 10" fill="#f27555" />
            <path d="M90.5 67l3-.8M91.5 70l2 6" strokeWidth="1.25" />
          </g>
          <g className="paper-corner" transform="translate(131 95)">
            <path d="M-1 4l2-5h20l-5 10-11 1" fill="#fffaf1" strokeWidth="1.4" />
            <path d="M14-1l2 4 5-4" fill="#f2cfdf" strokeWidth="1" />
            {record && (
              <path
                d={
                  record === 'ATTACK'
                    ? 'M4 6l7-5-3 5-4 1Z'
                    : record === 'BLOCK'
                      ? 'M4 2h7l-1 3-4 2-2-3Z'
                      : 'M7 1v6M4 4h6'
                }
                strokeWidth="1.4"
              />
            )}
            {e.edited === false && <path d="M2 8L14 7" stroke="#c7353b" strokeWidth="2.5" />}
          </g>
        </g>
        <path className="swing-accessory" d="M181 135q25 8 29 26l-16-11" fill="#f4acac" strokeWidth="1.5" />
        <path className="recoil-accessory" d="M144 81l17-5-5 12-4-5Z" fill="#fffbf4" strokeWidth="1.6" />
      </>
    )
  if (e.id === 'music')
    return (
      <>
        <g className="idle-accessory">
          <g className="teacher-baton">
            <path d="M88.8 82l-5-7-14-20q0-2 2-1l15 20 4 7" fill="#fff8e3" strokeWidth="1.8" />
            <path d="M89 82l-5-7 2-2 5 8" fill="#53637f" strokeWidth="1.5" />
          </g>
          <path className="scarf" d="M144 76q11-6 20 9-10-1-17-4" fill="#d7d1f6" strokeWidth="1.6" />
        </g>
        <path className="swing-accessory" d="M162 92q13 8 27-8-15 2-25 3" fill="#d7d1f6" strokeWidth="1.6" />
        <path className="recoil-accessory" d="M139 83q-7-6-16-2l9 7" fill="#d7d1f6" strokeWidth="1.6" />
      </>
    )
  return null
}

function Fare({ hits }: { hits: number[] }) {
  // A roof meter and headlight visors are part of the taxi's idle silhouette.
  const rolling = hits.some(Boolean)
  return (
    <g data-fare="" className="idle-accessory">
      <path d="M102 107l5-22q1-5 8-5h35q7 0 8 7l4 20z" fill="#ffc755" />
      <path d="M104 103h55l3 6h-61Z" fill="#f18b4a" />
      <path d="M114 84h34l3 17h-40Z" fill="#212e48" />
      {rolling ? (
        <text
          x="131"
          y="100"
          fill="#c9ffd9"
          stroke="none"
          fontSize="17"
          fontWeight="bold"
          textAnchor="middle"
        >
          {hits[0]}
        </text>
      ) : (
        <path d="M119 97h24m-20-9v4m8-4v4m8-4v4" stroke="#9ddebd" strokeWidth="3" />
      )}
      <path d="M55 171h31l-17-4H53Zm42 0h35l-5-5-16 1Z" fill="#f18b4a" strokeWidth="1.9" />
      <path d="M148 147l38-5v5l-38 6Z" fill="#faf9f2" strokeWidth="1.8" />
      <path d="M154 147v5m12-7v5m12-6v6" strokeWidth="5" />
      {rolling && (
        <g className="exhaust-lines">
          <path d="M209 169l19-4m-12-8 21-9M43 162l-15-7" strokeWidth="3" />
          <path d="M192 216l20-20-2 10 26-10-27 21Z" fill="#faf9f2" />
        </g>
      )}
    </g>
  )
}
function Cushion({ hits }: { hits: number[] }) {
  return (
    <g data-cushion="" className="idle-accessory">
      <path d="M29 176l13-17 52 8-7 26-56-3Z" fill="#397479" />
      <path d="M28 179l62 4-4 12-57-4Z" fill="#a76c4b" />
      <path d="M35 183l47 4" stroke="#f4bd80" strokeWidth="2" />
      <path d="M114 81l3 12 12-12 2 13-14 3-8-13Z" fill="#f27555" strokeWidth="1.6" />
      {hits.map((n, i) => (
        <g key={i} transform={'translate(' + [44, 70, 58][i] + ' ' + [169, 171, 146][i] + ')'}>
          <circle r="14" fill={['#ea7254', '#8bc9f1', '#ffcc5d'][i]} />
          <circle r="10.1" fill="#fffef9" stroke="none" />
          <path d="M-10-7l2-2" stroke="#fff" strokeWidth="2" />
          <text
            x="0"
            y="6.3"
            fill="#212e48"
            stroke="none"
            fontSize="17"
            fontWeight="bold"
            textAnchor="middle"
          >
            {n}
          </text>
        </g>
      ))}
    </g>
  )
}

export function Elite({ enemy: e, hits }: { enemy: Enemy; hits: number[] }) {
  if (e.id === 'taxi') return <Fare hits={hits} />
  if (e.id === 'hustler' && e.intent === 'cushion') return <Cushion hits={hits} />
  return null
}
