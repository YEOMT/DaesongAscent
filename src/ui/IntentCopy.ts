import { name094 } from '../content/wall094'
import { wallAction094 } from '../core/wall094'
import { cardName } from './catalog041'
import {
  currentIntent,
  actionName,
  runRuleset04,
  enemies,
  intentHelp,
  isCourseRuleset,
  plan,
  type CombatState,
  type Enemy,
} from '../core'
import { part, separate, speech, strike, type Line } from './Effects'
import type { IntentCounts } from '../core/visitors'

// Keep forecast, alternatives and actual contacts separate. All branches
// read public plan values. No private draw order enters the view model.
function result(hits: number[], block: number): Line {
  const list: Line = []
  if (hits.some((x) => x > 0)) list.push(strike(hits))
  else if (hits.length) list.push(part('guard', '피해 차단'))
  if (block) {
    if (list.length) list.push(' · ')
    list.push('자신에게 ', part('guard', '방어 ' + block))
  }
  return list
}
type Plan = ReturnType<typeof plan>
function condition(
  s: CombatState,
  e: Enemy,
  p: Plan,
  h: ReturnType<typeof intentHelp>,
  counts?: IntentCounts,
): Line {
  const course = isCourseRuleset(s.ruleset)
  const after = (next: Partial<Enemy>) => strike(plan(s, { ...e, ...next }).hits)
  const used = counts?.playedCount ?? s.played.length
  switch (p.move) {
    case 'charge': {
      if (!course) return [h.warning]
      const remaining = Math.max(0, (p.threshold ?? 0) - (p.progress ?? 0))
      return remaining && p.candidates.length > 1
        ? [
            '이번 턴에 체력을 ',
            part('hit', remaining + ' 더 깎으면'),
            ' ',
            strike(p.candidates[1].hits),
            '로 약화',
          ]
        : ['돌진이 약해졌다.']
    }
    case 'redLine':
      return e.marked ? ['표시된 카드를 남기면 다음 턴 ', part('control', '압수')] : ['압수할 카드가 없다.']
    case 'powder': {
      const draw = part('flow', '뽑기 −1')
      if (e.dust === 'cancelled') return [{ ...draw, cancelled: true }, ' 취소']
      if (e.dust === 'pending') return ['다음 턴 ', draw, ' · 먼저 쓰러뜨리면 취소']
      return s.enemies.some((x) => x.hp && x.intent === 'redLine' && x.marked)
        ? ['세 번째 카드에 다음 턴 ', draw, ' · ', part('control', '빨간 줄'), '을 세 번째로 내면 취소']
        : ['세 번째 카드를 내면 다음 턴 ', draw]
    }
    case 'example':
      return [part('guard', '방어로 막은 양'), course ? '을 최대 8까지 기록' : '을 기록']
    case 'switch':
      if (e.application) return [h.warning]
      return ['다른 이름의 공격마다 ', part('resource', '교사 비커 −1칸')]
    case 'preheat':
      return [part('resource', '교사 비커 +2칸')]
    case 'explosion':
      return [part('resource', '교사 비커 ' + (e.beaker ?? 0) + '칸'), ' 남음']
    case 'return':
      return !course
        ? ['첫 직접 공격으로 기록 반환']
        : e.revision === undefined
          ? [
              (p.threshold === 1 ? '첫 번째' : '두 번째') + ' 카드가 공격이면 ',
              part('resource', '기록 ' + (e.note ?? 0)),
              ' 반환',
            ]
          : [h.warning]
    case 'writing':
      return [
        part('resource', '기록 ' + (e.note ?? 0)),
        course ? (e.revision ? ' 반환 성공' : ' 반환 실패') : ' 남음',
      ]
    case 'weld':
      return ['지지대를 부수면 선생님에게 ', strike([p.standDamage ?? 8])]
    case 'spike':
      return ['전부 막거나 피하면 다음 착지 취소.']
    case 'drop':
      return ['남은 내구 ' + (e.durability ?? 0) + ' 반영']
    case 'crust':
      return e.block
        ? [part('guard', '양념 방어 ' + e.block), '를 깨면 ', after({ block: 0 }), '로 약화']
        : ['양념 방어가 깨졌다.']
    case 'dust':
    case 'simmer':
      return []
    case 'bookmark':
      return e.marked
        ? ['책갈피 카드를 쓰면 ', part('flow', '1장 뽑기'), ' · ', after({ marked: undefined }), '로 약화']
        : ['책갈피 해제']
    case 'pledge':
      return s.student.energy
        ? [part('flow', '정신력 1 이상'), '을 남기면 약해진다.']
        : ['정신력을 다 써서 강해졌다.']
    case 'rally': {
      const next = { ...s, student: { ...s.student, energy: 0 } }
      return s.student.energy
        ? [part('flow', '정신력'), '을 다 쓰면 ', strike(plan(next, e).hits)]
        : [part('flow', '정신력'), '을 다 썼다.']
    }
    case 'shred':
      return ['직접 맞힐 때마다 ', part('hit', '1타 감소'), ' · 최소 1타']
    case 'sweep':
      return ['남긴 손패 한 장당 ', part('hit', '피해 +3'), ' · 최대 ', strike([16])]
    case 'sting':
      return ['공격 카드 한 장당 ', part('hit', '1타 추가'), ' · 최대 5타']
    case 'mirror':
      return ['이번 턴 내가 준 가장 큰 ', part('hit', '한 타 피해'), '만큼 추가 · 최대 ', strike([24])]
    case 'meter':
      return ['이번 턴 쓴 ', part('flow', '정신력 1'), '당 ', part('hit', '피해 +4')]
    case 'speed':
      return ['지난 턴에 쓴 ', part('flow', '정신력 ' + (e.fare ?? 0)), ' 반영']
    case 'chalk':
    case 'cushion':
      return [
        used === 3 ? '한 장 더 내면 ' : '정확히 세 장을 쓰면 ',
        strike(plan(s, e, { playedCount: used === 3 ? 4 : 3 }).hits),
      ]
    default:
      return h.warning ? [h.warning] : []
  }
}
export function intentCopy(s: CombatState, e: Enemy, counts?: IntentCounts) {
  const p = plan(s, e, counts)
  const h = intentHelp(s, e, counts)
  const cancelled = p.cancelled || p.move === 'fall'
  const preparing = p.move === 'meter' || p.move === 'charge'
  let effects: Line
  if (cancelled) effects = [part('quiet', '공격 취소')]
  else if (preparing)
    effects = [
      '다음 ' + (p.move === 'meter' ? actionName(s.ruleset, 'speed') : '돌진') + ' · ',
      strike([p.next]),
    ]
  else if (p.hits.length || p.block) effects = result(p.hits, p.block)
  else effects = [h.effect]
  const cause = 'reason' in p ? p.reason : undefined
  const warning =
    cause === 'burn'
      ? [part('dot', '행동 전 화상으로 쓰러짐')]
      : cause === 'machine'
        ? [
            part(
              'hit',
              s.ruleset === runRuleset04
                ? cardName('TE12', s.ruleset) + '로 행동 전 쓰러짐'
                : '연필깎이로 행동 전 쓰러짐',
            ),
          ]
        : condition(s, e, p, h, counts)
  const name = name094(s.config.encounter, e.id) ?? enemies[e.id].name
  const label = [name, h.badge, h.action, speech(effects), speech(warning)].filter(Boolean).join(', ')
  return { p, h, effects, warning, label, cancelled, preparing }
}

