import { Fragment } from 'react'
import {
  effectiveCard,
  subjectCatalog,
  runRuleset04,
  isCourseRuleset,
  runRulesetC,
  type Card,
  type FaceEffect,
  type CombatState,
} from '../core'
import { Effect, Rich, part, type Part, type Tone, type Line, separate, tone } from './Effects'
import guides from '../../docs/brief/v0.3/data/cards.json'
import advanced from '../../docs/brief/v0.3/data/advanced.json'

type Amount = Part & { before: string; amount: number; after: string }
type Row = (string | Part | Amount)[]
const unit = (tone: Tone, before: string, amount: number, after = ''): Amount => ({
  tone,
  before,
  amount,
  after,
  text: before + amount + after,
})
const guard = (n: number) => unit('guard', '방어 ', n)
const hit = (n: number) => unit('hit', '', n, ' 피해')
const draw = (n: number) => unit('flow', '', n, '장 뽑기')
const parts = (n: number) => unit('resource', '부품 +', n)
const heat = (n: number) => unit('resource', '열 +', n)
const pay = (n: number) => unit('pay', '체력 ', n, ' 지불')
const spend = (n: number) => unit('resource', '부품 ', n, '개 소모')
const exhaust = part('flow', '소멸')

// The reference copy supplies the wording. All magnitudes, including both
// alternatives of an upgrade, come from the chosen ruleset's operations.
export function baseline(card: Card): Row[] {
  const [one, two, three] = card.ops
  const [, a, b, c] = one
  const [, x, y] = two ?? []
  switch (card.id) {
    case 'BA01':
      return [[hit(a)]]
    case 'BA02':
      return [[guard(a)]]
    case 'BA03':
      return [
        [hit(a), ' 후 ', unit('debuff', '빈틈 ', x)],
        [x === 1 ? '이번 턴' : '다음 내 턴까지', ' 이 적에게 ', part('hit', '직접 공격 피해 +50%')],
      ]
    case 'EN01':
      return [[hit(a), ' · ', draw(x)]]
    case 'EN02':
      return [
        [
          '남은 ',
          part('guard', '직접 방어'),
          '를 한 번 더 얻는다.',
          ...(a ? [' ', unit('guard', '방어 +', a)] : []),
        ],
      ]
    case 'EN03':
      return [
        [part('guard', '방어 전부 소모')],
        ['쓴 만큼 ', part('hit', '피해'), ...(a ? [' · ', unit('hit', '추가 피해 ', a)] : [])],
      ]
    case 'EN04':
      return [[guard(a), ' · 이번 적 턴 ', part('guard', '한 타 회피')]]
    case 'EN05':
      return [[hit(a)], ['대상이 공격을 예고했다면 ', guard(x)]]
    case 'EN06':
      return [
        [guard(a), ' 획득'],
        ['적을 고르면 ', unit('guard', '방어 ', x, ' 소모'), ' 후 ', hit(y)],
      ]
    case 'EN07':
      return [['이번 적 턴 첫 타를 완전히 막으면'], ['공격자에게 ', hit(a), '로 반격']]
    case 'EN08':
      return [
        [guard(a), ' · 적 턴이 끝나면'],
        [unit('guard', '남은 방어 최대 ', x), '을 써서 그만큼 ', part('hit', '피해')],
      ]
    case 'SC01':
      return [
        [pay(a), ' · ', heat(1)],
        [hit(x), ' · 이미 열이 있었다면 ', hit(x + y)],
      ]
    case 'SC02':
      return [
        ['모든 적에게 각각 ', hit(a)],
        [part('resource', '열 전부 소모'), ' · 열 1당 ', hit(b), ' 추가'],
      ]
    case 'SC03':
      return [[guard(a)], [part('resource', '열 1'), '을 쓰면 대신 ', guard(a + b)]]
    case 'SC04':
      return [[pay(a), ' · ', hit(x)], b ? ['열 0이면 ', heat(b), ', 그 외에는 ', heat(1)] : [heat(1)]]
    case 'SC05':
      return [[hit(x)], [unit('pay', '체력 ', a), '를 내면 대신 ', hit(x + y), ' · ', heat(1)]]
    case 'SC06':
      return [
        [draw(a), ' · 이번 턴 다음 ', part('pay', '체력 지불'), ' 시'],
        ['다음 턴에 낸 체력보다 ', unit('guard', '', x, ' 많은 방어'), ' 획득'],
      ]
    case 'SC07':
      return [[unit('resource', '열 ', a, ' 소모'), ' · ', draw(x)], ...(three ? [[guard(three[1])]] : [])]
    case 'SC08':
      return [[hit(a), ' · 열 ' + c + ' 이상이면 ', hit(a + b)], ['열은 소모하지 않는다.']]
    case 'TE01':
      return [[guard(a), ' · ', parts(x)]]
    case 'TE02':
      return [
        [hit(a), ' · 부품 1개당 ', hit(b), ' 추가'],
        [part('resource', '부품 0~' + c + '개'), ' 중 선택'],
      ]
    case 'TE03':
      return [[guard(a)], [part('resource', '부품 1개'), '를 쓰면 대신 ', guard(a + b)]]
    case 'TE04':
      return [[hit(a), ' · ', parts(x)]]
    case 'TE05':
      return [
        [parts(a), ' · 원하면 ', part('resource', '부품 1개'), '로 기본기 가공'],
        ['다음 한 번 ', unit('hit', '피해 +', x), ' 또는 ', unit('guard', '방어 +', x)],
      ]
    case 'TE06':
      return [
        [spend(b), ' · ', exhaust],
        [(c === 2 ? '두' : String(c)) + ' 턴 동안 매 턴 첫 타 직전에 ', guard(a)],
      ]
    case 'TE07':
      return [
        ['다른 손패 ', unit('flow', '', a, '장 버리기')],
        [parts(x), ...(three ? [' · ', guard(three[1])] : [])],
      ]
    case 'TE08':
      return [
        [spend(b), ' · ', exhaust],
        ['이번 적 턴 첫 완전 방어 시 ', hit(a), '로 반격'],
      ]
    case 'PE01':
      return [[hit(a)], ['매 턴 첫 셔틀런이면 ', draw(x)]]
    case 'PE02':
      return [
        ['이번 턴 다음 직접 공격의 모든 타격에'],
        [unit('hit', '피해 ', a, '배'), ...(two ? [' · 즉시 ', draw(x)] : [])],
      ]
    case 'PE03':
      return [[hit(a), ' · 역전 중이면 ', hit(a * b)]]
    case 'PE04':
      return [
        [
          { ...unit('hit', '', a, '×' + c + ' 피해'), speech: a + '씩 ' + c + '회 피해' },
          ' · ',
          part('resource', '기세 전부 소모'),
        ],
        ['기세 1당 매 타격에 ', hit(b), ' 추가'],
      ]
    case 'PE05':
      return [[hit(a)], ['이번 턴 첫 직접 공격이면 ', unit('resource', '기세 +', x), ' 추가']]
    case 'PE06':
      return [[hit(a), ' · 역전 중이면 ', guard(x)]]
    case 'PE07':
      return [
        [guard(a), ' · ', part('resource', '기세 전부 소모')],
        ['기세 1당 ', unit('guard', '방어 +', b)],
      ]
    case 'PE08':
      return [
        [hit(a), ' · 기세 1당 ', hit(b), ' 추가'],
        [part('resource', '기세 전부 소모'), ' · 이번 턴 ', part('control', '추가 공격 불가')],
      ]
    default:
      return [[card.text]]
  }
}

