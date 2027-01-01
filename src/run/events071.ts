import { relics094 } from '../content/relics094'
import { relicRoll094 } from './weights094'
import { relics093 } from '../content/relics093'
import { relics092 } from '../content/relics092'
import { is091 } from './types'
import { relics091 } from '../content/relics091'
import scenes from '../data071/event-scenes.json'
import outcomes from '../data071/event-outcomes.json'
import rules from '../data071/event-rules.json'
import special from '../data071/relics071.json'
import { cards } from '../core'
import { relics07 } from '../content/catalog07'
import { reachable05, roll05 } from './map05'
import { availableCards05, relicPool05 } from './pool05'
import { expose } from './profile'
import { mayRemove, mayUpgrade } from './project'
import { tier092 } from './reward06'
import { addCard } from './term'
import type { SchoolAction } from './school'
import { is08 } from './types'
import type { EventId071, SceneId, Room05, RunStory } from './types'

type Choice = 'A' | 'B'
type Op = (string | number)[]
type Row = { weight: number; when?: string; ops: Op[]; after: string }
type Groups = Record<'due' | 'hidden' | 'start' | 'plain', SceneId[]>
const ids = Object.keys(scenes) as EventId071[]
export const isStory071 = (id: string): id is EventId071 => Object.hasOwn(scenes, id)
export function publicScene071(s: RunStory) {
  const id = s.room?.eventId
  if (!id || !isStory071(id) || s.phase !== 'SCHOOL' || s.room?.kind !== 'event' || s.room.step !== 'choose')
    return null
  const { title, line, options } = scenes[id]
  return { id, title, line, options: structuredClone(options) }
}
const roll = (s: RunStory, stream: string, index = 0, max = 100) =>
  roll05(s, '071/' + s.visitId + '/' + stream, index, max)
const replacements094: Partial<Record<EventId071, Op>> = {
  E66: ['block', 5],
  E71: ['hand', 1],
  E72: ['block', 12],
  E82: ['block', 6],
  E85: ['block', 7],
  E86: ['hand', 1],
  E88: ['hand', 1],
  E91: ['hand', 1],
  E96: ['block', 8],
}
export function rows071(s: RunStory, id: EventId071, choice: Choice): Row[] {
  const old: Row[] = outcomes[id][choice]
  if (s.ruleset !== 'run-0.9.4') return old
  if (id === 'E61')
    return choice === 'A'
      ? [
          { ...old[0], weight: 40 },
          { weight: 35, ops: [], after: '사촌도 맨 뒤였다.' },
          { ...old[1], weight: 25 },
        ]
      : [{ ...old[0], ops: [['hp', 3]] }]
  if (id === 'E78' && choice === 'B') return [{ weight: 100, ops: [], after: '그림을 접었다.' }]
  return old.map((row) => ({
    ...row,
    ops: row.ops.flatMap((op) =>
      op[0] !== 'focus' ? [op] : replacements094[id] ? [replacements094[id]!] : [],
    ),
  }))
}
function matches(row: Row, s: RunStory, canFight: boolean) {
  if (!row.when) return true
  const key = row.when.replace(/^!/, '')
  const on = key === 'canFight' ? canFight : !!s.thread?.flags.includes(key)
  return on !== row.when.startsWith('!')
}