export function following(s: CombatState, p: Plan): Line {
  const list = p.candidates
  if (!list.length) return []
  const variants = list.length > 3 ? [list[0], list.at(-1)!] : list
  const line: Line = ['다음 · ']
  let last
  for (const option of variants) {
    if (last) line.push(list.length > 3 ? ' ~ ' : ' / ')
    if (last !== option.move) line.push(actionName(s.ruleset, option.move) + ' ')
    last = option.move
    const view: Line = []
    if (option.hits.length) view.push(strike(option.hits))
    if (option.block) view.push(part('guard', '방어 ' + option.block))
    if (!view.length && ['fall', 'land', 'slide'].includes(option.move)) view.push('취소')
    if (view.length) line.push('(', ...(option.move === 'echo' ? ['조건부 '] : []), ...separate(view), ')')
  }
  return line
}

// 05 exposes only the confirmed action. In particular, never ask the legacy
// intent presenter to compute a follow-up or simulate a hovered hand card.
export function currentLabel(s: CombatState, e: Enemy) {
  const intent = currentIntent(s, e)
  const cut = intent.cancelled || e.intent === 'fall'
  const hits = cut ? [] : intent.hits.filter((n) => n > 0)
  const block = cut ? 0 : intent.block
  const attack = hits.length > 0
  const special: Record<string, [string, string]> = {
    dawn:
      e.id === 'principal'
        ? ['principal07', '방송 준비']
        : e.id === 'gradCamera'
          ? ['photo07', '충전']
          : e.id === 'gradBanner'
            ? ['ribbon07', '펼치기']
            : e.id === 'ethics'
              ? ['pledge07', '매듭']
              : e.id === 'homeEc'
                ? ['bento07', '재료 준비']
                : ['book06', '준비'],
    question: ['question06', '출제'],
    ...(s.exam09 ? { submit: ['question06', '제출'] as [string, string] } : {}),
    measure: e.id === 'ethics' ? ['pledge07', '매듭'] : ['question06', '기록'],
    prepare: e.id === 'homeEc' ? ['bento07', '재료 준비'] : ['question06', '준비'],
    festival: e.id === 'broom' ? ['pile06', '종이'] : ['charge', '준비'],
    '': ['paper06', '대기'],
    charge: ['charge', '준비'],
    meter: ['meter', '준비'],
    jump: ['momentum', '준비'],
    powder: ['dust', '약화'],
    redLine: ['redLine', '약화'],
    noise: ['noise', '약화'],
    assemble: ['device', '설치'],
    weld: ['parts', '조립'],
    edit: ['note', '기록'],
    rebind: ['guard', '방어'],
    echo: ['echo', '복제'],
  }
  const [icon, kind] =
    e.id === 'stand' ? ['device', '지지대'] : (special[e.intent ?? ''] ?? ['charge', '준비'])
  const striking =
    e.id === 'lastBell'
      ? 'bell07'
      : e.id === 'gradeHead'
        ? 'head07'
        : e.id === 'vice'
          ? 'vice07'
          : e.id === 'principal'
            ? 'principal07'
            : e.id === 'gradCamera'
              ? 'photo07'
              : e.id === 'gradBanner'
                ? 'ribbon07'
                : 'attack06'
  const action =
    e.intent === 'wall094'
      ? wallAction094(s, e)!.name
      : e.intent === 'read'
        ? '읽기'
        : !e.intent
          ? kind
          : e.intent === 'dawn' || e.intent === 'festival'
            ? attack || block || cut
              ? actionName(s.ruleset, e.intent)
              : kind
            : actionName(s.ruleset, e.intent)
  const typeLabel = cut ? '취소' : attack ? '공격' : block ? '방어' : kind
  const effect = separate([
    ...(attack ? [strike(hits)] : []),
    ...(block ? [part('guard', '방어 ' + block)] : []),
  ])
  const label = [
    typeLabel,
    action === typeLabel ? '' : action,
    speech(effect),
    e.subject && s.festival?.exam?.crossed.includes(e.subject) ? '취소선' : '',
  ]
    .filter(Boolean)
    .join(', ')
  return {
    label,
    action,
    typeLabel,
    effect,
    hits,
    block,
    heavy: !cut && attack && intent.heavy,
    cancelled: cut,
    icon: cut
      ? 'broken'
      : attack
        ? s.festival
          ? striking
          : 'blade'
        : block
          ? s.festival
            ? 'guard06'
            : 'guard'
          : icon,
  }
}
