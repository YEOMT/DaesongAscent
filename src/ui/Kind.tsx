import { Glyph } from './Glyph'
import terms from './v072/terms072.json'
export const kindLabel = { ...terms.role, BY_MODE: '선택' }
const kindIcon = { ATTACK: 'attack', BLOCK: 'block', SKILL: 'skill', BY_MODE: 'choice' }
export function Kind({ kind }: { kind: keyof typeof kindLabel }) {
  return (
    <span
      className="school-kind"
      data-kind={kind}
      data-tone={kind === 'ATTACK' ? 'hit' : kind === 'BLOCK' ? 'guard' : 'ink'}
    >
      <Glyph icon={kindIcon[kind]} />
      <span>{kindLabel[kind]}</span>
    </span>
  )
}
