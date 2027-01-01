import { Card041, cardView } from './Card041'
import { live041 } from './live041'
import { cardUI, displayCopy, colors041, type CardIdentity } from './catalog041'
import terms from './v072/terms072.json'
import type { Aim } from './gesture'
import {
  actionName,
  runRuleset08,
  runRuleset09,
  cost06,
  isBuildRuleset,
  isAscentRuleset,
  runRulesetC,
  isCourseRuleset,
  type Subject,
} from '../core'
import { pairs } from '../content/advanced'
import { CardCopy, CardRule, liveEffects } from './CardCopy'
import { Effect, EffectText, Rich } from './Effects'
import { cardDetails, cardFace, type CombatState } from '../core'
import { CardArt } from './CardArt'
import { Glyph } from './Glyph'

const tips: Record<string, string> = {
  EN09: '연타가 오기 전에 방어를 쌓아요. 회피로 충분하면 공격하세요.',
  EN10: '작은 연타마다 반격하세요. 회피할 때는 반격할 수 없어요.',
  EN11: '처치할 수 있으면 회피를 바꿔요. 큰 일격이 남으면 깃털을 지켜요.',
  EN12: '방어를 쌓고 먼저 쳐요. 본문 해석을 먼저 쓰면 추가 피해가 줄어요.',
  EN13: '약한 공격을 다 막고 다음 손을 늘려요. 방어가 모자라면 보충부터 해요.',
  EN14: '적의 큰 한 타를 넘겨요. 이번 전투에 다시 쓸 수 없으니 작은 타격은 막아 보세요.',
  EN15: '두 턴 연속 맞을 때 좋아요. 지금 한 번만 버티면 된다면 큰 방어를 우선하세요.',
  EN16: '전부 막을 때 강해요. 강한 한 방에는 다른 방어를 보태거나 피하세요.',
  EN17: '공격하면서 큰 타격을 흘려요. 완전 방어 반격을 원하면 회피를 아껴요.',
  EN18: '여럿을 끝낼 때 방어를 써요. 적 공격이 남으면 남길 방어도 살펴요.',
  EN19: '반격을 준비했을 때 써요. 공격 예고가 없으면 뽑기만 남아요.',
  EN20: '두 번 공격할 때 꺼내세요. 말 끊기에 팔면 그만큼 반격이 줄어요.',
  SC09: '열을 쌓고 냉각 전에 쳐요. 과열 직전이면 열을 쓸 정신력을 남겨요.',
  SC10: '적이 칠 때 열을 방어로 바꿔요. 안 맞는 턴에는 폭발에 쓸 열을 지켜요.',
  SC11: '오래 살아남을 적에게 먼저 붙여요. 당장 쓰러질 적이면 다른 적을 노려요.',
  SC12: '열이 가득할 때 끝내세요. 급속 냉각도 필요하다면 순서를 바꿔요.',
  SC13: '여러 적에게 일찍 불을 붙여요. 한 적만 급하면 단일 공격을 우선해요.',
  SC14: '불을 붙인 뒤 부채질해요. 화상만으로 쓰러질 적에게는 아껴요.',
  SC15: '열이 많을 때 먼저 막아요. 과열되기 전에는 따로 식혀야 해요.',
  SC16: '과열을 피하며 다음 카드를 찾아요. 열을 쓰는 공격이 있다면 비교해요.',
  SC17: '막으면서 과열을 피하세요. 뽑을 자리가 없으면 먼저 한 장 써요.',
  SC18: '체력이 충분할 때 열과 손패를 늘려요. 체력이 낮으면 안전 밸브부터 써요.',
  SC19: '직접 공격을 더 낼 수 있을 때 빈틈을 열어요. 마지막 수라면 열을 아껴요.',
  SC20: '방금 붙인 화상을 당겨 써요. 화상을 남겨 부채질할지 먼저 살펴요.',
  TE09: '장치 설치 전에 부품을 모아요. 부품이 가득하면 먼저 쓰세요.',
  TE10: '가공한 기본기를 먼저 내세요. 가공만 했다면 추가 피해가 없어요.',
  TE11: '캔을 버리면서 막아요. 필요한 손패만 남으면 버릴 걸 더 뽑아 보세요.',
  TE12: '적이 여럿일 때 일찍 설치해요. 곧 끝낼 수 있다면 부품을 공격에 써요.',
  TE13: '막으면서 다음 기본기를 고쳐요. 지금 안 맞으면 공격용 가공도 살펴요.',
  TE14: '적이 하나면 던져요. 여럿이면 버릴 때까지 아껴요.',
  TE15: '부품이 둘이면 큰 타격을 넣어요. 장치에 쓸 부품도 함께 빠져요.',
  TE16: '기본기가 여러 장 모이면 써요. 가공된 카드뿐이면 다음 기회를 노려요.',
  TE17: '큰 공격을 받으면 직접 내세요. 정신력이 부족하면 버려서 막아요.',
  TE18: '장치를 켜고 두 번 쳐요. 장치가 없다면 설치할 부품을 먼저 모아요.',
  TE19: '지금 쓸 기본기를 고르세요. 이미 고친 카드에는 쓸 수 없어요.',
  TE20: '분리수거를 먼저 하세요. 적이 하나뿐이면 단일 공격과 비교해요.',
  PE09: '기세 둘부터 한 번 더 쳐요. 기세를 쓰는 마무리는 나중에 내요.',
  PE10: '역전 카드가 손에 있을 때 먼저 써요. 이미 역전했다면 방어만 보고 골라요.',
  PE11: '공격 직후에 막고 한 장 더 뽑아요. 유틸 카드는 그 뒤에 써요.',
  PE12: '마무리 직전에 기세를 채워요. 이미 가득 찼다면 아껴요.',
  PE13: '공격 직후 큰 타격을 피하세요. 완전 방어 반격이 필요하면 순서를 바꿔요.',
  PE14: '방어 직후에 쳐요. 중간에 유틸 카드를 넣으면 이어지지 않아요.',
  PE15: '기세를 모은 뒤 한 명을 마무리해요. 구르기로 막을 기세도 사라져요.',
  PE16: '역전 중 큰 타격을 버텨요. 작전 시간이 있다면 먼저 내세요.',
  PE17: '역전 중 다음 공격을 찾아요. 정신력이 없다면 뽑아도 쓰기 어려워요.',
  PE18: '기세를 모아 여러 적을 노려요. 하나만 남으면 다른 마무리와 비교해요.',
  PE19: '역전 중 두 타를 노려요. 작전 시간과 함께 낼 정신력을 남겨요.',
  PE20: '방어 다음에 내고 공격과 방어를 함께 챙겨요. 사이드 스텝을 뒤에 붙여요.',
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
const kinds = { ...terms.role, BY_MODE: '방어 유지 / 공격 전환' }
const targets = terms.target
const subjects: Record<string, string> = {
  EN: '영어',
  BA: '기본',
  SC: '과학',
  TE: '기술',
  PE: '체육',
  KO: '국어',
  MU: '음악',
  MA: '수학',
  AR: '미술',
}
export function CardInfo({
  id: prototype,
  upgrade: level,
  s,
  uid,
  aim,
  processed,
  temporaryUpgrade,
  copiedFrom,
  ruleset = s?.ruleset,
  lore = false,
}: CardIdentity & { s?: CombatState; aim?: Aim; lore?: boolean }) {
  const physical = uid ? s?.cards[uid] : undefined
  const id = physical?.id ?? prototype
  const temp = physical?.temporaryUpgrade ?? temporaryUpgrade
  const upgrade = (physical?.upgrade ?? level) || temp ? 1 : 0
  const acquired = uid ? s?.runConfig?.deck.find((c) => c.uid === uid) : undefined
  const copy = acquired?.copiedFrom ?? copiedFrom
  const aimed = aim && aim.uid === uid ? aim : undefined
  const live =
    s && uid && physical
      ? cardFace(s, uid, aimed?.spend, aimed?.confirmed || aimed?.over, aimed?.mode, aimed?.waive)
      : undefined
  const { card, formula, upgradeText } = live ?? cardDetails(id, upgrade, ruleset)
  const b = isCourseRuleset(ruleset)
  const pair = pairs[id]
  if (isBuildRuleset(ruleset) && cardUI[id]) {
    const identity = {
      id,
      ruleset,
      uid,
      upgrade,
      temporaryUpgrade: temp,
      processed: physical?.processed ?? processed,
    }
    const { row, state, detail, role, target } = cardView(identity)
    const page08 =
      ruleset === runRuleset08 ||
      ruleset === runRuleset09 ||
      ruleset === 'run-0.9.1' ||
      ruleset === 'run-0.9.2' ||
      ruleset === 'run-0.9.3' ||
      ruleset === 'run-0.9.4'
    const view = s && uid && s.hand.includes(uid) ? live041(s, uid, aim ?? { uid }) : undefined
    const base = uid && s?.festival && physical ? cost06(s, uid).base : undefined
    const marker = uid ? s?.enemies.find((e) => e.hp && e.marked === uid) : undefined
    return (
      <div
        className="info041"
        data-info08={page08 || undefined}
        data-surface="light"
        style={colors041}
        data-instance={uid}
      >
        {page08 && (
          <p className="identity08">
            {row.subject} · {row.rarity} · {view?.role ?? role} · {view?.target ?? target}
          </p>
        )}
        {view && (
          <p className="formula" data-live-card={uid}>
            지금 · <Effect kind="flow">정신력 {view.cost}</Effect>
            {!((s?.ruleset === 'run-0.9.3' || s?.ruleset === 'run-0.9.4') && id === 'PE08') &&
              base !== undefined &&
              base !== view.cost &&
              ' (기본 비용 ' + base + ')'}{' '}
            · {view.role} · {view.target} ·{' '}
            <EffectText parts={view.rows.flatMap((line, i) => (i ? [' · ', ...line] : line))} icons />
            {view.badge && (
              <>
                {' '}
                · <Effect kind={view.badge === view.reason ? 'quiet' : 'resource'}>{view.badge}</Effect>
              </>
            )}
          </p>
        )}
        {view?.context && <p>{view.context}</p>}
        {!page08 && id === 'SO19' && <p>현재 판에서는 교역권을 써도 방어가 지급되지 않습니다.</p>}
        {marker && <p>{marker.id === 'paper' ? '빨간 줄' : '책갈피'}</p>}
        {physical?.held && <p>보류 중</p>}
        {copy && <p>복사본 · 융합 원본에서 제외</p>}
        {temp && <p>임시 강화 · 한 번 쓰거나 전투가 끝나면 풀립니다.</p>}
        {!!identity.processed && <p>가공 +{identity.processed} · 다음 사용 한 번. 버려도 유지됩니다.</p>}
        {!page08 && (
          <p className="rule072">
            <Rich text={detail} />
          </p>
        )}
        {ruleset === runRuleset08 && detail.includes('약속') && (
          <p>이번 턴의 첫 약속만 적용됩니다. 턴 끝에 지키면 신뢰를 1 얻습니다.</p>
        )}
        <div className="compare041">
          <div>
            {row.plusFace && (
              <span className="caption041">
                {state === '임시' ? '임시 강화' : state ? '강화 적용' : '기본'}
              </span>
            )}
            <Card041 {...identity} />
          </div>
          {row.plusFace && (
            <div>
              <span className="caption041">{state ? '강화 전' : '강화 시'}</span>
              <Card041 id={id} ruleset={ruleset} upgrade={!state} processed={identity.processed} />
            </div>
          )}
        </div>
        {ruleset === runRuleset08 && (
          <details className="terms08">
            <summary>용어와 수치 계산</summary>
            <dl>
              {terms.glossary
                .filter(({ term }) => detail.includes(term))
                .map(({ term, help }) => (
                  <div key={term}>
                    <dt>{term}</dt>
                    <dd>{help}</dd>
                  </div>
                ))}
              <div>
                <dt>직접 공격의 빈틈 보너스</dt>
                <dd>
                  타격마다 피해를 1.5배로 계산하고 소수점 아래는 버립니다. 빈틈은 겹쳐도 가장 긴 시간만
                  남습니다.
                </dd>
              </div>
            </dl>
          </details>
        )}
        {!isAscentRuleset(ruleset) && live && formula && formula !== live.summary && (
          <details>
            <summary>현재 수치 계산</summary>
            <p>{displayCopy(formula)}</p>
          </details>
        )}
        {(pair || id.includes('_')) && (
          <p>제작할 때 두 과목의 원본은 모두 덱에 남습니다. 강화·복사·융합 재료로는 쓸 수 없습니다.</p>
        )}
        {(physical?.exhaust || view?.exhaust074) && <p>사용하면 이 전투에서 소멸</p>}
        {physical?.holdUsed && <p>이미 보류했습니다.</p>}
        {!isAscentRuleset(ruleset) && tips[id] && <p className="study-tip">{displayCopy(tips[id])}</p>}
        {lore && row.lore && <p className="lore041">{row.lore}</p>}
      </div>
    )
  }
  const now = live && s ? liveEffects(s, card, live.effects) : []
  const blocked = id === 'BLANK' || id === 'CRAMP'
  const pollution = card.ops[0][0] === 'pollution'
  return (
    <div className="card-info">
      <div
        className="illustration"
        data-subject={pair?.subjects[0] ?? id.slice(0, 2)}
        data-partner={pair?.subjects[1]}
      >
        <CardArt upgrade={upgrade} id={id} ruleset={ruleset} />
      </div>
      <b>
        {pair
          ? '융합 · ' + pair.subjects.map((k) => subjects[k]).join(' × ')
          : pollution
            ? isAscentRuleset(ruleset)
              ? '상태 카드'
              : id === 'MED' || id === 'CRAMP'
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
      {b && live && formula && formula !== live.summary && (
        <details>
          <summary>현재 수치 계산</summary>
          <p>{formula}</p>
        </details>
      )}
      {pair && (
        <>
          <p>{pair.rule}</p>
          <p>
            융합 카드 · 제작할 때 두 과목의 원본은 모두 덱에 남습니다. 강화·복사·융합 재료로는 쓸 수 없습니다.
          </p>
        </>
      )}
      {copy && <p>복사본 · 융합 원본에서 제외</p>}
      {upgradeText && (
        <p>
          <b>{b && upgrade ? '강화 전' : upgrade ? '강화 적용' : '강화 시'}</b>{' '}
          {b ? <CardCopy compare id={id} ruleset={ruleset} upgrade={upgrade ? 0 : 1} /> : upgradeText}
        </p>
      )}
      {s && uid && s.cards[uid].exhaust && <b>사용하면 이 전투에서 소멸</b>}
      {!!physical?.processed && <p>가공 +{physical.processed} · 다음 사용 한 번. 버려도 유지됩니다.</p>}
      {b && ['TE06', 'TE08', 'TE12'].includes(id) && (
        <p>
          사용하면 이번 전투에서 소멸합니다.{' '}
          {physical?.holdUsed
            ? '이미 보류했습니다.'
            : '부품이 부족하면 한 번만 다음 손까지 보류할 수 있습니다.'}
        </p>
      )}
      {b ? <CardRule id={id} ruleset={ruleset} /> : <p>{tips[id]}</p>}
      {b && tips[id] && Number(id.slice(2)) >= 9 && <p className="study-tip">{tips[id]}</p>}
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
      <Effect kind="hit" speech="9 피해씩 2회">
        9×2 피해
      </Effect>{' '}
      · 두 타의 체력 손실을 합쳐 착지를 결정합니다.
    </>
  ),
}
export function Exam({ course, advanced }: { course?: Subject; advanced?: boolean }) {
  if (course === 'KO' || course === 'MU') return null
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