export function CardCopy({
  id,
  upgrade = 0,
  ruleset = runRulesetC,
  compare = false,
}: {
  id: string
  upgrade?: 0 | 1
  ruleset?: string
  compare?: boolean
}) {
  const pair = advanced.pairs[id as keyof typeof advanced.pairs]
  if (pair) return <Rich text={pair.lines} />
  const card = effectiveCard(id, upgrade, undefined, ruleset)
  if (!isCourseRuleset(ruleset)) return <>{card.text}</>
  const entry = ruleset === runRuleset04 ? subjectCatalog[id] : undefined
  if (entry) {
    const copy = (upgrade ? entry.plus : entry.base).replace('두 번까지 최대 두 번,', '최대 두 번,')
    return (
      <span className="static-copy">
        <Rich text={copy.split('\n')} />
      </span>
    )
  }
  const rows = baseline(card)
  const prev = compare && upgrade ? baseline(effectiveCard(id, 0, undefined, ruleset)) : []
  return (
    <span className="static-copy">
      {rows.map((row, i) => (
        <Fragment key={i}>
          {i > 0 && <br />}
          {row.map((v, j) => {
            if (typeof v === 'string') return v
            const old = prev[i]?.[j]
            const changed =
              prev.length > 0 &&
              'amount' in v &&
              (!old || typeof old === 'string' || !('amount' in old) || old.amount !== v.amount)
            return (
              <Effect key={j} kind={v.tone} speech={v.speech}>
                {changed ? (
                  <>
                    {v.before}
                    <span className="change">{v.amount}</span>
                    {v.after}
                  </>
                ) : (
                  v.text
                )}
              </Effect>
            )
          })}
        </Fragment>
      ))}
    </span>
  )
}
export function CardRule({ id, ruleset }: { id: string; ruleset?: string }) {
  const guide = (ruleset === runRuleset04 && subjectCatalog[id]) || guides.find((item) => item.id === id)
  return guide ? (
    <p>
      <Rich text={guide.detail} />
    </p>
  ) : null
}
export function liveEffects(s: CombatState, card: Card, effects: FaceEffect[]): Line {
  if (card.ops[0][0] === 'pollution') return [part('debuff', card.name), ' · ', card.text]
  const p = s.student
  const list: Line = []
  for (const { icon, value, muted, cost, damage, caption, tone: color } of effects) {
    if (muted) continue
    if (caption) {
      list.push(
        part(
          color ?? tone(icon),
          caption,
          caption.includes('×') ? caption.replace(/(\d+)×(\d+)/g, '$1씩 $2회') : undefined,
        ),
      )
      continue
    }
    const label = (t: string) => list.push(part(tone(icon), t))
    switch (icon) {
      case 'blade':
      case 'eruption':
        if (value.includes('×')) {
          const [hit, count] = value.split('×')
          list.push(part('hit', value + ' 피해', hit + '씩 ' + count + '회 피해'))
        } else label(value + ' 피해')
        break
      case 'guard':
      case 'device':
      case 'amplify':
        if (card.id === 'EN_PE') list.push(part('guard', '한 타 최대 ' + card.ops.at(-1)![1] + ' 감소'))
        else label('방어 ' + value)
        break
      case 'opening':
        label('빈틈 ' + value)
        break
      case 'dodge':
        label('한 타 회피')
        break
      case 'draw':
        label(value + '장 뽑기')
        break
      case 'discard':
        label(value + '장 버리기')
        break
      case 'parts':
        label('부품 ' + value)
        break
      case 'momentum':
        label(value.startsWith('−') ? '기세 ' + value.slice(1) + ' 사용' : '기세 ' + value)
        break
      case 'heat':
        if (card.id !== 'SC08') label('열 ' + value)
        break
      case 'cool':
        label(value.startsWith('−') ? '열 ' + value.slice(1) + ' 사용' : '열 ' + value)
        break
      case 'prime':
        label('피해 ' + value)
        break
      case 'hp_cost':
        list.push(pay(card.ops[0][1]))
        if (['EN_SC', 'SC01'].includes(card.id) && p.heat < 3) list.push(heat(1))
        break
      case 'release':
        list.push(unit('guard', '방어 ', p.block, ' 소모'))
        label(value + ' 피해')
        break
      case 'convert': {
        list.push('적 선택 시', part('guard', '방어 ' + cost + ' 사용'), part('hit', damage + ' 피해'))
        break
      }
      case 'counter':
        label('반격 ' + value + ' 피해')
        break
      case 'reserve':
        label('예약 최대 ' + value + ' 피해')
        break
      case 'reserve_guard':
        label('예약 방어 ' + value)
        break
      case 'process':
        label('가공 ' + value)
        break
      case 'disrupt':
        label('방해 ' + value)
        break
      case 'finish':
        label('추가 공격 불가')
        break
      case 'comeback':
        if (card.id === 'PE06') list.push(part('guard', '방어 ' + value))
        break
    }
  }
  if (['TE06', 'TE08'].includes(card.id) || card.ops.some(([op]) => op === 'exhaust')) list.push(exhaust)
  return separate(list)
}
