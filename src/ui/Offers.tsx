import { useState } from 'react'
import { Actor } from '../presentation'
import { cards, enemies, effectiveCard, type CombatState } from '../core'
import { afterSchool } from '../run/afterSchool'
import { isC, previewLesson, routeChoices, type RunState, type Route } from '../run'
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
                <Actor id={'scout-' + e.id} kind={e.id} />
              </span>
              <span>
                <strong>
                  {enemies[e.id].name} · 체력 {e.hp}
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
export function Offers({ run: s, select }: { run: RunState; select: (id: string | null) => void }) {
  const first = s.phase === 'STARTER'
  const [inspect, show] = useState<string>()
  const preview = isC(s) && s.phase === 'REWARD' && s.period === 1 ? previewLesson(s, 4) : null
  const choices = first ? s.starterChoices! : s.offer!.cards
  return (
    <div className="teacher-offer" data-course={s.subject ?? 'EN'}>
      {preview && (
        <div className="upcoming">
          <b>다음 · 4교시</b>
          <Opponents battle={preview} />
          <small>받은 카드는 첫 손에 들어와요.</small>
        </div>
      )}
      <div className="first-draft">
        {choices.map((id) => {
          const card = effectiveCard(id, 0, undefined, s.ruleset)
          return (
            <article key={id} data-offer={id}>
              <button
                className="draft-pick"
                data-testid={(first ? 'starter-' : 'reward-') + id}
                onClick={() => select(id)}
              >
                <span className="sample-art">
                  <CardArt id={id} />
                  <span className="cost" aria-label={'정신력 ' + card.cost}>
                    {card.cost}
                  </span>
                </span>
                <span className="draft-description">
                  <b>{card.name}</b>
                  <span>
                    <CardCopy id={id} ruleset={s.ruleset} />
                  </span>
                  {first && (id === 'TE02' || id === 'SC03') && (
                    <em>첫 전투 · {id === 'TE02' ? '부품' : '열'} +1</em>
                  )}
                </span>
              </button>
              <button
                className="inspect-starter"
                aria-label={card.name + ' 상세 보기'}
                onClick={() => show(id)}
              >
                상세 보기 <Icon name="right" size={14} />
              </button>
            </article>
          )
        })}
      </div>
      {!first && (
        <button className="pass-card" data-testid="decline" onClick={() => select(null)}>
          이번엔 넘기기 <Icon name="next" size={17} />
        </button>
      )}
      {inspect && (
        <Modal title={cards[inspect].name} close={() => show(undefined)}>
          <CardInfo id={inspect} ruleset={s.ruleset} />
        </Modal>
      )}
    </div>
  )
}
