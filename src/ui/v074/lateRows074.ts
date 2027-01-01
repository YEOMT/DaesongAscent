import { cardFace, type CombatState } from '../../core'
import type { Action07 } from '../../core/dawn07'
import { settlement06 } from '../../core/festival06'
import { cardUI } from '../catalog041'
import { fusionHand094 } from '../v09/fusion094'
import { part, separate, authored, type Part, type Line } from '../Effects'
import type { HandView041 } from '../live041'
import type { Face074 } from './projection074'

const flow = (text: string) => part('flow', text)
const resource = (text: string) => part('resource', text)
const hint = (text: string) => part('quiet', text)
const direct = (text: string): Part => ({ ...part('hit', text + ' 피해'), value074: 'hit' })
const guard = (text: string): Part => ({ ...part('guard', text), value074: 'guard' })
const mark = (p: Part): Part => ({ ...p, armed074: true })
const plus = (...values: (Part | undefined | false)[]) => separate(values.filter((x): x is Part => !!x))

/** The same underlying action supplies committed numbers and conditional clauses.
 * Keep mandatory outflows ahead of gains and secondary details. */
export function lateRows074(
  s: CombatState,
  uid: string,
  face: Face074,
  view: Omit<HandView041, 'rows'>,
  action: Action07,
  dest?: string,
): HandView041 {
  const { card, effects } = face
  const { id } = card
  const [, a, b, c] = card.ops[0]
  const f = s.festival,
    d = s.dawn
  const printed = cardUI[id]
  const hand =
    (s.lesson09?.v094 && fusionHand094(id)) || (s.cards[uid].upgrade && printed.plusHand) || printed.hand
  const target =
    card.kind === 'BY_MODE' && view.kind !== 'BY_MODE'
      ? view.target
      : card.target === 'self'
        ? '나'
        : card.target === 'card'
          ? '손패'
          : card.target === 'all'
            ? '적 전체'
            : card.target === 'one'
              ? '적 하나'
              : view.target
  const done = (one: Line, two: Line = [], badge?: string, context = ''): HandView041 => ({
    ...view,
    target,
    rows: [one, two].filter((row) => row.length),
    badge,
    context,
  })
  const both = !!action.hits?.length && !!action.all?.length
  const results = effects.map((e) =>
    e.icon === 'blade'
      ? direct((both ? '한 적 ' : '') + e.value)
      : e.icon === 'eruption'
        ? direct('전체 ' + e.value)
        : e.icon === 'guard'
          ? guard('방어 ' + e.value)
          : flow(e.caption ?? e.value),
  )
  const first = separate(results)
  const rule = (text: string) => done(first, [hint(text)])
  switch (id) {
    case 'KO01':
      return action.erase ? done(first, [resource('원고 지우기')]) : rule('원고 지워 절반 추가')
    case 'KO02':
      if (!action.erase) return rule('공격 원고 지우면 +' + b)
      break
    case 'KO05':
      if (!action.erase) return rule('방어 원고 지우면 +' + b)
      break
    case 'KO06':
      if (!action.erase) return rule('보관 원고 지우면 +' + b)
      break
    case 'KO12':
      if (!action.erase) return rule('원고 지워 방어 최대 ' + b)
      break
    case 'KO13':
      if (!action.erase) return rule('원고 지워 첫 타 +' + b + '까지')
      break
    case 'KO14':
      if (!action.erase) return rule('보관 원고 지워 +' + b + '까지')
      break
    case 'KO16':
      if (!action.erase) return rule('공격 원고 지워 빈틈 1')
      break
    case 'KO20':
      if (!action.erase) return rule('원고 지워 +' + b + '까지')
      break
    case 'KO17':
      return done(first, [resource('원고 지우기')])
    case 'KO19':
      if (!s.advanced?.manuscript) return rule('원고 있으면 공격도 가능')
      if (view.kind === 'BY_MODE') {
        const attack = cardFace(s, uid, undefined, undefined, 'convert')
        if (!attack.locked || attack.locked === 'ENERGY')
          return done(['나 ', results[0]], ['적 ', direct(attack.effects[0].value)], '원고 지우기')
      }
      break
    case 'MU01':
      return action.all
        ? done([results[0]], ['이어서 ', mark(results[1])])
        : rule('셋째면 전체 ' + b + ' 피해')
    case 'MA01':
      return done(first, [
        f!.length ? resource('수열 ' + f!.length + '칸 결산') : hint('결산 · 수열 칸당 +' + b),
      ])
    case 'MA02':
      return action.hits ? done([results[1]], [mark(results[0])]) : rule('직전 기본 비용 2면 ' + b + ' 피해')
    case 'MA_AR':
      return action.block
        ? done([results[0]], [results[1]])
        : rule('직전 비용 1이면 +' + b + ' · 방어면 ' + c)
    case 'AR12':
    case 'AR20':
      if (!action.active) return rule('빨강 +' + b + ' · 파랑 방어 ' + c + ' · 노랑 ' + card.ops[0][4] + '장')
      break
    case 'AR03':
      return action.active
        ? done(first, [mark(resource('파랑 +' + b + ' 포함'))])
        : rule('파랑이면 방어 +' + b)
    case 'HI04': {
      const bonus = action.hits![0] - a
      return bonus ? done(first, [mark(resource('연표 +' + bonus + ' 포함'))]) : rule('연표로 최대 +' + b)
    }
    case 'HI05':
      if (!action.spend)
        return done([part('dot', '독 최대 ' + a + ' 제거')], [hint('지운 독의 ' + b + '배 피해')])
      break
    case 'HI13':
    case 'HI20': {
      const raw = face.result074
      const paid = action.individual?.map((x) => x.spend) ?? []
      const variable = paid.length > 1
      const out = id === 'HI13' ? '전체 연표 합 · 최대 ' + b : '적별 독 최대 ' + b + ' 소모'
      if (variable)
        return done(
          id === 'HI13' ? first : [hint('전체 ' + a + ' + 독당 ' + c + ' 피해')],
          [hint(out)],
          undefined,
          raw?.detail,
        )
      if (id === 'HI20')
        return done(first.length ? first : [hint('전체 ' + a + ' 피해')], [
          paid[0] ? resource('독 ' + paid[0] + ' 소모') : hint(out),
        ])
      return done(first, [hint('연표 합 · 최대 ' + b)])
    }
    case 'HI08':
    case 'HI17':
      if (!action.active)
        return done(
          [part('dot', '독 +' + action.poison)],
          [hint(id === 'HI08' ? '이미 독이면 1장 뽑기' : '이미 독이면 빈틈 1')],
        )
      break
    case 'HI10':
    case 'HI12':
      if (!action.spend) return rule('독 ' + b + '까지 제거 · 당 ' + (id === 'HI10' ? '방어 ' : '피해 ') + c)
      break
    case 'HI15':
      return done([part('dot', '전체 독 +' + a)])
    case 'HO04':
    case 'HO15':
      if (!action.lunch) return rule(d!.refund ? '이번 턴 환급함' : '도시락 1로 정신력 +1')
      break
    case 'HO05':
      if (!action.lunch) return rule('도시락 전부 · 칸당 방어 ' + b)
      break
    case 'HO09':
    case 'HO14':
      if (!action.lunch) return rule('도시락 전부 · 칸당 +' + b)
      break
    case 'HO13':
      if (!action.lunch) return rule('도시락 전부 · 칸당 +1타')
      break
    case 'HO03':
      return done(
        separate(results.filter((p) => p.value074)),
        [flow('1장 뽑고 1장 버리기')],
        action.lunch ? '도시락 1 소모' : undefined,
      )
    case 'HO19':
      return done([flow('2장까지 버리고 뽑기')], [hint('버린 장당 방어 ' + a)])
    case 'HO20':
      return done(first, [flow('3장까지 버리고 뽑기 · 장당 +' + b)])
    case 'HO06':
    case 'SO07':
      return done(
        [flow('1장 버리고 ' + action.draw + '장 뽑기')],
        plus(
          id === 'HO06' ? d!.lunch < 2 && resource('도시락 +1') : d!.trade < 2 && resource('교역권 +1'),
          !!a && guard('방어 ' + a),
        ),
      )
    case 'HO11':
      return done([flow('2장 뽑고 1장 버리기')], [hint('버린 비용 2부터 방어 ' + a)])
    case 'SO08':
      return done(first, [d?.trade ? resource('교역권 1로 타 과목 −2') : hint('교역권 있으면 2 할인')])
    case 'ET01':
      return d?.promise
        ? done(first)
        : done(
            [...first, ' · ', part('control', '이후 1장까지')],
            ['지키면 ', ...plus(d!.trust < 3 && resource('신뢰 1'), flow('다음 턴 +1장'))],
          )
    case 'ET02':
    case 'ET03':
    case 'ET08':
    case 'ET11':
    case 'ET12':
    case 'ET20': {
      if (d?.promise) return done(first)
      const condition: Record<string, string> = {
        ET02: '체력 지불 없이 방어',
        ET03: '이후 공격 없이',
        ET08: '정신력 1 남기기',
        ET11: '이후 역할 2종',
        ET12: '이후 멈추기',
        ET20: '이후 딱 1장',
      }
      return done([...first, ' · ', part('control', condition[id])], authored(hand[1]))
    }
    case 'SO05':
      if (!action.active) return rule('직전 타 과목이면 방어 +' + b)
      break
    case 'SO09':
      return rule('적마다 방어 ' + b + '까지 이전')
    case 'SO11':
      if (!action.active) return rule('직전 타 과목이면 다음 +1장')
      break
    case 'SO19':
      if (!action.trade) return rule('교역권 전부 · 장당 +1장')
      break
    case 'SO02':
      return action.active ? done(first) : rule('직전이 타 과목이면 1장 뽑기')
  }
  if (both) return done([results[0]], ['이어서 ', mark(results[1])])
  const others = face.result074?.others
  const costs: Part[] = []
  for (const [name, n] of [
    ['도시락', action.lunch],
    ['독', action.spend],
    ['교역권', action.trade],
    ['신뢰', action.trust],
    ['열', action.heat],
    ['부품', action.parts],
    ['기세', action.spendMomentum],
  ] as const) {
    if (n) costs.push(resource(name + ' ' + n + ' 소모'))
  }
  if (action.erase) costs.push(resource('원고 지우기'))
  const extra: Part[] = []
  if (others) extra.push(direct('다른 적 ' + others))
  if (action.poison)
    extra.push(
      part(
        'dot',
        (card.target === 'all' ? '전체 ' : '') + (s.lesson09?.v094 ? '쇠퇴 +' : '독 +') + action.poison,
      ),
    )
  if (action.poisonOthers) extra.push(part('dot', '다른 적 독 +' + action.poisonOthers))
  if (action.killPoison) extra.push(part('dot', '처치 시 다른 적 독 +' + action.killPoison))
  if (action.burn) extra.push(part('dot', '전체 화상 ' + action.burn + ' · 2턴'))
  if (action.openingOthers && s.enemies.filter((e) => e.hp).length > 1)
    extra.push(part('debuff', '다른 적 빈틈 +1'))
  if (action.opening && s.enemies.find((e) => e.instanceId === dest)?.id !== 'stand')
    extra.push(part('debuff', '빈틈 1'))
  if (action.transfer)
    extra.push(resource((card.target === 'all' ? '적별 ' : '') + '방어 최대 ' + action.transfer + ' 이전'))
  if (action.destroy) extra.push(part('debuff', '적 방어 −' + action.destroy))
  if (action.keep) extra.push(flow('1장 남기기'))
  if (action.choice === 'MA16') extra.push(flow('1장 버리기'))
  if (action.choice === 'MA09') extra.push(flow('한 장 비용 −1'))
  if (action.choice === 'AR07') extra.push(flow('밑색 선택'))
  if (settlement06(id))
    extra.push(
      f!.length
        ? resource('수열 ' + f!.length + '칸 결산')
        : hint(
            '결산 · ' +
              (
                {
                  MA10: '칸당 방어 +' + b,
                  MA14: '칸당 +' + b,
                  MA_TE: '칸당 부품 +1',
                  MA_PE: '칸당 +' + b,
                  MA_MU: '칸당 +' + b,
                  HI_MA: s.lesson09?.v094 ? '칸당 쇠퇴 +1' : '칸당 독 +1',
                  ET_MA: '2칸부터 신뢰 1로 +' + c,
                  SO_MA: '2칸당 교역권 1로 +' + b,
                } as Record<string, string>
              )[id],
          ),
    )
  if (action.store) extra.push(resource('남는 정신력 1 보관'))
  if (action.refund) extra.push(flow('정신력 +1'))
  if (action.reserveLunch) extra.push(resource('다음 턴 도시락 +' + action.reserveLunch))
  if (action.nextEnergy) extra.push(flow('다음 턴 정신력 +' + action.nextEnergy))
  if (action.nextDraw) extra.push(flow('다음 턴 +' + action.nextDraw + '장'))
  if (action.market) extra.push(flow('전환 시 1장 · 방어 ' + action.market))
  if (action.stop) extra.push(s.lesson09?.v094 ? guard('멈추면 다음 방어 6') : flow('멈추면 정신력 +1'))
  if (action.momentum) extra.push(resource('기세 +' + action.momentum))
  if (action.addParts) extra.push(resource('부품 +' + action.addParts))
  if (action.dodge) extra.push(part('guard', '회피 ' + action.dodge))
  if (action.reduce) extra.push(part('guard', '첫 타 −' + action.reduce))
  if (action.delay) extra.push(part('guard', '다음 턴 방어 ' + action.delay))
  if (action.discount)
    extra.push(flow((s.lesson09?.v094 ? '다음 고정 비용 −' : '다음 비용 −') + action.discount))
  if (action.discountCount) extra.push(flow('고비용 ' + action.discountCount + '장 −1'))
  if (action.ticket)
    extra.push(
      flow(
        action.ticket === 'MA03'
          ? '다음 비용 2 카드 −1'
          : action.ticket === 'MA17'
            ? '다음 비용 2 이상 −1'
            : '다음 비용 3 이상 −2',
      ),
    )
  if (action.nextColor) extra.push(resource('다음 턴 밑색 유지'))
  if (action.preserve) extra.push(resource('밑색 ' + action.preserve + '장 유지'))
  const counter = action.counterHit || action.counterGuard || action.fullCounter || action.counter
  if (counter) extra.push(part('hit', '완전 방어 시 반격 ' + counter))
  if (action.musicBox) extra.push(part('hit', '다음 턴 ' + action.musicBox + '×2 피해'))
  if (action.bonus) extra.push(part('hit', '첫 타 +' + action.bonus))
  if (action.rest) {
    const rest = action.rest
    extra.push(
      flow(
        '두 장에서 멈추면 ' +
          (rest.energy
            ? '정신력 +' + rest.energy
            : rest.draw
              ? '손패 +' + rest.draw
              : rest.block
                ? '방어 ' + rest.block
                : '첫 타 회피'),
      ),
    )
  }
  if (d) {
    const issue = Math.min(2 - d.trade + (action.trade ?? 0), action.issue ?? 0)
    const fill = Math.min((s.lesson09?.v094 ? 3 : 2) - d.lunch, action.fill ?? 0)
    const trust = Math.min(3 - d.trust, action.reward ?? 0)
    if (issue) extra.push(resource('교역권 +' + issue))
    if (fill) extra.push(resource(s.lesson09?.v094 ? '정신력 ' + fill + ' 보관' : '도시락 +' + fill))
    if (trust) extra.push(resource('신뢰 +' + trust))
  }
  const line = action.edit ?? (!s.advanced?.manuscript?.saved || action.erase ? action.write : undefined)
  if (line && (id.includes('KO') || !results.length))
    extra.push(
      resource(
        (line.kind === 'BLOCK' ? '방어 ' : '공격 ') + line.value + ' 원고' + (line.saved ? ' 보관' : ''),
      ),
    )
  if (!extra.length && !costs.length && results.length <= 1 && hand[1] && action.active !== true) {
    const text = authored(hand[1])
      .map((p) => (typeof p === 'string' ? p : p.text))
      .join('')
    // A dormant rule is neutral copy. It cannot light up as current damage.
    const silent = ['MA03', 'MA17', 'AR07', 'KO07', 'KO08', 'KO04', 'KO09', 'HO02', 'HO12', 'SO01', 'SO12']
    if (!silent.includes(id) && text !== '소멸') extra.push(hint(text))
  }
  if (!first.length && !extra.length && !costs.length)
    return done(authored(hand[0]), hand[1] ? authored(hand[1]) : [])
  if (results.length === 3 && costs.length && !extra.length)
    return done([results[0]], separate(results.slice(1)), costs.map((x) => x.text).join(' · '))
  const main = first.length ? first : extra.length ? [extra.shift()!] : [costs.shift()!]
  const badge = costs.length && extra.length ? costs.map((n) => n.text).join(' · ') : undefined
  const notes = badge ? extra : [...costs, ...extra]
  if (!notes.length && results.length === 2) return done([results[0]], [results[1]], badge)
  return done(
    main,
    separate(notes.slice(0, 2)),
    badge,
    notes
      .slice(2)
      .map((x) => x.text)
      .join(' · '),
  )
}
