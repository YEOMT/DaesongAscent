import grad from '../data07/visual07.json'
import visual from '../data06/visual06.json'
import type { Subject07 } from '../core'
import { CardPicture } from './Art041'
import { glyphPath } from './Glyph'

const paint = {
  HI: grad.subjects.HI.color,
  HO: grad.subjects.HO.color,
  ET: grad.subjects.ET.color,
  SO: grad.subjects.SO.color,
  MA: visual.subjects.MA.color,
  AR: visual.subjects.AR.color,
  KO: '#F2CFDF',
  MU: '#D7D1F6',
  EN: '#BDE2F7',
  TE: '#F7D99B',
  SC: '#A6E1C7',
  PE: '#FFB6A5',
}
export function SubjectArt({ subject }: { subject: Subject07 }) {
  return (
    <svg
      data-subject-art={subject}
      viewBox="0 0 150 100"
      width="100%"
      height="100%"
      aria-hidden="true"
      fill="none"
      stroke="#212e48"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="27" y="14" width="96" height="72" rx="12" fill={paint[subject]} />
      <path d="M37 27h10m56 46h10" />
      <path d={glyphPath('Subject.' + subject)} transform="translate(45 20) scale(2.5)" strokeWidth="1.8" />
    </svg>
  )
}

// Legacy callers omit ruleset. Only the science lunchbox changes its image.
export function CardArt({
  id,
  ruleset = '',
  upgrade = 0,
}: {
  id: string
  ruleset?: string
  upgrade?: number
}) {
  return <CardPicture id={id} ruleset={ruleset} upgrade={upgrade} />
}