function targets(s: RunStory, [op, scope]: Op) {
  return s.deck.filter((c) => {
    if (scope === 'basic' && c.type !== 'basic') return false
    if (
      scope === 'subject' &&
      (c.type !== 'subject' || c.temporary || c.copiedFrom || !c.subject || !s.enrolled.includes(c.subject))
    )
      return false
    return op === 'upgrade'
      ? mayUpgrade(s, c.uid)
      : op === 'remove'
        ? mayRemove(s, c.uid)
        : op === 'copy' && scope === 'subject'
  })
}
function openingFits(s: RunStory, change: number) {
  const slots = 5 + (s.pendingEffects.hand ?? 0) + change
  const forced = new Set([s.reservedUid, s.companionUid, s.eventUid, ...s.reservedUids].filter(Boolean))
  const pollution = Number(s.deck.some((c) => ['MED', 'CRAMP'].includes(c.id)))
  return slots <= 9 && slots >= Math.max(1, Math.max(forced.size, Number(!!s.bossUid)) + pollution)
}
// Legacy scenes can follow a new scene before another fight. Check their
// largest possible reservation as well, without changing older rulesets.
function legacyFits071(s: RunStory, id: SceneId) {
  const block = ({ E06: 8, E10: 5, E36: 6, E56: 8 } as Record<string, number>)[id] ?? 0
  const focus =
    s.ruleset === 'run-0.9.4' ? 0 : (({ E14: 1, E36: 1, E37: 2 } as Record<string, number>)[id] ?? 0)
  if (
    (block && (s.pendingEffects.block ?? 0) + block > 24) ||
    (focus && (s.pendingEffects.energy ?? 0) + focus > (is08(s) ? Math.min(3, 8 - s.unlock08.energy) : 3))
  )
    return false
  if (['E01', 'E14', 'E32'].includes(id) && !s.deck.some((c) => c.id === 'MED' || c.id === 'CRAMP')) {
    const regular = new Set([s.reservedUid, s.companionUid, s.eventUid, ...s.reservedUids].filter(Boolean))
    if (Math.max(regular.size, Number(!!s.bossUid)) + 1 > 5 + (s.pendingEffects.hand ?? 0)) return false
  }
  if (
    (id === 'E08' || id === 'E36') &&
    s.deck.some((c) => c.id === 'MED' || c.id === 'CRAMP') &&
    (s.pendingEffects.hand ?? 0) < -3
  )
    return false
  return true
}
function cardPool(s: RunStory, grade: string) {
  return availableCards05(s).filter((id) => tier092(s, id) === grade)
}
function award(s: RunStory, grade: string) {
  const pool = cardPool(s, grade).sort()
  if (!pool.length) return []
  const firstSubject = s.major ?? s.currentTeacher
  const preferred = pool.filter((id) => id.startsWith(firstSubject!))
  const pick = (list: string[], i: number) => list[roll(s, 'award', i, list.length)]
  const first = pick(preferred.length ? preferred : pool, 0)
  if (pool.length === 1) return [first]
  const other = pool.filter((id) => id.slice(0, 2) !== first.slice(0, 2))
  return [first, pick(other.length ? other : pool.filter((id) => id !== first), 1)]
}
function possible(s: RunStory, [op, v]: Op, canFight: boolean) {
  const n = Number(v)
  switch (op) {
    case 'hp':
      return n < 0 ? s.hp + n >= 1 : s.hp < 80
    case 'won':
      return n < 0 ? s.won + n >= 0 : reachable05(s, 'shop')
    case 'focus':
      return (s.pendingEffects.energy ?? 0) + n <= (is08(s) ? Math.min(3, 8 - s.unlock08.energy) : 3)
    case 'block':
      return (s.pendingEffects.block ?? 0) + n <= 24
    case 'hand':
      return openingFits(s, n)
    case 'copy':
    case 'upgrade':
    case 'remove':
      return targets(s, [op, v]).length > 0
    case 'card':
      return cardPool(s, String(v)).length > 0
    case 'relic':
      return v === 'normal'
        ? relicPool05(s).length > 0
        : special.some((r) => r.id === v && !s.relics.includes(r.id))
    case 'fight':
      return canFight && v === 'milk' && !s.relics.includes('R49') && cardPool(s, '희귀').length > 0
    case 'mark':
    case 'next':
    case 'blank':
      return true
    default:
      return false
  }
}

