import { useLayoutEffect, useRef, useState } from 'react'
import { name094 } from '../content/wall094'
import { fusion093 } from '../content/fusion093'
import { subjects } from './common'
import { Heat092 } from './v09/Hud092'
import type { Subject07 } from '../run'
import { relicListing } from './v09/revision'
import { manual091, giftOptions091, validUse091 } from '../core/gifts091'
import { deckInfo091 } from './Gifts091'
import { beat09 } from '../core/lesson09'
import { Record07, Student07, Question07 } from './Dawn'
import { ExamPaper, FacultyMarks } from './Festival'
import { MintIcon } from './mintCassette/MintIcon'
import { RelicPicture } from './Art041'
import { cardName, relicView } from './catalog041'
import { RelicArt } from './SchoolArt'
import { authored, separate } from './Effects'
import { advancedLabel, courseSubject, hasSubject, isBuildRuleset, isAscentRuleset } from '../core'
import advanced from '../../docs/brief/v0.3/data/advanced.json'
import { isVisitorMove, type VisitorMove } from '../content/visitors'
import { amounts } from '../core/intent'
import { isCourseRuleset, comeback, pressure, enemies } from '../core'
import { pairs07 } from '../content/advanced'
import { currentLabel, intentCopy } from './IntentCopy'
import { Effect, part, tone, type Tone, type Line, speech } from './Effects'
import { help } from './Help'
import { term } from './v072/term'
import statuses from '../../docs/brief/v0.2-b/data/status-guide.json'
import { type Enemy, type CombatState } from '../core'
import { Glyph } from './Glyph'

export function Vital({
  name,
  actor,
  loss = 0,
  spent = 0,
}: {
  name: string
  actor: { hp: number; maxHp: number; block: number }
  loss?: number
  spent?: number
}) {
  return (
    <span className="vital">
      <span className="actor-name">{name}</span>
      <span className="life">
        <i style={{ width: (actor.hp / actor.maxHp) * 100 + '%' }}>
          {loss > 0 && <em data-loss={loss} style={{ width: (loss / actor.hp) * 100 + '%' }} />}
        </i>
        <strong data-hp-heart="">
          {actor.hp}/{actor.maxHp}
        </strong>
      </span>
      {actor.block > 0 && (
        <span data-block-icon="" data-surface="light" data-tone="guard" className="block" data-spent={spent}>
          <Glyph icon="guard" />
          {actor.block}
          {!!spent && <em style={{ width: Math.min(1, spent / actor.block) * 100 + '%' }} />}
        </span>
      )}
    </span>
  )
}

