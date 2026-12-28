import { base } from '../content'
import { effectiveCard, type RunCard } from '../core'
import { usable05 } from './capabilities05'
import { rules06, rules07, is08, type PageRun, type FestivalRun } from './types'

const finishers = new Set(['MA01', 'MA10', 'MA14', 'MA_TE', 'MA_MU', 'MA_PE'])
function sources(deck: readonly RunCard[], hp: number) {
  const all = [...usable05(deck), ...deck.filter((c) => c.type === 'fusion' && !c.temporary)]
  return all
    .map((c) => effectiveCard(c.id, c.upgrade, undefined, /^(HI|HO|ET|SO)/.test(c.id) ? rules07 : rules06))
    .filter((card) => card.ops.every(([op, n]) => op !== 'pay' || hp > n || card.id === 'SC05'))
}
export function hasExpensive(deck: readonly RunCard[], hp: number) {
  return sources(deck, hp).some((c) => c.cost >= 3)
}

type Source = ReturnType<typeof sources>[number]
export function payable(s: PageRun, seq: Pick<Source, 'id' | 'cost'>[], festival = false) {
  const modern = is08(s)
  // A combination may be paid either on the opening hand or a later turn.
  // A low opener never limits the whole battle.
  const budget = modern
    ? Math.max(base.energy, Math.min(8, s.unlock08.energy + (s.pendingEffects.energy ?? 0)))
    : base.energy
  if (!modern && !festival) return seq.reduce((sum, c) => sum + c.cost, 0) <= base.energy
  let spent = 0,
    exact = false,
    high = false,
    atLeast = false
  for (const { cost, id } of seq) {
    let price = cost
    if (exact && cost === 2) {
      price--
      exact = false
    }
    if (high && cost >= 3) {
      price -= 2
      high = false
    }
    if (atLeast && cost >= 2) {
      price--
      atLeast = false
    }
    spent += Math.max(0, price)
    if (id === 'MA03') exact = true
    if (id === 'MA12') high = true
    if (id === 'MA17') atLeast = true
  }
  return spent <= budget
}

export function festivalRelic(s: FestivalRun, id: string) {
  const math = id === 'R31' || id === 'R32' || id === 'R33'
  if (!s.enrolled.includes(math ? 'MA' : 'AR')) return false
  const all = sources(s.deck, s.hp)
  if (!math) {
    if (id === 'R36') return all.length > 0
    const mode = (c: Source, kind: string) => c.kind === kind || c.kind === 'BY_MODE'
    return all.some(
      (first, i) =>
        mode(first, id === 'R34' ? 'BLOCK' : 'ATTACK') &&
        all.some((second, j) => i !== j && mode(second, 'BLOCK') && payable(s, [first, second], true)),
    )
  }
  const sequence = all.filter((c) => !finishers.has(c.id))
  const finishing = all.filter((c) => finishers.has(c.id))
  // Keep physical duplicates: R32 can break a sequence with a second
  // instance of the same card. Finishers read the old sequence and reset it.
  return sequence.some((a, i) =>
    sequence.some(
      (b, j) =>
        b.cost === a.cost + 1 &&
        sequence.some((c, k) => {
          if (k === i || k === j) return false
          if (id === 'R32') return c.cost !== b.cost + 1 && payable(s, [a, b, c], true)
          if (c.cost !== b.cost + 1) return false
          return id === 'R31'
            ? payable(s, [a, b, c], true)
            : finishing.some((d) => payable(s, [a, b, c, d], true))
        }),
    ),
  )
}