export function candidates071(s: RunStory, canFight: boolean, legacy: SceneId[] = []): Groups {
  const g: Groups = { due: [], hidden: [], start: [], plain: [] }
  if (s.floor >= 97 || s.room) return g
  g.plain = [
    ...new Set(legacy.filter((id) => !isStory071(id) && !s.seenEvents.includes(id) && legacyFits071(s, id))),
  ]
  const gates: Record<string, boolean> = {
    broke: s.won <= 300,
    tape: s.enrolled.includes('MU') || s.madePairs.length > 0,
    hungry: s.hp * 3 <= 80,
    late: s.lastWinTurn > 0 && s.lastWinTurn <= 2,
  }
  for (const id of ids) {
    const rule = rules.stories[id]
    if (is08(s) && id === 'E83' && !cardPool(s, '희귀').length) continue
    if (s.seenEvents.includes(id) || !rule.stages.includes(s.stage)) continue
    if ('gate' in rule && (s.hidden || !gates[rule.gate])) continue
    if (rule.kind === 'start' && s.started) continue
    if (
      rule.kind === 'follow' &&
      (!s.thread ||
        s.thread.next !== id ||
        s.thread.stage >= s.stage ||
        !('chain' in rule) ||
        s.thread.chain !== rule.chain)
    )
      continue
    const valid = (['A', 'B'] as const).every((choice) => {
      const live = rows071(s, id, choice).filter((row) => matches(row, s, canFight))
      return live.length > 0 && live.every((row) => row.ops.every((op) => possible(s, op, canFight)))
    })
    if (valid)
      g[
        rule.kind === 'follow'
          ? 'due'
          : rule.kind === 'hidden'
            ? 'hidden'
            : rule.kind === 'start'
              ? 'start'
              : 'plain'
      ].push(id)
  }
  for (const list of Object.values(g)) list.sort()
  return g
}
export function choose071(g: Groups, hidden: number, start: number, index: number) {
  if ([hidden, start].some((n) => !Number.isInteger(n) || n < 0 || n >= 100))
    throw Error('사건 추첨 범위 오류')
  const list = g.due.length
    ? g.due
    : g.hidden.length && hidden < rules.hiddenChance
      ? g.hidden
      : g.start.length && start < rules.startChance
        ? g.start
        : g.plain
  if (!list.length) return null
  if (!Number.isInteger(index) || index < 0 || index >= 10000) throw Error('사건 후보 범위 오류')
  return list[Math.floor((index * list.length) / 10000)]
}
export function prospective071(s: RunStory, canFight: boolean, legacy: SceneId[]) {
  return choose071(
    candidates071(s, canFight, legacy),
    roll(s, 'hidden'),
    roll(s, 'start'),
    roll(s, 'scene', 0, 10000),
  )
}
export function expire071(s: RunStory) {
  if (!s.room && s.thread && s.stage > Math.max(...rules.stories[s.thread.next].stages)) s.thread = null
}
export function arrive071(s: RunStory, r: Room05, id: EventId071, canFight: boolean) {
  if (
    !s.visitId ||
    s.visitId !== r.visitId ||
    s.room ||
    !Object.values(candidates071(s, canFight)).flat().includes(id)
  )
    throw Error('유효하지 않은 사건 방문입니다.')
  const rule = rules.stories[id]
  r.eventId = id
  r.canFight = canFight
  r.flags = 'chain' in rule ? [...(s.thread?.flags ?? [])] : []
  s.seenEvents.push(id)
  if (rule.kind === 'start') s.started = true
  if (rule.kind === 'hidden') s.hidden = true
}
function remember(s: RunStory, r: Room05, id: EventId071, ops: Op[]) {
  const rule = rules.stories[id]
  if (!('chain' in rule)) return
  const next = ops.find(([k]) => k === 'next')?.[1]
  const flags = [...(s.thread?.flags ?? []), ...ops.filter(([k]) => k === 'mark').map(([, v]) => String(v))]
  r.flags = [...flags]
  s.thread =
    typeof next === 'string' && isStory071(next) ? { chain: rule.chain, stage: s.stage, next, flags } : null
}
const delta = (n: number) => (n > 0 ? '+' : '−') + Math.abs(n)
function issueRelic(s: RunStory, r: Room05, id: string) {
  if (s.relics.includes(id)) throw Error('이미 받은 사건 유물입니다.')
  s.relics = [...s.relics, id]
  expose(s, [id])
  r.relic = id
  r.gain ??= {}
  r.gain.relic = id
  return is091(s)
    ? (s.ruleset === 'run-0.9.4'
        ? relics094
        : s.ruleset === 'run-0.9.3'
          ? relics093
          : s.ruleset === 'run-0.9.2'
            ? relics092
            : relics091)[id].name
    : (special.find((x) => x.id === id)?.displayName ?? relics07[id].name)
}
function receipt(s: RunStory, r: Room05, id: EventId071, step: string) {
  const key = [s.runId, r.visitId, id, step].join('/')
  if (r.receipts.includes(key)) throw Error('이미 처리한 사건입니다.')
  r.receipts.push(key)
}
function history(s: RunStory, r: Room05, id: EventId071) {
  const row = {
    id,
    choice: r.choice!,
    outcomeId: r.outcomeId!,
    line: r.line!,
    result: r.result ?? '',
    visitId: r.visitId,
  }
  const entries = s.eventHistory
  s.eventHistory = entries.some((e) => e.visitId === r.visitId)
    ? entries.map((e) => (e.visitId === r.visitId ? row : e))
    : [...entries, row]
}

