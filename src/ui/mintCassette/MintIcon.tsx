import raw from './integration/icons.json'
const paths = {
  ...raw,
  'Subject.HI': raw.hi07,
  'Subject.HO': raw.ho07,
  'Subject.ET': raw.et07,
  'Subject.SO': raw.so07,
  'Subject.MA': raw.ma06,
  'Subject.AR': raw.ar06,
}
export function MintIcon({ name, size = 22 }: { name: keyof typeof paths; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    >
      <path d={paths[name]} />
    </svg>
  )
}
