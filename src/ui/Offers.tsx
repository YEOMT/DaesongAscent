import { name094 } from '../content/wall094'
import { useState, useSyncExternalStore } from 'react'
import { Portrait } from '../presentation/Actor'
import { cards, enemies, effectiveCard, type CombatState } from '../core'
import { afterSchool } from '../run/afterSchool'
import { Card041 } from './Card041'
import { cardUI, cardName, targetName } from './catalog041'
import {
  is04,
  isTermRun,
  partner04,
  validDeck,
  isC,
  previewLesson,
  routeChoices,
  type RunState,
  type Route,
} from '../run'
import { intentCopy } from './IntentCopy'
import { CardCopy } from './CardCopy'
import { EffectText } from './Effects'
import { CardInfo } from './CardInfo'
import { CardArt } from './CardArt'
import { Icon, Modal, encounterNames } from './common'

export function Opponents({ battle }: { battle: CombatState }) {
  return (
    <span className="opponents">
      {battle.enemies
        .filter((e) => e.hp)
        .map((e) => {
          const info = intentCopy(battle, e)
          return (
            <span className="scout" key={e.instanceId}>
              <span className="opponent">
                <Portrait actor={e.id} encounter={battle.config.encounter} />
              </span>
              <span>
                <strong>
                  {name094(battle.config.encounter, e.id) ?? enemies[e.id].name} · 체력 {e.hp}
                </strong>
                <small>
                  {info.h.action} <EffectText parts={info.effects} />
                </small>
              </span>
            </span>
          )
        })}
    </span>
  )
}
export function Branches({ run, select }: { run: RunState; select: (route: Route) => void }) {
  const [ordinary, elite] = routeChoices(run)
  return (
    <div className="pairing path-choices">
      {[ordinary, elite].map((route, i) => {
        const encounter = route === 'CAMPUS' || route === 'STREET' ? afterSchool(run.seed)[route] : route
        return (
          <article key={route}>
            <h3>
              {i ? '정예' : '일반'} · {encounterNames[encounter]}
            </h3>
            <Opponents battle={previewLesson(run, 7, route)} />
            {route === 'GRADING' && (
              <p>빨간 줄 카드를 세 번째로 내면 뽑기 감소가 취소돼요. 두 공격은 남아요.</p>
            )}
            {route === 'BROADCAST' && <p>돌진에 체력을 잃으면 스피커가 절반의 위력으로 복제해요.</p>}
            <p className="benefit">카드 제안{i ? ' · 추가 강화 1회 · 정비 선사용 가능' : ''}</p>
            <button data-testid={route} className="primary" onClick={() => select(route)}>
              {i ? '정예' : '일반'} 수업 시작 <Icon name="next" />
            </button>
          </article>
        )
      })}
    </div>
  )
}
const entry: Record<string, string> = {
  EN06: '남긴 방어를 공격에',
  EN05: '공격을 막고 반격',
  EN04: '회피를 큰 한 방으로',
  SC04: '열을 모아 폭발',
  SC05: '열을 바로 써서 방어',
  SC11: '불붙이고 다른 적 노리기',
  TE02: '부품으로 공격과 설치',
  TE05: '기본기를 가공해 강화',
  TE11: '캔은 버려도 공격',
  PE05: '기세를 모아 마무리',
  PE06: '위험할 때 역전',
  PE11: '공격과 방어를 번갈아',
}
// One interactive card per choice, even when rotating a tablet. Compact
// layouts move the summary beside the illustration instead of shrinking it.
const narrowDraft = () =>
  window.matchMedia(
    '(max-width: 720px) and (orientation: portrait), (max-width: 559px), (max-height: 500px) and (orientation: landscape)',
  )
