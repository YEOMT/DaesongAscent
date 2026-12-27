import tags from '../../docs/brief/v0.4/data/capabilities.json'
import { builds04, cardTable, relics04 } from './profile'
import { roll } from './map'
import type { Run04, PageRun, Subject } from './types'
import type { RunCard } from '../core'

const condition: Record<string, string> = {
  TE_EN: 'guard',
  SC_PE: 'pay',
  TE_SC: 'pay',
  EN_SC: 'pay',
  TE_PE: 'mod',
  EN_PE: 'dodge',
}
const extraTags: Record<string, string[]> = {
  attack: [
    'HI01',
    'HI03',
    'HI04',
    'HI05',
    'HI06',
    'HI11',
    'HI12',
    'HI14',
    'HI15',
    'HI18',
    'HI20',
    'HO02',
    'HO03',
    'HO04',
    'HO08',
    'HO09',
    'HO13',
    'HO14',
    'HO17',
    'HO20',
    'ET02',
    'ET03',
    'ET04',
    'ET06',
    'ET09',
    'ET12',
    'ET14',
    'ET17',
    'SO01',
    'SO02',
    'SO04',
    'SO06',
    'SO10',
    'SO11',
    'SO13',
    'SO14',
    'SO16',
    'SO17',
    'MA01',
    'MA03',
    'MA04',
    'MA05',
    'MA08',
    'MA13',
    'MA14',
    'MA18',
    'AR01',
    'AR04',
    'AR05',
    'AR08',
    'AR09',
    'AR12',
    'AR14',
    'AR15',
    'AR16',
    'AR20',
    'KO01',
    'KO04',
    'KO05',
    'KO06',
    'KO09',
    'KO12',
    'KO13',
    'KO14',
    'KO16',
    'KO19',
    'KO20',
    'MU01',
    'MU03',
    'MU04',
    'MU05',
    'MU07',
    'MU10',
    'MU11',
    'MU14',
    'MU15',
    'MU18',
  ],
  guard: [
    'HI02',
    'HI07',
    'HI09',
    'HI10',
    'HI13',
    'HI19',
    'HO01',
    'HO05',
    'HO07',
    'HO15',
    'HO16',
    'HO18',
    'ET01',
    'ET05',
    'ET07',
    'ET11',
    'ET13',
    'ET15',
    'ET19',
    'ET20',
    'SO03',
    'SO05',
    'SO09',
    'SO15',
    'SO18',
    'MA02',
    'MA06',
    'MA07',
    'MA10',
    'MA15',
    'MA17',
    'MA19',
    'AR02',
    'AR03',
    'AR10',
    'AR13',
    'AR18',
    'AR19',
    'KO02',
    'KO03',
    'KO07',
    'KO11',
    'KO15',
    'KO19',
    'MU02',
    'MU06',
    'MU08',
    'MU09',
    'MU13',
    'MU16',
    'MU19',
    'MU20',
  ],
}
const tag = (key: string, id: string): boolean =>
  extraTags[key === 'blockCard' ? 'guard' : key]?.includes(id) ||
  (Object.hasOwn(tags, key) && tags[key as keyof typeof tags].includes(id))
const payCost: Record<string, number> = { SC01: 5, SC04: 3, SC05: 2, SC18: 2, EN_SC: 4 }
const idsOf = (deck: readonly RunCard[]) => deck.filter((c) => !c.temporary).map((c) => c.id)
function possible(ids: string[], req: string, hp: number) {
  const has = (key: string) => ids.some((id) => tag(key, id))
  const pay = ids.some((id) => payCost[id] < hp)
  const parts = has('part')
  const blockCard = ids.some((id) => tag('blockCard', id) && (id !== 'TE13' || has('basic')))
  const guard = ids.some((id) => {
    if (!tag('guard', id)) return false
    if (id === 'TE06') return parts
    if (id === 'SC06' || id === 'SC10') return pay
    if (id === 'TE13') return has('basic')
    if (id === 'PE20') return blockCard
    return true
  })
  const playable = (id: string) => {
    if (payCost[id] && id !== 'SC05') return payCost[id] < hp
    if (id === 'EN03' || id === 'EN18') return guard
    if (id === 'TE13' || id === 'TE19') return has('basic')
    if (tag('device', id)) return parts
    if (id === 'SC07' || id === 'SC16') return pay
    return true
  }
  const attack = ids.some((id) => tag('attack', id) && playable(id))
  return (
    !req ||
    req.split('+').every((key) => {
      switch (key) {
        case 'any':
          return true
        case 'twoClasses':
          return (
            new Set(
              ids.flatMap((id) =>
                (cardTable[id] || /^(KO|MU|MA|AR|HI|HO|ET|SO)\d\d$/.test(id)) && playable(id)
                  ? [id.slice(0, 2)]
                  : [],
              ),
            ).size >= 2
          )
        case 'guard':
          return guard
        case 'pay':
        case 'heat':
          return pay
        case 'attack':
          return attack
        case 'mod':
          return has('basic') && has('mod')
        case 'device':
          return parts && has('device')
        case 'cashGuard':
          return guard && has('cashGuard')
        case 'counter':
          return ids.some((id) => tag('counter', id) && (id !== 'TE08' || parts))
        case 'dodge':
          return ids.some((id) => tag('dodge', id) && (id !== 'PE13' || attack))
        case 'comeback':
          return attack && has('comeback')
        case 'blockCard':
          return blockCard
        case 'usePart':
          return ids.some((id) => tag(key, id) && (id !== 'TE05' || has('basic')))
        default:
          return has(key)
      }
    })
  )
}
export const supports04 = (s: Run04 | PageRun, req: string) => possible(idsOf(s.deck), req, s.hp)
export const triggerReady04 = (s: Run04, pair: string) => !!condition[pair] && supports04(s, condition[pair])

