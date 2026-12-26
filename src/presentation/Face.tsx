/** Each expression has an independent eyelid and mouth drawing. All eyes
 * use the same two sockets in local face space. Gaze is toward the opponent. */
export function Face({ student = false, sharp = false }: { student?: boolean; sharp?: boolean }) {
  const near = student ? 16 : -16
  const eyes = (y: number, rx: number, ry: number, open: boolean) =>
    [near, -near].map((x, i) => (
      <g key={x} transform={`translate(${x} ${i ? -1 : 0}) scale(${i ? 0.78 : 1} 1)`}>
        {open && <ellipse cx="0" cy={y} rx="10" ry={ry + 1} fill="#fff6df" stroke="none" />}
        <ellipse cx={student ? 3 : -3} cy={y} rx={rx} ry={ry} stroke="none" />
        <path stroke="white" strokeWidth="3" d={`M${student ? 5 : -4} ${y - ry + 3}h.5`} />
      </g>
    ))
  return (
    <g strokeWidth="3.2" fill="#192039">
      <g data-part="idle">
        {eyes(0, sharp ? 4 : 6, sharp ? 6 : 8, true)}
        <path
          fill="none"
          d={
            sharp ? 'M-24-10l14 3m18 0 16-5M-7 15q7 3 13 0' : 'M-26-11q6-3 16 1m19 0q8-4 16-2M-5 15q6 4 13-2'
          }
        />
      </g>
      <g data-part="focus" opacity="0">
        {eyes(1, 6, 7, true)}
        <path fill="none" strokeWidth="4.1" d="m-26-12 17 6m17 0 18-7" />
        <path fill="#ea6652" d="M-6 14q7-2 13-1-5 10-13 1Z" />
      </g>
      <g data-part="brace" opacity="0">
        {eyes(2, 5, 5, true)}
        <path fill="none" strokeWidth="4.2" d="m-26-9 17 7m18 0 17-9M-5 15q4-2 9 0" />
      </g>
      <g data-part="hurtFace" opacity="0">
        <path
          fill="none"
          strokeWidth="3.8"
          d="M-24-9q8-2 13 3M11-6q6-6 14-5M-22-2l11 5-12 3M23-3l-12 6 12 2"
        />
        <path fill="#fff7e3" d="M-7 17q5-12 15-4l-1 6z" />
      </g>
      <g data-part="defeat" opacity="0">
        <path fill="none" d="M-24-7q7 0 12-4m23 0q6 5 13 4M-22 1q5 6 11 1m22 0q6 4 12-2M-5 16q5-3 9-1" />
      </g>
    </g>
  )
}