function settle(s: RunStory, r: Room05, id: EventId071, row: Row, uid?: string): 'stay' | 'fight' | false {
  if (r.paid !== false || !row.ops.every((op) => possible(s, op, !!r.canFight))) return false
  const items: string[] = []
  const gain: NonNullable<Room05['gain']> = {}
  // Use the pool that was legal when the action was chosen. A simultaneous
  // HP cost must not invalidate the last candidate during settlement.
  const normalPool = row.ops.some(([k, v]) => k === 'relic' && v === 'normal') ? relicPool05(s).sort() : []
  r.gain = gain
  r.line = row.after
  r.step = 'receipt'
  for (const op of row.ops) {
    const [key, v] = op
    const n = Number(v)
    switch (key) {
      case 'hp': {
        gain.hp = Math.min(80 - s.hp, n)
        s.hp += gain.hp
        items.push('체력 ' + delta(gain.hp))
        break
      }
      case 'won': {
        gain.won = n
        s.won += n
        items.push(delta(n) + '원')
        break
      }
      case 'focus':
      case 'hand':
      case 'block': {
        const name = key === 'focus' ? 'energy' : key
        s.pendingEffects[name] = (s.pendingEffects[name] ?? 0) + n
        gain[key] = n
        items.push({ focus: '정신력', hand: '첫 손', block: '방어' }[key] + ' ' + delta(n))
        break
      }
      case 'upgrade':
      case 'copy':
      case 'remove': {
        const c = targets(s, op).find((c) => c.uid === uid && r.targets.includes(c.uid))
        if (!c) return false
        r.targetUid = c.uid
        if (key === 'upgrade') c.upgrade = 1
        if (key === 'remove') s.deck = s.deck.filter((x) => x.uid !== c.uid)
        if (key === 'copy') addCard(s, c.id, id, c.upgrade, { copiedFrom: c.uid })
        gain.item =
          cards[c.id].name +
          (key === 'copy' && c.upgrade ? ' +' : '') +
          ' ' +
          { upgrade: '강화', remove: '제거', copy: '복사' }[key]
        items.push(gain.item)
        break
      }
      case 'blank':
        addCard(s, 'BLANK', id, 0, { groupId: r.visitId })
        gain.item = cards.BLANK.name + ' 1장'
        items.push(gain.item)
        break
      case 'relic': {
        const pool = v === 'normal' ? normalPool : [String(v)]
        items.push(
          issueRelic(
            s,
            r,
            s.ruleset === 'run-0.9.4' && v === 'normal'
              ? relicRoll094(
                  pool,
                  (id) => id,
                  (n) => roll(s, 'award', 0, n),
                )
              : pool[roll(s, 'award', 0, pool.length)],
          ),
        )
        break
      }
      case 'card':
        r.stock = award(s, String(v))
        r.step = 'award'
        expose(s, r.stock)
        break
      case 'fight':
        if (id !== 'E83' || r.choice !== 'B' || !r.canFight) return false
        r.stock = award(s, '희귀')
        r.step = 'award'
        break
    }
  }
  remember(s, r, id, row.ops)
  const fight = row.ops.some(([k]) => k === 'fight')
  receipt(s, r, id, fight ? 'entry' : 'choice')
  r.paid = r.step === 'receipt'
  r.result = items.join(' · ')
  history(s, r, id)
  return fight ? 'fight' : 'stay'
}