function status(
  key: string,
  value: number | string,
  icon = key,
  extra: string | Line = '',
  target = 'student',
  text?: string,
  spent = 0,
) {
  const guide = statuses.find((g) => g.key === key)!
  const effect = tone(key)
  const copy =
    key === 'opening'
      ? {
          title: '빈틈 · ' + (value === 2 ? '다음 턴까지' : '이번 턴'),
          icon,
          text: [part('hit', '직접 공격 피해 +50%')],
          detail: '',
        }
      : key === 'heat' && value === '3 / 3'
        ? {
            title: '과열 위험',
            icon,
            text: ['이대로 끝내면 ', part('resource', '열 소멸'), ' · 다음 ', part('flow', '정신력 −1')],
            detail: '',
          }
        : { title: guide.nameKo + ' ' + value, icon, text: text ?? guide.explainKo, detail: extra }
  return (
    <button
      type="button"
      key={key}
      className="status"
      data-resource={key}
      data-spending={spent || undefined}
      aria-label={
        copy.title +
        ' · ' +
        (typeof copy.text === 'string' ? copy.text : speech(copy.text)) +
        ' ' +
        (typeof extra === 'string' ? extra : speech(extra))
      }
      {...help(target + '-' + key, { ...copy, titleTone: effect })}
      data-opening={key === 'opening' ? target : undefined}
    >
      <span data-surface="light" data-tone={effect}>
        <Glyph icon={icon} />
        {value}
        {!!spent && <sup>−{spent}</sup>}
        {key === 'heat' && value === '3 / 3' && <b className="hot">!</b>}
      </span>
    </button>
  )
}
export function BlockHelp({ s, e }: { s: CombatState; e?: Enemy }) {
  const value = (e ?? s.student).block
  if (!value) return null
  const text = '받는 피해를 막아요.'
  return (
    <button
      className="guard-zone"
      type="button"
      aria-label={'방어 ' + value + ' · ' + text}
      {...help((e?.instanceId ?? 'student') + '-guard', {
        title: '방어 ' + value,
        titleTone: 'guard',
        icon: 'guard',
        text,
      })}
    />
  )
}
// Only describe a missing prerequisite the student can see right now.
// Event triggers stay on standby until the engine reports their activation.
function missingPrerequisite(s: CombatState, id: string): string {
  const p = s.student
  switch (id) {
    case 'R01':
      return p.block || p.chair ? '' : '현재 방어 0'
    case 'R02':
      return p.hp > 1 ? '' : '체력이 1이면 지불할 수 없어요.'
    case 'R03':
    case 'R11':
      return p.heat ? '' : '현재 열 0'
    case 'R04':
      return p.parts >= 2 ? '' : '현재 부품 ' + p.parts + ' / 2'
    case 'R05':
      return p.momentum >= 2 ? '' : '현재 기세 ' + p.momentum + ' / 2'
    case 'R06': {
      const previous = s.played.at(-1)
      return previous && courseSubject(s.cards[previous].id) ? '' : '먼저 과목 카드를 내세요.'
    }
    case 'R09':
      return p.dodge ? '' : '현재 회피 0'
    case 'R14':
      return s.hand.some((uid) => s.cards[uid].processed) ? '' : '손에 가공한 카드가 없어요.'
    case 'R15':
      return s.hand.length >= 2 ? '' : '손에 버릴 다른 카드가 없어요.'
    case 'R17':
      return comeback(p) ? '' : '지금은 역전 상태가 아니에요.'
    case 'R18':
      return s.advanced?.lastKind === 'BLOCK' ? '' : '먼저 방어 카드를 내세요.'
    case 'R20':
      return s.hand.some((uid) => s.cards[uid].id.startsWith('BA')) ? '' : '손에 기본기가 없어요.'
    case 'R24':
      return s.turn === 1 ? '현재 첫 턴' : ''
    default:
      return ''
  }
}
function CurrentEffects({ s }: { s: CombatState }) {
  const a = s.advanced
  if (!a) return null
  const relics = s.runConfig?.relics ?? []
  const link = a.link
  const classic = !isBuildRuleset(s.ruleset)
  const relicHelp: Line = (classic ? relics : []).flatMap((id) => [
    advancedLabel(id) + ' ' + (a.usedRelics.includes(id) ? '0/1' : '1/1') + ' · ',
    ...authored(advanced.relics[id as keyof typeof advanced.relics]),
    ' ',
  ])
  const linkHelp = link
    ? authored(
        (s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4' ? fusion093[link]?.link : undefined) ??
          pairs07[link]?.link ??
          '',
      )
    : []
  const timing: Line = []
  const prep = s.lesson09?.turn
  const boost = s.lesson09?.bank
  const next = (boost?.['boost093/' + s.turn] ?? 0) + (boost?.['boost093/' + (s.turn + 1)] ?? 0)
  if (next) timing.push(part('hit', '연계 · 다음 공격 첫 타 +' + next))
  if (prep?.receive093) timing.push(part('hit', '리시브 · 다음 공격 첫 타 +' + prep.receive093))
  if (prep?.dodge093) timing.push(part('guard', '피구왕 · 첫 타 회피'))
  if (prep?.toss093) timing.push(part('hit', '토스 · 다음 단일 단타 +' + prep.toss093))
  if (a.firstHitBonus) timing.push(part('hit', '다음 공격 첫 타 +' + a.firstHitBonus))
  for (const box of a.musicBox ?? []) timing.push(part('hit', '오르골 · 다음 턴 ' + box.amount + '×2 피해'))
  if (a.ensembleCounter) timing.push(part('hit', '완전 방어마다 ' + a.ensembleCounter.amount + ' 반격'))
  if (a.nextEnergy) timing.push(part('flow', '다음 턴 정신력 +' + a.nextEnergy))
  if (s.played.length === 2 && a.rest) {
    const { block, energy, draw, dodge } = a.rest
    if (block) timing.push(part('guard', '쉼표 · 방어 ' + block))
    if (energy) timing.push(part('flow', '쉼표 · 정신력 +' + energy))
    if (draw) timing.push(part('flow', '쉼표 · ' + draw + '장 뽑기'))
    if (dodge) timing.push(part('guard', '쉼표 · 회피'))
  }
  if (a.fullDraw) timing.push(part('flow', '이번 적 턴 완전 방어 시 다음 턴 ' + a.fullDraw + '장 뽑기'))
  if (a.thorns) timing.push(part('hit', '이번 적 턴 한 타라도 막을 때마다 ' + a.thorns.amount + ' 반격'))
  if (a.counterFull) timing.push(part('hit', '이번 적 턴 첫 완전 방어 시 ' + a.counterFull.amount + ' 반격'))
  if (a.dodgeCounter)
    timing.push(
      part(
        'hit',
        '이번 적 턴 회피 시 ' + a.dodgeCounter.amount + ' 반격 · ' + a.dodgeCounter.remaining + '회 남음',
      ),
    )
  if (a.boostCounter) timing.push(part('hit', '이번 적 턴 첫 반격 +' + a.boostCounter))
  if (a.nextGuard) timing.push(part('guard', '다음 턴 방어 +' + a.nextGuard))
  if (a.bonusDraw) timing.push(part('flow', '다음 턴 ' + a.bonusDraw + '장 추가 뽑기'))
  if (a.valve) timing.push(part('guard', '면제 대신 지불 시 다음 턴 방어 +' + a.valve))
  if (a.spring) timing.push(part('hit', '완전 방어 시 최대 ' + a.spring.amount + ' 반격'))
  if (a.refund) timing.push(part('heal', '모두 막으면 체력 ' + a.refund + ' 환급'))
  if (a.reduce) timing.push(part('guard', '한 타 최대 ' + a.reduce + ' 감소'))
  if (a.upgradeDraw) timing.push(part('flow', '다음 기본기·과목 카드 임시 강화'))
  if (a.feintBonus) timing.push(part('hit', a.feintUntil + '턴까지 다음 직접 공격 +' + a.feintBonus))
  if (a.directBonus) timing.push(part('hit', '이번 턴 직접 공격 +' + a.directBonus))
  if (s.turn === 1 && s.runConfig?.effects?.energy2)
    timing.push(part('flow', '다음 턴 정신력 −' + Math.abs(s.runConfig.effects.energy2)))
  if (!link && !(classic && relics.length) && !timing.length && !a.machine) return null
  return (
    <div className="current-effects">
      {link && (
        <button
          className="status"
          type="button"
          data-link={link}
          aria-label={advancedLabel(link) + ' ' + (a.linkUsed ? '0/1' : '1/1') + ', ' + speech(linkHelp)}
          {...help('active-link', {
            title: advancedLabel(link) + ' ' + (a.linkUsed ? '0/1' : '1/1'),
            text: linkHelp,
          })}
        >
          <span data-surface="light">
            <MintIcon name="Status.link" />
            {a.linkUsed ? '0/1' : '1/1'}
          </span>
        </button>
      )}
      {a.machine && (
        <button
          type="button"
          className="status"
          data-resource="machine"
          {...help('machine', {
            title: cardName('TE12', s.ruleset) + ' · ' + a.machine.stages + '회 남음',
            text: ['내 턴 종료 시 모든 적에게 ', part('hit', a.machine.amount + ' 피해')],
          })}
        >
          <span data-surface="light" data-tone="hit">
            <Glyph icon="machine" />
            {a.machine.amount}
            <sup>×{a.machine.stages}</sup>
          </span>
        </button>
      )}
      {classic && !!relics.length && (
        <button
          type="button"
          className="status"
          data-relics=""
          aria-label={'유물 ' + speech(relicHelp)}
          {...help('relics', { title: '유물 · 전투마다 한 번', text: relicHelp })}
        >
          <span data-surface="light">
            {relics.map((id) => (
              <RelicArt key={id} id={id} used={a.usedRelics.includes(id)} />
            ))}
            {relics.filter((id) => !a.usedRelics.includes(id)).length}/{relics.length}
          </span>
        </button>
      )}
      {!!timing.length && (
        <button
          type="button"
          className="status"
          data-delayed=""
          aria-label={'대기 중 ' + speech(separate(timing))}
          {...help('pending', { title: '대기 중', text: separate(timing) })}
        >
          <span data-surface="light">
            <Glyph icon="reserve_guard" />
            {timing.length}
          </span>
        </button>
      )}
    </div>
  )
}

type Spent = { dodgeSpent?: number; partsSpent?: number; heatSpent?: number; momentumSpent?: number }
export function Meters({ s, forecast }: { s: CombatState; forecast?: Spent }) {
  const p = s.student
  return (
    <div className="course-meters">
      {!!p.parts &&
        status(
          'parts',
          p.parts + (s.lesson09 ? ' / 6' : ' / 4'),
          'parts',
          '',
          'student',
          s.lesson09 ? '전투 중 6개까지 남습니다.' : '다음 턴에도 남아요. 최대 4개예요.',
          forecast?.partsSpent,
        )}
      {s.lesson09?.science092 ? (
        <Heat092 s={s} />
      ) : (
        !!p.heat &&
        status(
          'heat',
          p.heat + (s.lesson09 ? ' / 5' : ' / 3'),
          'heat',
          '',
          'student',
          s.lesson09
            ? '다음 턴에도 유지됩니다. 최대 5.'
            : '열 3으로 턴을 마치면 열이 사라지고 다음 턴 정신력이 1 줄어요.',
          forecast?.heatSpent,
        )
      )}

      {(s.ruleset === 'run-0.9.3' || s.ruleset === 'run-0.9.4') && !!s.lesson09?.bank.strength093 && (
        <button
          type="button"
          className="status"
          data-resource="strength093"
          aria-label={'공격력 ' + s.lesson09.bank.strength093}
          {...help('strength093', {
            title: '공격력 +' + s.lesson09.bank.strength093,
            text: '이번 전투 동안 직접 공격 한 타마다 더합니다.',
          })}
        >
          <span data-surface="light">
            <Glyph icon="attack" />+{s.lesson09.bank.strength093}
          </span>
        </button>
      )}
      {s.ruleset !== 'run-0.9.3' &&
        s.ruleset !== 'run-0.9.4' &&
        !!p.momentum &&
        (isCourseRuleset(s.ruleset) || Object.values(s.cards).some((c) => c.id === 'PE04')) &&
        status(
          'momentum',
          p.momentum + (s.lesson09 ? ' / 4' : ' / 3'),
          'momentum',
          '',
          'student',
          s.lesson09
            ? '다음 턴에도 유지됩니다. 최대 4.'
            : '공격 카드 한 장마다 1씩, 이번 턴 최대 3까지 모아요.',
          forecast?.momentumSpent,
        )}
    </div>
  )
}
export function Resources({ s, forecast }: { s: CombatState; forecast?: Spent }) {
  const p = s.student,
    b = isCourseRuleset(s.ruleset)
  const named = (key: string) => Object.values(s.cards).some((c) => c.id === key)
  const reserved = s.enemies.find((e) => e.instanceId === p.reserve?.target)
  return (
    <div className="resources">
      <Student07 s={s} />
      <Manuscript s={s} />
      <CurrentEffects s={s} />
      {!!p.dodge &&
        status(
          'dodge',
          p.dodge,
          'dodge',
          '',
          'student',
          '한 타를 피하고 방어를 아껴요.',
          forecast?.dodgeSpent,
        )}
      {s.confiscated?.map((uid) => {
        const name = cardName(s.cards[uid].id, s.ruleset, s.cards[uid].upgrade)
        return (
          <button
            className="status"
            key={uid}
            data-confiscated={uid}
            aria-label={name + ' 압수 1턴'}
            {...help('confiscated-' + uid, {
              title: '압수 1턴',
              titleTone: 'control',
              text: name + ' · 턴이 끝나면 버림 더미로 돌아가요.',
              icon: 'confiscated',
            })}
          >
            <span data-surface="light" data-tone="control">
              <Glyph icon="confiscated" />
              압수 1턴
            </span>
          </button>
        )
      })}
      {p.primed && status('prime', '×2')}
      {!!p.amplifiable && named('EN02') && status('amplify', p.amplifiable)}
      {p.counter && status('counter', p.counter.amount)}
      {p.reserve && status('reserve', p.reserve.cap, 'reserve', reserved ? enemies[reserved.id].name : '')}
      {!!(p.report || p.nextBlock) &&
        status(
          'insurance',
          p.nextBlock || '…',
          'reserve_guard',
          p.nextBlock
            ? ['다음 턴 ', part('guard', '방어 ' + p.nextBlock)]
            : ['다음 ', part('pay', '체력 지불'), ' 대기'],
        )}
      {p.chair &&
        status('device', p.chair.stages, 'device', [
          part('guard', '방어 ' + p.chair.amount),
          ' · 남은 적 단계 ' + p.chair.stages,
        ])}
      {p.launcher && status('launcher', p.launcher.amount, 'counter')}
      {b &&
        s.ruleset !== 'run-0.9.3' &&
        s.ruleset !== 'run-0.9.4' &&
        hasSubject(s, 'PE') &&
        comeback(p) &&
        status(
          'comeback',
          '역전',
          'comeback',
          p.hp * 2 <= p.maxHp
            ? '체력 절반 이하'
            : (p.lastLoss ?? 0) >= 8
              ? '직전 손실 ' + p.lastLoss
              : '작전 시간 · 이번 턴',
        )}
      {p.attackLocked && status('finish', '')}
    </div>
  )
}
export function EnemyStatus({ s, e }: { s: CombatState; e: Enemy }) {
  if (isAscentRuleset(s.ruleset)) return <Confirmed e={e} s={s} />
  const id = e.instanceId
  const modern = isCourseRuleset(s.ruleset)
  return (
    <div className="enemy-status">
      {e.burn && (
        <button
          type="button"
          className="status"
          data-resource="burn"
          aria-label={'화상 ' + e.burn.amount + ' · ' + e.burn.turns + '회 남음'}
          {...help(id + '-burn', {
            title: '화상 ' + e.burn.amount + ' · ' + e.burn.turns + '회 남음',
            titleTone: 'dot',
            icon: 'burn',
            text: ['행동 전에 ', part('dot', e.burn.amount + ' 피해'), '를 받아요. 방어부터 깎아요.'],
          })}
        >
          <span data-surface="light" data-tone="dot">
            <Glyph icon="burn" />
            {e.burn.amount}
            <sup>×{e.burn.turns}</sup>
          </span>
        </button>
      )}
      {(e.application || e.applicationNext) && (
        <button
          className="status"
          type="button"
          data-application={e.application ? 'now' : 'next'}
          {...help(id + '-application', {
            title: e.application ? '응용' : '다음 주기 응용',
            text:
              e.id === 'teacher'
                ? '첫 카드가 공격이면 기록을 돌려준다.'
                : e.id === 'science'
                  ? '첫 두 공격의 원형이 같으면 둘째 눈금이 잠긴다.'
                  : e.id === 'technology'
                    ? ['지지대 내구 14 · 철거 시 ', part('hit', '12 피해')]
                    : ['스파이크 ', part('hit', '9×2 피해', '9씩 2회 피해'), ' · 두 타의 손실을 합산'],
          })}
        >
          <span data-surface="light">{e.application ? '★ 응용' : '☆ 다음'}</span>
        </button>
      )}
      {e.id === 'candy' && (
        <button
          className="status"
          type="button"
          aria-label="분열 · 쓰러지면 두 조각"
          {...help(id + '-split', {
            title: '분열',
            icon: 'split',
            text: '쓰러지면 두 조각 · 초과 피해는 왼쪽부터',
          })}
        >
          <span>
            <Glyph icon="split" />
            ×2
          </span>
        </button>
      )}
      {!!e.openingTurns &&
        status(
          'opening',
          e.openingTurns,
          'opening',
          (e.openingTurns === 2 ? '다음 턴까지' : '이번 턴까지') + ' · 반격과 예약은 제외',
          id,
        )}
      {modern &&
        e.id === 'science' &&
        e.beaker !== undefined &&
        status(
          'beaker',
          e.lockedBeaker ? '잠김 ' + e.beaker : e.beaker,
          'beaker',
          e.application && e.stamps?.length === 1 ? '같은 카드를 또 쓰면 둘째 칸 잠김' : '학생 열과 별개',
          id,
        )}
      {modern &&
        e.id === 'teacher' &&
        e.intent === 'return' &&
        status(
          'note',
          e.note ?? 0,
          e.application ? 'slot1' : 'slot2',
          e.revision === undefined
            ? e.application
              ? '첫 카드를 공격으로'
              : '두 번째 카드를 공격으로'
            : e.revision
              ? '반환 성공'
              : '반환 실패',
          id,
        )}
      {modern &&
        s.config.encounter === 'EXAM' &&
        e.id !== 'stand' &&
        !!pressure(s.turn) &&
        status('deadline', '+' + pressure(s.turn), 'pressure', '첫 타 가산', id)}
    </div>
  )
}
const visitorGlyph: Partial<Record<VisitorMove, string>> = {
  crust: 'crust',
  simmer: 'crust',
  splash: 'studs',
  slide: 'studs',
  shred: 'shred',
  rebind: 'shred',
  sweep: 'sweep',
  dust: 'sweep',
  bookmark: 'lost',
  spoiler: 'lost',
  pledge: 'saveEnergy',
  rally: 'useEnergy',
  buzz: 'sting',
  sting: 'sting',
  mirror: 'mirror',
  freestyle: 'prime',
  meter: 'meter',
  speed: 'rush',
  skid: 'rush',
  cushion: 'cue',
  chalk: 'cue',
}
export function Intent({
  s,
  e,
  lit,
  preview,
  counts,
}: {
  s: CombatState
  e: Enemy
  lit: boolean
  preview?: CombatState
  counts?: { handCount?: number; playedCount?: number }
}) {
  const m = e.intent
  const b = isCourseRuleset(s.ruleset)
  if (e.sleeping || (!m && e.id !== 'stand')) return null
  const next = preview?.enemies.find((x) => x.instanceId === e.instanceId)
  const view = next?.hp && preview ? preview : s
  const shown = view === s ? e : next!
  const projected = view === s && m !== 'powder' ? undefined : counts
  const { p, h, warning, effects, label, cancelled } = intentCopy(view, shown, projected)
  const fatal = 'reason' in p && (p.reason === 'burn' || p.reason === 'machine') ? p.reason : undefined
  const n = amounts(p.hits)
  const icon =
    m === 'redLine'
      ? 'redLine'
      : m === 'powder'
        ? 'dust'
        : m === 'echo'
          ? 'echo'
          : p.cancelled && !fatal
            ? 'broken'
            : isVisitorMove(m)
              ? (visitorGlyph[m] ?? 'blade')
              : m === 'charge'
                ? 'charge'
                : m === 'fall'
                  ? 'fall'
                  : p.block && !p.hits.length
                    ? 'outline'
                    : m === 'noise'
                      ? 'noise'
                      : m === 'rush' || m === 'weakRush'
                        ? 'rush'
                        : e.id === 'stand'
                          ? 'device'
                          : 'blade'
  return (
    <button
      type="button"
      className="intent"
      data-lit={lit}
      data-note={e.note}
      data-move={m ?? 'stand'}
      data-danger={h.danger}
      data-cancelled={cancelled || undefined}
      data-surface="light"
      data-weak={m === 'charge' && p.next <= 10}
      data-testid={'intent-' + e.instanceId}
      aria-label={label}
      {...help(e.instanceId + '-intent', {
        title: h.title,
        action: h.action,
        effect: effects,
        typeLabel: h.badge,
        text: warning,
        icon,
      })}
    >
      {m === 'return' && !b ? (
        <>
          <Glyph icon="return" />
          <Effect kind="resource">{e.note ?? 0}</Effect>
        </>
      ) : (
        <>
          <span className="now">
            <span className="move-symbol" data-cut={cancelled || undefined}>
              <Glyph icon={icon} />
            </span>
            {!cancelled && !!warning.length && p.candidates.length > 1 && (
              <sup className="conditional" aria-hidden="true" />
            )}
            <span className="intent-value" key={n + '-' + p.block + '-' + p.next}>
              {fatal ? (
                <Effect kind={fatal === 'burn' ? 'dot' : 'hit'}>
                  <Glyph icon={fatal} />
                </Effect>
              ) : m === 'charge' || m === 'meter' ? (
                <>
                  <sup>다음</sup>
                  <Effect kind="hit">{p.next}</Effect>
                </>
              ) : cancelled ? (
                <Effect kind="quiet">취소</Effect>
              ) : p.hits.some((x) => x > 0) ? (
                <Effect kind="hit">{n}</Effect>
              ) : p.block ? (
                <Effect kind="guard">{p.block}</Effect>
              ) : null}
            </span>
            {!fatal && !!p.hits.length && !!p.block && (
              <span className="next-block">
                <Glyph icon="outline" />
                <Effect kind="guard">{p.block}</Effect>
              </span>
            )}
            {!fatal && m === 'example' && <Glyph icon="note" />}
          </span>
          {!fatal && b && m === 'charge' && (
            <span className="gauge" data-met={(shown.chargeLoss ?? 0) >= (shown.threshold ?? 14)}>
              {shown.chargeLoss ?? 0}/{shown.threshold ?? 14}
            </span>
          )}
          {!fatal && m === 'powder' && (
            <span className="powder-meter" data-dust={shown.dust} aria-hidden="true">
              {[1, 2, 3].map((i) => (
                <i
                  key={i}
                  data-dust-slot={i === 3 ? '' : undefined}
                  data-used={(p.progress ?? 0) >= i}
                  data-alert={i === 3 && (p.progress ?? 0) === 2}
                >
                  {i === 3 &&
                  ((view.config.encounter === 'GRADING' &&
                    view.enemies.some((x) => x.id === 'paper' && x.marked)) ||
                    shown.dust === 'cancelled') ? (
                    <Glyph icon="redLine" />
                  ) : null}
                </i>
              ))}
            </span>
          )}
        </>
      )}
    </button>
  )
}

/** No pattern, tentative target or hidden follow-up crosses this boundary. */
export function Intent05({
  id,
  now,
  s,
  e,
}: {
  id: string
  now: ReturnType<typeof currentLabel>
  s: CombatState
  e: Enemy
}) {
  const { label, hits, block, heavy, cancelled, icon } = now
  const hit = !cancelled && hits.some((n) => n > 0)
  const value = hit ? amounts(hits).replaceAll('+', ' + ') : ''
  const penalty = s.exam09?.pending?.ok === false && e.intent === 'grade' && hit
  return (
    <button
      type="button"
      className="intent current-intent"
      data-testid={'intent-' + id}
      data-heavy={heavy || undefined}
      data-cancelled={cancelled || undefined}
      data-surface="light"
      aria-label={label}
      {...help(id + '-intent', {
        title: label,
        text: '',
        typeLabel: now.typeLabel,
        action: now.action,
        effect: now.effect,
        icon,
      })}
    >
      {!(s.festival?.exam && !e.intent) && (
        <span className="now" key={label + heavy}>
          <span className="move-symbol" data-cut={cancelled || undefined}>
            <Glyph icon={icon} />
          </span>
          {s.ruleset === 'run-0.9.4' && s.config.encounter === 'CAMPUS_TEAM' && e.id === 'cleat' && (
            <Glyph icon={cancelled ? 'broken' : 'chain'} />
          )}
          {hit && <Effect kind="hit">{value}</Effect>}
          {penalty && (
            <span className="penalty09" aria-hidden="true">
              {[1, 2, 3].map((i) => (
                <i key={i} data-done={i <= (s.exam09?.shownHits ?? 0) || undefined} />
              ))}
            </span>
          )}
          {!cancelled && block > 0 && (
            <Effect kind="guard">
              {hit && <Glyph icon={s.festival ? 'guard06' : 'guard'} />}
              {block}
            </Effect>
          )}
        </span>
      )}
      <Question07 s={s} e={e} />
      <ExamPaper s={s} e={e} />
    </button>
  )
}

function Status05({
  name,
  value,
  icon,
  tone = 'resource',
  openingFor,
  text,
  remaining,
  id,
}: {
  name: string
  value?: number | string
  icon: string
  tone?: Tone
  openingFor?: string
  text: string | Line
  remaining?: number
  id: string
}) {
  const title = remaining ? name : [name, value].filter((x) => x !== undefined).join(' ')
  return (
    <button
      className="status"
      data-resource={id}
      data-opening={openingFor}
      data-note={id === 'note' ? value : undefined}
      type="button"
      aria-label={[title, typeof text === 'string' ? text : speech(text)].join(', ')}
      {...help(id, { title, icon, text })}
    >
      <span data-surface="light" data-tone={tone}>
        <Glyph icon={icon} />
        {value}
        {remaining && <small>·{remaining}회</small>}
      </span>
    </button>
  )
}

function Confirmed({ e, s }: { e: Enemy; s: CombatState }) {
  const target = name094(s.config.encounter, e.id) ?? enemies[e.id].name
  const kind = e.id === 'korean' ? e.recordedKind : e.id === 'music' ? e.thirdKind : undefined
  const role = kind === 'ATTACK' ? '공격' : kind === 'BLOCK' ? '방어' : '유틸'
  return (
    <div className="enemy-status">
      <Record07 s={s} e={e} />
      <FacultyMarks s={s} e={e} />
      {e.burn && (
        <Status05
          id="burn"
          name="화상"
          tone="dot"
          icon="burn"
          value={e.burn.amount}
          remaining={e.burn.turns}
          text={[
            target + ' 행동 전마다 ',
            part('dot', e.burn.amount + ' 피해'),
            ' · ' + e.burn.turns + '회 남음',
          ]}
        />
      )}
      {!!e.openingTurns && (
        <Status05
          id="opening"
          openingFor={e.instanceId}
          name="빈틈"
          tone="debuff"
          icon="opening"
          value={e.openingTurns}
          text={[
            target + ' · ',
            part('debuff', '직접 공격으로 받는 피해 +50%'),
            ' · ' + e.openingTurns + '턴 남음',
          ]}
        />
      )}
      {e.id === 'science' && e.beaker !== undefined && (
        <Status05
          id="beaker"
          name="비커"
          value={e.beaker}
          text={'남은 ' + e.beaker + '칸 · 한 칸마다 폭발 피해 +8'}
          icon="beaker"
        />
      )}
      {e.id === 'teacher' && !!e.note && (
        <Status05
          id="note"
          name="기록"
          value={e.note}
          text="예문을 방어해 막은 양을 최대 8까지 기록한다."
          icon="note"
        />
      )}
      {kind && (
        <Status05
          id={e.id === 'korean' ? 'record' : 'score'}
          name={'기록 · ' + role}
          text={
            e.id === 'korean'
              ? '처음 낸 카드의 종류를 기록한다.'
              : '세 번째로 낸 카드의 종류가 합주 타수를 정한다.'
          }
          icon={kind.toLowerCase()}
          tone="ink"
        />
      )}
      {e.dust === 'pending' && (
        <Status05
          id="powder"
          name="가루"
          text="이번 가루 공격이 시작되면 1장을 덜 뽑는다."
          tone="debuff"
          icon="dust"
        />
      )}
      {!!e.marked && (
        <Status05
          id="mark"
          name={e.id === 'paper' ? '빨간 줄' : '책갈피'}
          text={e.id === 'paper' ? '표시된 카드를 손에 남기면 1턴 동안 압수한다.' : '손패에 표시된 카드 1장.'}
          tone="debuff"
          icon={e.id === 'paper' ? 'redLine' : 'lost'}
        />
      )}
    </div>
  )
}

function Manuscript({ s }: { s: CombatState }) {
  const sheet = s.advanced?.manuscript
  if (!sheet) return null
  const attack = sheet.kind === 'ATTACK'
  const title = (sheet.saved ? '보관한 ' : '') + '원고 · ' + (attack ? '공격 ' : '방어 ') + sheet.value
  return (
    <button
      type="button"
      className="status manuscript"
      data-resource="manuscript"
      data-saved={sheet.saved}
      aria-label={title}
      {...help('manuscript', { title, text: term(sheet.saved ? '보관' : '원고') })}
    >
      <span data-tone={attack ? 'hit' : 'guard'} data-surface="light">
        <Glyph icon="note" />
        <Glyph icon={attack ? 'blade' : 'guard'} />
        {sheet.value}
        {sheet.saved && <Glyph icon="bookmark" />}
      </span>
    </button>
  )
}

export function Beats({ s }: { s: CombatState }) {
  if (!isAscentRuleset(s.ruleset) || !hasSubject(s, 'MU')) return null
  // A full cassette stays lit until the next card. Automatic hits spend no beat.
  const count = s.played.length
  const beat = count + (s.dawn?.music ? 2 : 0)
  const filled = s.lesson09 ? beat09(s.lesson09) : beat ? ((beat - 1) % 3) + 1 : 0
  const rest = count === 2 && s.advanced?.rest
  const label = (s.lesson09 ? '다음 박자 ' : '박자 ') + filled + ' / 3' + (rest ? ' · 쉼표' : '')
  return (
    <button
      type="button"
      className="beats"
      data-resource="beats"
      data-beat={filled}
      aria-label={label}
      {...help('beats', {
        title: label,
        text: s.lesson09
          ? '다음에 내는 카드의 박자입니다. 턴이 끝나도 이어집니다.'
          : term(rest ? '쉼표' : '박자'),
      })}
    >
      <i />
      {[1, 2, 3].map((n) => (
        <b key={n} data-on={n <= filled}></b>
      ))}
      <i />
      {rest && (
        <svg viewBox="0 0 16 18" aria-hidden="true">
          <path d="M6 1l6 5-4 3 4 4q-8-3-5 4l-4-5 5-2-4-4 5-1Z" fill="currentColor" />
        </svg>
      )}
    </button>
  )
}

export function RelicRail({
  s,
  expanded = false,
  open,
}: {
  s: CombatState
  expanded?: boolean
  open?: () => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [capacity, fit] = useState(0)
  useLayoutEffect(() => {
    const rail = ref.current
    if (!rail || expanded) return
    const measure = () => fit(Math.floor(rail.clientWidth / 44))
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(rail)
    return () => observer.disconnect()
  }, [expanded])
  const a = s.advanced
  if (!a || !isBuildRuleset(s.ruleset)) return null
  const special = s.runConfig?.majorRelic
  const base = s.runConfig?.relics ?? []
  const relics = special ? [special, ...base.filter((id) => id !== special)] : base

  const visible = expanded || capacity >= relics.length ? relics.length : Math.max(0, capacity - 1)
  return (
    <div
      ref={ref}
      className={expanded ? 'relic-book' : 'current-effects relic-rail'}
      data-count={relics.length}
    >
      {relics.slice(0, visible).map((id) => {
        const relic = relicView(id, s.ruleset),
          g = s.gifts091
        const cap = g
          ? (({ B12: 2, B21: 3, B22: 1 } as Record<string, number>)[id] ?? relic.usesPerBattle)
          : 1
        const count = g?.counts[id] ?? 0
        const used = g ? !!cap && count >= cap : a.usedRelics.includes(id)
        const enabled = g && manual091.includes(id)
        const marked = !!g?.selected[id]
        const disabled =
          enabled &&
          !marked &&
          (id === 'B12'
            ? !validUse091(s, { kind: 'RELIC_USE', rev: s.rev, id, uids: [] })
            : !giftOptions091(s, id).length)
        const extra =
          g && id === 'B25'
            ? '충전 ' + (g.cassette094 ?? 1) + '/2'
            : g && id === 'B12'
              ? '잔액 ' + ((s.runConfig?.cash091 ?? 0) - (s.spent091 ?? 0)) + '원'
              : g && id === 'B17'
                ? g.lastSubjects.map((k) => subjects[k]).join(' → ')
                : g
                  ? deckInfo091(
                      id,
                      s.runConfig!.deck,
                      s.runConfig!.bindings091?.B19,
                      s.runConfig!.cash091,
                      s.ruleset,
                    )
                  : ''
        const detail = g ? extra : used || isAscentRuleset(s.ruleset) ? '' : missingPrerequisite(s, id)
        const title = g
          ? relic.displayName +
            ' · ' +
            (cap ? Math.max(0, cap - count) + '회 남음' : relicListing(s.ruleset)[id].limit) +
            (marked ? ' · 예약됨' : '')
          : relic.displayName +
            ' · 전투당 1회 · ' +
            (isAscentRuleset(s.ruleset)
              ? used
                ? '발동함'
                : '발동 전'
              : used
                ? '사용함'
                : detail
                  ? '현재 조건 미충족'
                  : '준비')
        const text = authored(relic.effectText)
        return (
          <button
            key={id + '-' + count}
            type="button"
            className="status"
            aria-pressed={enabled ? marked : undefined}
            aria-disabled={disabled || undefined}
            data-relic={id}
            data-special={special === id || undefined}
            data-used={used}
            data-relic-state={used ? 'used' : (g ? disabled : detail) ? 'unmet' : 'ready'}
            aria-label={[title, speech(text), detail].filter(Boolean).join(' · ')}
            {...(expanded ? {} : help(id, { title, text, detail }))}
          >
            <span data-surface="light">
              <RelicPicture id={id} used={used} />
              {g && id === 'B25' && (
                <b className="mixer091" aria-hidden>
                  {g.cassette094 ? '●○' : '○○'}
                </b>
              )}
              {id === 'B17' && !!g?.lastSubjects.length && (
                <b className="mixer091" aria-hidden="true">
                  {[...g.lastSubjects]
                    .reverse()
                    .map((k, i) =>
                      i && (k === g.lastSubjects[1] || g.used.back) ? null : (
                        <MintIcon key={i} name={`Subject.${k as Subject07}`} size={14} />
                      ),
                    )}
                </b>
              )}
              {g ? (
                <b className="uses091" aria-hidden="true">
                  {cap ? '·'.repeat(Math.max(0, cap - count)) : ''}
                </b>
              ) : (
                <i aria-hidden="true" />
              )}
            </span>
            {expanded && (
              <span className="relic-description">
                <strong>{title}</strong>
                <span>{speech(text)}</span>
                {detail && <small>{detail}</small>}
              </span>
            )}
          </button>
        )
      })}
      {visible < relics.length && (
        <button
          type="button"
          onClick={open}
          data-testid="relic-list"
          aria-label={'보유 유물 전체 ' + relics.length + '개'}
        >
          +{relics.length - visible}
        </button>
      )}
    </div>
  )
}