export function partner04(s: Run04 | PageRun) {
  const starter = s.starterId
  if (starter === 'TE05' && !supports04(s, 'basic')) return 'TE02'
  return builds04.find((b) => b.starter === starter)?.partner ?? ''
}

// The repeatable attack check ignores one-use effects. A five-card deck must
// keep an independent damage source after a purchase, edit or replacement.
export function normalDeck04(cards: RunCard[]) {
  const all = idsOf(cards)
  if (all.length < 5) return false
  // A single-use chair cannot be the only way to power a guard converter.
  const ids = all.filter(
    (id) =>
      ![
        'HI05',
        'HI14',
        'HI15',
        'HI20',
        'HO14',
        'HO20',
        'ET14',
        'SO14',
        'TE06',
        'TE08',
        'KO19',
        'KO20',
        'MU15',
        'MU20',
        'MA04',
        'AR14',
        'AR15',
        'AR20',
      ].includes(id) && !cardTable[id]?.baseOps?.some((op) => op[0] === 'exhaust'),
  )
  return ids.some((id) => {
    if (!tag('attack', id) || (payCost[id] && id !== 'SC05')) return false
    if (id === 'EN03' || id === 'EN18') return possible(ids, 'guard', 1)
    return true
  })
}

export function pool04(s: Run04 | PageRun, sub: Subject, deck = s.deck) {
  const ids = idsOf(deck)
  return s.unlockedCardIds.filter((id) => {
    const card = cardTable[id]
    return (
      card?.build.startsWith(sub) &&
      (!payCost[id] || id === 'SC05' || payCost[id] < s.hp) &&
      possible(ids, card.recommendWith, s.hp)
    )
  })
}

export function offer04(s: Run04, pair: string | undefined) {
  const history = s.rewards.filter((r) => (s.region === 1 ? r.period < 20 : r.period > 20))
  const ordinal = history.length + 1
  const previous = history.at(-1)?.cards ?? []
  const now = s.currentTeacher!,
    first = s.enrolled[0]
  const originals = new Set(
    s.deck.filter((c) => !c.temporary && !c.copiedFrom && c.type === 'subject').map((c) => c.id),
  )
  const ids = idsOf(s.deck)
  const trigger = pair ? condition[pair] : ''
  const choices: string[] = []
  const pathCount = (build: string) => [...originals].filter((id) => cardTable[id]?.build === build).length
  for (const [i, sub] of [now, now, first].entries()) {
    let options = pool04(s, sub).filter((id) => !choices.includes(id))
    if (!options.length) {
      choices.push('VOUCHER-' + i)
      continue
    }
    const prefer = (test: (id: string) => boolean) => {
      const good = options.filter(test)
      if (good.length) options = good
    }
    const starter = i === 0 && ordinal === 1
    if (starter) prefer((id) => id === partner04(s))
    if (i === 1 && ordinal === 1)
      prefer(
        (id) =>
          !cardTable[id].recommendWith && !['TE07', 'TE11', 'SC01', 'SC04', 'SC18', 'PE10'].includes(id),
      )
    if (i !== 1) prefer((id) => !originals.has(id))
    const need = trigger && !possible([...ids, ...choices], trigger, s.hp)
    const later = i === 1 && first !== now && pool04(s, first).some((id) => tag(trigger, id))
    if (!starter && need && !later) prefer((id) => tag(trigger, id))
    if (i !== 0 && !choices.some((id) => s.remainingPriority.includes(id))) {
      const fresh = s.remainingPriority.find((id) => options.includes(id))
      if (fresh) options = [fresh]
    }
    prefer((id) => !previous.includes(id))
    if (i === 0 && ordinal > 1) {
      const best = Math.max(...builds04.filter((b) => b.id.startsWith(sub)).map((b) => pathCount(b.id)))
      prefer((id) => pathCount(cardTable[id].build) === best)
    }
    if (i === 1) prefer((id) => cardTable[id].build !== cardTable[choices[0]]?.build)
    prefer((id) => !originals.has(id))
    choices.push(options[roll(s, 'reward04.' + ordinal, i, options.length)])
  }
  return choices
}

export function relicReady(s: Run04 | PageRun, id: string) {
  const relic = relics04.find((r) => r.id === id)
  if (!relic || !s.unlockedRelicIds.includes(id)) return false
  return supports04(s, relic.requires)
}
export function relicsFor04(s: Run04, count = 2) {
  const pool = s.unlockedRelicIds.filter((id) => !s.relics.includes(id) && relicReady(s, id))
  const taken: string[] = []
  for (let index = 0; index < count && pool.length; index++) {
    const fresh = index === 0 ? s.remainingPriority.find((id) => pool.includes(id)) : undefined
    const preferred = pool.filter(
      (id) => (relics04.find((r) => r.id === id)?.subject === '공통') === (index === 1),
    )
    const a = preferred.length ? preferred : pool
    const id = fresh ?? a[roll(s, 'relic04', index, a.length)]
    taken.push(id)
    pool.splice(pool.indexOf(id), 1)
  }
  return taken
}
