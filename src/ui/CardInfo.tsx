import { actionName, runRulesetC, isCourseRuleset, type Subject } from '../core'
import { pairs } from '../content/advanced'
import { CardCopy, CardRule, liveEffects } from './CardCopy'
import { Effect, EffectText } from './Effects'
import { cardDetails, cardFace, type CombatState } from '../core'
import { CardArt } from './CardArt'
import { Glyph } from './Glyph'

const tips: Record<string, string> = {
  BA01: '결정타나 시험 기록 반환에 좋아요. 다음 공격을 막을 정신력도 남겨 두세요.',
  BA02: '첫 타를 막아 반격을 준비하세요. 적이 쉬는 턴에는 방출 수단부터 살펴보세요.',
  BA03: '돌진 직전에 쓰면 유리해요. 시험에서는 기록할 방어량도 줄어듭니다.',
  EN01: '정신력이 남을 때 다음 수를 찾으세요. 손패가 충분하면 방어부터 생각하세요.',
  EN02: '직접 얻은 방어를 모은 뒤 쓰세요. 이미 증폭한 방어는 다시 늘지 않아요.',
  EN03: '처치하거나 기록을 반환할 때 쓰세요. 첫 타를 완전히 막아야 한다면 아껴 두세요.',
  EN04: '강한 한 타를 피하세요. 회피하면 반격도 발동하지 않아요.',
  EN05: '공격자를 쳐서 방어를 챙길지 다른 적을 먼저 끝낼지 비교하세요.',
  EN06: '적이 준비할 때는 전환하고 큰 공격 앞에서는 방어를 지켜 보세요.',
  EN07: '첫 양수 공격을 회피 없이 전부 막을 때 쓰세요. 일부만 막아도 기회가 사라져요.',
  EN08: '적 단계가 끝날 때까지 방어가 남아야 해요. 지정한 적이 쓰러지면 다른 적에게 옮겨가지 않아요.',
  TE01: '부품이 필요할 때 막으세요. 상한에 다다르면 부품을 먼저 쓰세요.',
  TE02: '마무리에 필요한 부품만 쓰세요. 다음 공격에 쓸 부품도 고려하세요.',
  TE03: '큰 공격 직전이나 방어를 전환할 때 유리해요.',
  TE04: '부품과 공격이 함께 필요할 때 쓰세요. 부품이 가득 차면 투석기를 먼저 쓰세요.',
  SC01: '열과 결정타가 필요할 때 쓰세요. 지불 뒤 적의 공격을 견딜 수 있는지 보세요.',
  SC02: '적이 여럿일 때 모아 둔 열을 터뜨리세요. 냉각에 쓸 열도 사라집니다.',
  SC03: '급하면 열로 방어를 늘리고 다음 화산을 준비한다면 열을 남기세요.',
  SC04: '남은 체력을 확인하고 쓰세요. 과열되면 다음 턴 정신력이 1 줄어요.',
  PE01: '이번 턴 처음 쓰면 다음 카드를 찾을 수 있어요. 펌핑이 걸렸다면 큰 공격을 먼저 쓰세요.',
  PE02: '강한 공격 직전에 쓰세요. 이번 턴에 공격하지 않으면 사라져요.',
  PE03: '체력이 절반 이하일 때 강해져요. 펌핑을 먼저 쓰면 더 유리해요.',
  PE04: '기세를 모아 두 타에 쓰세요. 적 체력이 얼마 남지 않았다면 기세를 아껴 보세요.',
}
const kinds = { ATTACK: '공격', BLOCK: '방어', SKILL: '보조', BY_MODE: '방어 유지 / 공격 전환' }
const targets = {
  'student-or-card': '학생 또는 기본기 한 장',
  card: '다른 손패 한 장',
  self: '학생',
  all: '모든 적',
  one: '적 하나',
  'student-or-one': '학생 또는 적 하나',
}
const subjects: Record<string, string> = { EN: '영어', BA: '기본', SC: '과학', TE: '기술', PE: '체육' }
export function CardInfo({
  id,
  upgrade = 0,
  s,
  uid,
  ruleset = s?.ruleset,
}: {
  id: string
  upgrade?: 0 | 1
  s?: CombatState
  ruleset?: string
  uid?: string
}) {
  const live = s && uid ? cardFace(s, uid) : undefined
  const { card, formula, upgradeText } = live ?? cardDetails(id, upgrade, ruleset)
  const now = live && s ? liveEffects(s, card, live.effects) : []
  const b = isCourseRuleset(ruleset)
  const physical = uid ? s?.cards[uid] : undefined
  const acquired = uid ? s?.runConfig?.deck.find((c) => c.uid === uid) : undefined
  const pair = pairs[id]
  const blocked = id === 'BLANK' || id === 'CRAMP'
  const pollution = card.ops[0][0] === 'pollution'
  return (
    <div className="card-info">
      <div className="illustration">
        <CardArt upgrade={upgrade} id={id} />
      </div>
      <b>
        {pair
          ? '융합 · ' + pair.subjects.map((k) => subjects[k]).join(' × ')
          : pollution
            ? id === 'MED' || id === 'CRAMP'
              ? '임시 오염'
              : '지속 오염'
            : subjects[id.slice(0, 2)]}
        {blocked ? (
          <Effect kind="control"> · 사용 불가</Effect>
        ) : (
          <>
            {' '}
            · {id === 'EN_PE' ? '공격 / 한 타 감소' : kinds[card.kind]} ·{' '}
            <Effect kind="flow">정신력 {card.cost}</Effect> · {targets[card.target]}
          </>
        )}
      </b>
      <p>
        {!b && id === 'SC02' ? (
          '열을 모두 써서 모든 적에게 ' + card.ops[0][1] + ' + 열 1당 ' + card.ops[0][2] + '의 피해를 줍니다.'
        ) : (
          <CardCopy id={id} ruleset={ruleset} upgrade={upgrade} compare />
        )}
      </p>
      {b ? (
        now.length > 0 && (
          <div className="formula">
            지금 · <EffectText parts={now} />
          </div>
        )
      ) : (
        <div className="formula">{formula}</div>
      )}
      {pair && (
        <>
          <p>{pair.rule}</p>
          <p>
            융합 카드 · 제작할 때 두 과목의 원본은 모두 덱에 남습니다. 강화·복사·융합 재료로는 쓸 수 없습니다.
          </p>
        </>
      )}
      {acquired?.copiedFrom && <p>사본 · {card.name}의 원형과 이름을 공유합니다.</p>}
      {upgradeText && (
        <p>
          <b>{b && upgrade ? '강화 전' : upgrade ? '강화 적용' : '강화 시'}</b>{' '}
          {b ? <CardCopy compare id={id} ruleset={ruleset} upgrade={upgrade ? 0 : 1} /> : upgradeText}
        </p>
      )}
      {s && uid && s.cards[uid].exhaust && <b>사용하면 이 전투에서 소멸</b>}
      {!!physical?.processed && <p>가공 +{physical.processed} · 다음 사용 한 번. 버려도 유지됩니다.</p>}
      {b && ['TE06', 'TE08'].includes(id) && (
        <p>
          사용하면 이번 전투에서 소멸합니다.{' '}
          {physical?.holdUsed
            ? '이미 보류했습니다.'
            : '부품이 부족하면 한 번만 다음 손까지 보류할 수 있습니다.'}
        </p>
      )}
      {b ? <CardRule id={id} /> : <p>{tips[id]}</p>}
    </div>
  )
}
const exam = {
  EN: [
    <>
      {actionName(runRulesetC, 'example')} <Effect kind="hit">8 피해</Effect>
    </>,
    <>
      {actionName(runRulesetC, 'return')} <Effect kind="hit">5×2 피해</Effect>
    </>,
    <>
      {actionName(runRulesetC, 'writing')} <Effect kind="hit">16~32 피해</Effect>
    </>,
    '예문에서 막은 양을 기록합니다. 고쳐쓰기 때 두 번째 카드로 공격하면 기록을 돌려주고 영작 24에서 뺍니다. 놓치면 더합니다.',
  ],
  SC: [
    <>
      {actionName(runRulesetC, 'preheat')} <Effect kind="hit">9 피해</Effect>
    </>,
    <>
      {actionName(runRulesetC, 'switch')} <Effect kind="hit">14 피해</Effect>
    </>,
    <>
      {actionName(runRulesetC, 'explosion')} <Effect kind="hit">14~30 피해</Effect>
    </>,
    '두 눈금이 찬 비커를 확인하세요. 종류 바꾸기에서 다른 이름으로 공격할 때마다 한 칸씩 식습니다. 남은 한 칸당 폭발이 8 강해집니다.',
  ],
  TE: [
    <>
      {actionName(runRulesetC, 'assemble')} <Effect kind="hit">6 피해</Effect>
    </>,
    <>
      {actionName(runRulesetC, 'weld')} <Effect kind="hit">10 피해</Effect>
    </>,
    <>
      {actionName(runRulesetC, 'drop')} <Effect kind="hit">14~25 피해</Effect>
    </>,
    '용접 때만 내구 11 지지대를 공격할 수 있습니다. 부수면 교사가 피해 8을 받고 남기면 내구만큼 낙하가 강해집니다.',
  ],
  PE: [
    <>
      {actionName(runRulesetC, 'jump')} <Effect kind="hit">6 피해</Effect>
    </>,
    <>
      {actionName(runRulesetC, 'spike')} <Effect kind="hit">18 피해</Effect>
    </>,
    <>
      {actionName(runRulesetC, 'land')} 취소 / <Effect kind="hit">6·18 피해</Effect>
    </>,
    '스파이크를 모두 막거나 피하면 착지가 취소됩니다. 체력을 1~4 잃으면 착지 6, 5 이상 잃으면 18입니다.',
  ],
}
const examChanges = {
  EN: '고쳐쓰기의 첫 번째 카드로 공격하면 기록을 반환합니다.',
  SC: '첫 두 공격이 같은 원형이면 둘째 눈금이 잠깁니다.',
  TE: (
    <>
      지지대 내구 14 · 부수면 선생님에게 <Effect kind="hit">12 피해</Effect>
    </>
  ),
  PE: (
    <>
      스파이크{' '}
      <Effect kind="hit" speech="9씩 2회 피해">
        9×2 피해
      </Effect>{' '}
      · 두 타의 체력 손실을 합쳐 착지를 결정합니다.
    </>
  ),
}
export function Exam({ course, advanced }: { course?: Subject; advanced?: boolean }) {
  if (course)
    return (
      <section className="exam">
        <div className="steps">
          {exam[course].slice(0, 3).map((label, i) => (
            <b key={i}>
              <span>
                <Glyph
                  icon={['note', 'beaker', 'device', 'momentum'][['EN', 'SC', 'TE', 'PE'].indexOf(course)]}
                />
                {i + 1}
              </span>
              {label}
            </b>
          ))}
        </div>
        <p>{exam[course][3]}</p>
        {advanced && (
          <p>
            <b>응용</b> · 체력이 절반 이하가 된 다음 주기부터 {examChanges[course]}
          </p>
        )}
        <p>
          세 행동을 반복합니다. 7턴부터 첫 타에 <Effect kind="hit">피해 +6</Effect>, 10턴부터{' '}
          <Effect kind="hit">피해 +10</Effect>. 한 타는 최대 32입니다.
        </p>
      </section>
    )
  return (
    <section className="exam">
      <div className="steps">
        <b>
          <span>
            <Glyph icon="blade" />8<Glyph icon="note" />
          </span>
          예문
        </b>
        <b>
          <span>
            <Glyph icon="return" />
            0~8
          </span>
          고쳐쓰기
        </b>
        <b>
          <span>
            <Glyph icon="blade" />
            14~22
          </span>
          영작
        </b>
      </div>
      <p>
        예문에서 막은 만큼 기록됩니다. 다음 턴 첫 직접 공격으로 돌려주세요. 남은 기록은 영작에 더해집니다. 세
        행동은 순서대로 반복됩니다.
      </p>
    </section>
  )
}
