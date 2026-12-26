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
  TE03: '큰 공격 직전이나 방어를 전환할 때 유리해요. 공격이 없으면 남은 방어는 사라져요.',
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
const targets = { self: '학생', all: '모든 적', one: '적 하나', 'student-or-one': '학생 또는 적 하나' }
const subjects: Record<string, string> = { EN: '영어', BA: '기본', SC: '과학', TE: '기술', PE: '체육' }
export function CardInfo({
  id,
  upgrade = 0,
  s,
  uid,
}: {
  id: string
  upgrade?: 0 | 1
  s?: CombatState
  uid?: string
}) {
  const { card, formula, upgradeText } = s && uid ? cardFace(s, uid) : cardDetails(id, upgrade)
  return (
    <div className="card-info">
      <div className="illustration">
        <CardArt id={id} />
      </div>
      <b>
        {subjects[id.slice(0, 2)]} · {kinds[card.kind]} · 정신력 {card.cost} · {targets[card.target]}
      </b>
      <p>
        {id === 'SC02'
          ? '열을 모두 써서 모든 적에게 ' +
            card.ops[0][1] +
            ' + 열 1당 ' +
            card.ops[0][2] +
            '의 피해를 줍니다.'
          : card.text}
      </p>
      <div className="formula">{formula}</div>
      {upgradeText && (
        <p>
          <b>{upgrade ? '강화 적용' : '강화 시'}</b> · {upgradeText}
        </p>
      )}
      {card.ops.some(([op]) => ['counter', 'reserve', 'block', 'amplify', 'dodge'].includes(op)) && (
        <p>이번 적 단계가 끝나면 남은 방어와 준비 효과는 사라집니다.</p>
      )}
      {s && uid && s.cards[uid].exhaust && <b>사용하면 이 전투에서 소멸</b>}
      <p>{tips[id]}</p>
    </div>
  )
}
export function Exam() {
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