function watchWidth(changed: () => void) {
  const query = narrowDraft()
  query.addEventListener('change', changed)
  return () => query.removeEventListener('change', changed)
}
const compact = () => narrowDraft().matches
export function Offers({
  run: s,
  select,
  replaceUid,
}: {
  replaceUid?: string
  run: RunState
  select: (id: string | null) => void
}) {
  const current = is04(s)
  const row = useSyncExternalStore(watchWidth, compact, () => false)
  const partner = current && s.phase === 'REWARD' && (s.period === 1 || s.period === 21) ? partner04(s) : null
  const first = s.phase === 'STARTER'
  const [inspect, show] = useState<string>()
  const preview = isC(s) && s.phase === 'REWARD' && s.period === 1 ? previewLesson(s, 4) : null
  const reserved = !first && isTermRun(s) && (s.period === 1 || s.period === 21)
  const choices = first ? s.starterChoices! : s.offer!.cards
  return (
    <div
      className="teacher-offer"
      data-course={s.subject ?? 'EN'}
      data-draft041={current ? (row ? 'row' : 'sheet') : undefined}
    >
      {preview && (
        <div className="upcoming">
          <b>다음 · 4교시</b>
          <Opponents battle={preview} />
          <small>받은 카드는 첫 손에 들어와요.</small>
        </div>
      )}
      <div className="first-draft">
        {choices.map((id) => {
          if (id.startsWith('VOUCHER-'))
            return (
              <article key={id}>
                <button className="draft-pick" onClick={() => select(id)} data-testid={'reward-' + id}>
                  개조권 · 한 장 강화
                </button>
              </article>
            )
          const invalid =
            current &&
            !!replaceUid &&
            !validDeck(
              [
                ...s.deck.filter((c) => c.uid !== replaceUid),
                {
                  id,
                  baseId: id,
                  uid: 'preview',
                  type: 'subject',
                  subject: s.pendingCourse,
                  source: 'starter',
                  upgrade: 0,
                },
              ],
              s.ruleset,
            )
          const card = effectiveCard(id, 0, undefined, s.ruleset)
          return (
            <article key={id} data-offer={id} data-companion={id === partner || undefined}>
              <button
                className="draft-pick"
                data-testid={(first ? 'starter-' : 'reward-') + id}
                disabled={invalid}
                onClick={() => select(id)}
              >
                {current ? (
                  <span className="sample-art">
                    <Card041 id={id} size={row ? 'mini' : 'full'} upgrade={0} />
                  </span>
                ) : (
                  <span className="sample-art">
                    <CardArt id={id} ruleset={s.ruleset} />
                    <span className="cost" aria-label={'정신력 ' + card.cost}>
                      {card.cost}
                    </span>
                  </span>
                )}
                {(!current || row || first || invalid || id === partner) && (
                  <span className="draft-description">
                    {(!current || row) && (
                      <b className={current ? 'name041' : undefined}>{cardName(id, s.ruleset)}</b>
                    )}
                    {current && row && (
                      <small>
                        <span className="sr">{cardUI[id].rarity} · </span>
                        {cardUI[id].subject} · {cardUI[id].role} · {targetName(cardUI[id].target)} · 정신력{' '}
                        {card.cost}
                      </small>
                    )}
                    {id === partner && <strong className="partner">첫 짝꿍</strong>}
                    {invalid && <span className="bad">마지막 공격 수단을 남겨 주세요.</span>}
                    {(!current || row) && (
                      <span>
                        <CardCopy id={id} ruleset={s.ruleset} />
                      </span>
                    )}
                    {current && first && <strong className="entry">{entry[id]}</strong>}
                    {first && (id === 'TE02' || id === 'SC03') && (
                      <em>첫 전투 · {id === 'TE02' ? '부품' : '열'} +1</em>
                    )}
                  </span>
                )}
                {current && (
                  <span className="accept-draft">
                    {first ? '선택' : '받기'}
                    {reserved && <small> · 다음 첫 손</small>}
                    <Icon name="next" size={16} />
                  </span>
                )}
              </button>
              <button
                className="inspect-starter"
                aria-label={cardName(id, s.ruleset) + ' 상세 보기'}
                onClick={() => show(id)}
              >
                상세 보기 <Icon name="right" size={14} />
              </button>
            </article>
          )
        })}
      </div>
      {!first && (
        <button
          data-mint-button="secondary"
          className="pass-card"
          data-testid="decline"
          onClick={() => select(null)}
        >
          이번엔 넘기기 <Icon name="next" size={17} />
        </button>
      )}
      {inspect && (
        <Modal
          title={current ? cardName(inspect, s.ruleset) : cards[inspect].name}
          close={() => show(undefined)}
        >
          <CardInfo id={inspect} ruleset={s.ruleset} />
        </Modal>
      )}
    </div>
  )
}
