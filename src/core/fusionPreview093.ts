import { fusion093 } from '../content/fusion093'
import { playOptions, validate } from './command'
import { projectPlay } from './engine'
import type { CombatState, Mode } from './types'

// Ask the engine for the resolved, aimed amounts. Never reveal the contents
// of a draw or the result of an unresolved target or choice.
export function fusionPreview093(s: CombatState, uid: string, target?: string, mode?: Mode, waive?: boolean) {
  const id = s.cards[uid].id
  if (s.lesson09?.v094 ? !id.includes('_') : s.ruleset !== 'run-0.9.3' || !fusion093[id]) return
  const choices = playOptions(s, uid).filter(
    (c) =>
      (!mode || c.mode === mode) &&
      (waive === undefined || waive === c.waive) &&
      (!target || !c.target || target === c.target) &&
      !validate(s, c),
  )
  if (choices.length !== 1) return
  const result = projectPlay(s, choices[0])
  if (!result.ok) return
  const focus = choices[0].target ?? target ?? s.enemies.find((e) => e.hp)?.instanceId
  const direct = result.hits.filter((e) => e.direct)
  return {
    hits: direct.filter((h) => h.target === focus).map((h) => h.raw),
    others: direct.find((h) => h.target !== focus)?.raw,
    block: Math.max(0, (result.student?.block ?? s.student.block) - s.student.block),
  }
}