export function milkVictory071(s: RunStory) {
  // Combat transitions copy the run shallowly. Keep the submitted state immutable.
  const r = structuredClone(s.room)
  const origin = s.battle?.runConfig
  if (
    !r ||
    r.eventId !== 'E83' ||
    r.choice !== 'B' ||
    !r.canFight ||
    r.paid ||
    origin?.sourceEvent !== 'E83' ||
    origin.visitId !== r.visitId ||
    s.visitId !== r.visitId ||
    !r.stock.length ||
    r.stock.join('/') !== origin.rewardIds?.join('/')
  )
    throw Error('우유전의 방문 정보가 다릅니다.')
  receipt(s, r, 'E83', 'victory')
  r.result = issueRelic(s, r, 'R49')
  expose(s, r.stock)
  r.step = 'award'
  history(s, r, 'E83')
  s.room = r
  s.phase = 'SCHOOL'
  s.battle = null
}

export function storyStep071(
  s: RunStory,
  r: Room05,
  id: EventId071,
  a: SchoolAction,
): 'done' | 'stay' | 'fight' | false {
  const only = (arg?: string) =>
    Object.keys(a).every(
      (k) => k === arg || ['action', 'kind', 'visitId', 'runId', 'rev', 'phase'].includes(k),
    )
  if (r.step === 'receipt') return r.paid && a.action === 'LEAVE' && only() ? 'done' : false
  if (r.step === 'award') {
    if (r.paid !== false || !r.stock.length) return false
    const decline = a.action === 'LEAVE' && only()
    if (!decline) {
      if (a.action !== 'AWARD' || !only('id') || !a.id || !r.stock.includes(a.id)) return false
      addCard(s, a.id, id)
      r.gain = { ...r.gain, card: a.id }
    }
    receipt(s, r, id, 'award')
    r.result = [r.result, decline ? '카드 거절' : cards[a.id!].name + ' 1장'].filter(Boolean).join(' · ')
    r.paid = true
    r.step = 'receipt'
    history(s, r, id)
    return 'stay'
  }
  if (r.step === 'target') {
    if (
      a.action !== 'TARGET' ||
      !only('uid') ||
      !a.uid ||
      !r.targets.includes(a.uid) ||
      r.outcomeId === undefined ||
      (r.choice !== 'A' && r.choice !== 'B')
    )
      return false
    const row = rows071(s, id, r.choice)[r.outcomeId]
    return !!row && settle(s, r, id, row, a.uid)
  }
  if (r.step !== 'choose' || r.choice || !only()) return false
  if (a.action === 'LEAVE') {
    remember(s, r, id, [])
    return 'done'
  }
  if (a.action !== 'A' && a.action !== 'B') return false
  const options = rows071(s, id, a.action)
  if (options.reduce((total, row) => total + (matches(row, s, !!r.canFight) ? row.weight : 0), 0) !== 100)
    throw Error('사건 분기 합계가 올바르지 않습니다.')
  r.drawSeed = roll(s, 'branch/' + a.action)
  let remaining = r.drawSeed
  r.outcomeId = options.findIndex((row) => matches(row, s, !!r.canFight) && (remaining -= row.weight) < 0)
  const row = options[r.outcomeId]
  if (!row) return false
  r.choice = a.action
  r.paid = false
  r.line = row.after
  const target = row.ops.find(([k]) => k === 'upgrade' || k === 'remove' || k === 'copy')
  if (target) {
    r.targets = targets(s, target).map((c) => c.uid)
    if (!r.targets.length) return false
    r.task = target[0] === 'upgrade' ? 'UPGRADE' : target[0] === 'remove' ? 'REMOVE' : 'COPY'
    if (r.task === 'UPGRADE' && r.targets.length === 1) return settle(s, r, id, row, r.targets[0])
    r.step = 'target'
    return 'stay'
  }
  return settle(s, r, id, row)
}
