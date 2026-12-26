import { describe, test, expect } from 'vitest'
import { challengeURL, readChallenge } from '../src/app/challenge'
import { visitorSlots, type VisitorEncounter } from '../src/content/visitors'
import {
  applyCommand,
  intentInfo,
  playOptions,
  preview,
  replay,
  validate,
  type CombatState,
  type Command,
} from '../src/core'
import { prepareVisitors } from '../src/core/visitors'
import { advance, createRecord, exportJSON, replayJSON } from '../src/persistence'
import { setup } from './adapter'

// The adapter replaces the shuffled hand, so retarget any opening bookmark.
function opening(encounter: VisitorEncounter, hand: string[], draw: string[] = []) {
  const s = setup({ encounter, hand, draw })
  prepareVisitors(s)
  return s
}

function intent(s: CombatState) {
  return intentInfo(s, s.enemies[0])
}

function playable(s: CombatState, uid?: string) {
  const cmd = playOptions(s, uid).find((c) => !validate(s, c))
  if (!cmd) throw new Error('사용할 수 없는 카드 ' + uid)
  return cmd
}

function end(s: CombatState): Command {
  return { kind: 'END_TURN', rev: s.rev }
}

// Compare the card preview, the new live icon and an actual end-turn resolution.
function play(s: CombatState, index = 0) {
  const cmd = playable(s, s.hand[index])
  const prediction = preview(s, cmd)
  if (!prediction.ok) throw new Error(prediction.error)
  const result = applyCommand(s, cmd)
  if (!result.ok) throw new Error(result.error)
  const after = result.state
  expect(prediction.enemies).toStrictEqual(after.enemies)
  expect(prediction.incoming.map((h) => h.raw - h.disrupted)).toEqual(intent(after).hits)
  const resolved = finish(after, intent(after).hits)
  expect(prediction.finalHp).toBe(resolved.student.hp)
  return after
}

function finish(s: CombatState, expected: number[]) {
  expect(intent(s).hits).toEqual(expected)
  const result = applyCommand(s, end(s))
  if (!result.ok) throw new Error(result.error)
  const hits = result.events.filter((e) => e.type === 'DAMAGE').filter((e) => e.target === 'student')
  expect(hits.map((h) => h.raw - h.disrupted)).toEqual(expected)
  return result.state
}

describe('교내외 몬스터의 조건부 행동', () => {
  test('코다리조림은 방어가 일부라도 남으면 강타하고, 깨지면 약해진 뒤 다시 양념을 두른다', () => {
    const s = opening('POLLOCK', ['BA01', 'PE01'])
    expect(s.enemies[0].block).toBe(12)
    const cracked = play(s)
    expect(cracked.enemies[0].block).toBe(3)
    finish(cracked, [16])
    const broken = play(cracked)
    expect(broken.enemies[0].block).toBe(0)
    const simmer = finish(broken, [4])
    expect(intent(simmer).block).toBe(12)
    const restored = finish(simmer, [9])
    expect(restored.enemies[0].block).toBe(12)
    finish(restored, [16])
  })

  test('축구화는 완전 방어·회피에만 넘어지고 1 피해라도 주면 이단 태클을 한다', () => {
    const s = opening('CLEAT', ['BA02', 'BA02', 'EN04'])
    const partial = play(s)
    const slide = finish(partial, [9])
    expect(slide.student.hp).toBe(s.student.hp - 1)
    finish(slide, [7, 7])
    for (const protectedState of [play(partial), play(s, 2)]) {
      const fallen = finish(protectedState, [9])
      expect(fallen.student.hp).toBe(s.student.hp)
      expect(intent(fallen).label).toContain('취소')
      const recovered = finish(fallen, [])
      expect(recovered.enemies[0].fallen).toBe(false)
      finish(recovered, [9])
    }
  })

  test('찢어진 교과서는 카드 수가 아니라 직접 타격마다 한 장씩 떼고 마지막 한 장을 남긴다', () => {
    const s = opening('TORN_BOOK', ['PE04', 'BA03'])
    finish(s, [5, 5, 5])
    finish(play(s, 1), [1, 5])
    const single = play(s)
    finish(single, [5])
    const rebind = finish(play(single), [1])
    const repaired = finish(rebind, [8])
    finish(repaired, [5, 5, 5])
  })

  test('빗자루는 드로우까지 반영한 버리기 전 손패를 네 장까지 세고 먼지 방어를 얻는다', () => {
    const s = opening('BROOM', ['TE01', 'TE01', 'EN01', 'TE01', 'TE01'], ['TE01'])
    finish(s, [16])
    const four = play(s)
    finish(four, [16])
    const three = play(four)
    finish(three, [13])
    const refilled = play(three)
    finish(refilled, [13])
    const dust = finish(play(play(refilled)), [7])
    expect(intent(dust).block).toBe(5)
    expect(finish(dust, [8]).enemies[0].block).toBe(5)
    finish(play(opening('BROOM', ['BA01'])), [4])
  })

  test('만화책은 첫 사용 가능 실물 카드만 표시하고 같은 이름의 다른 카드에는 보너스를 주지 않는다', () => {
    const s = opening('COMIC', ['EN03', 'BA01', 'BA01'], Array<string>(11).fill('BA02'))
    expect(s.enemies[0].marked).toBe(s.hand[1])
    const copy = play(s, 2)
    expect(copy.hand).toEqual(s.hand.slice(0, 2))
    finish(copy, [16])
    const recovered = play(copy, 1)
    expect(recovered.hand).toEqual([s.hand[0], s.draw[0]])
    expect(recovered.enemies[0].marked).toBeUndefined()
    const spoiler = finish(recovered, [6])
    const next = finish(spoiler, [6, 6])
    expect(next.enemies[0].marked).toBe(next.hand[0])
    finish(next, [16])
  })

  test('팻말의 절약과 전력 응원은 정신력 1과 0의 경계에서 서로 반대로 작동한다', () => {
    const cards = ['BA02', 'BA01', 'TE01']
    const pledge = opening('SIGN', cards, cards)
    const saved = play(play(pledge))
    expect(saved.student.energy).toBe(1)
    finish(play(saved), [16])
    const rally = finish(saved, [5])
    const oneLeft = play(play(rally))
    finish(oneLeft, [16])
    finish(play(oneLeft), [5])
  })

  test('말벌은 해당 턴의 공격 카드만 센다. 다단은 한 장이며 0비용 공격도 최대 5타까지 누적한다', () => {
    const s = opening('HORNET', ['BA01'], ['PE04', 'BA02', 'PE01', 'PE01', 'PE01', 'PE01'])
    const sting = finish(play(s), [7])
    finish(sting, [5])
    const double = play(sting)
    finish(double, [5, 5])
    const guard = play(double)
    finish(guard, [5, 5])
    const capped = play(play(play(guard)))
    finish(capped, [5, 5, 5, 5, 5])
    const buzz = finish(play(capped), [5, 5, 5, 5, 5])
    finish(finish(buzz, [7]), [5])
  })

  test('선배는 실제 단일 최대 피해만 모방하며 상한 24와 다음 턴 초기화를 지킨다', () => {
    const s = opening('SENIOR', ['PE04', 'BA01', 'PE01', 'SC01'])
    finish(s, [5])
    finish(play(s), [9])
    finish(play(s, 3), [24])
    const guarded = structuredClone(s)
    guarded.enemies[0].block = 3
    const reduced = play(guarded, 1)
    finish(reduced, [11])
    const smaller = play(reduced, 1)
    const freestyle = finish(smaller, [11])
    finish(finish(freestyle, [5, 5, 5]), [5])
  })

  test('택시는 시동 턴 비용만 다음 돌진에 더한다. 0비용·다음 턴 소비·급회전 후 초기화', () => {
    const s = opening('TAXI', ['PE01', 'BA03', 'BA02', 'BA01'], ['BA01', 'BA02'])
    expect(intent(s).label).toContain('돌진 10')
    const free = play(s)
    finish(finish(free, []), [10])
    const one = play(free)
    expect(one.enemies[0].disrupted).toBe(false)
    expect(intent(one).label).toContain('돌진 14')
    const five = play(play(one))
    expect(intent(five).label).toContain('돌진 30')
    const speed = finish(five, [])
    const skid = finish(play(speed), [30])
    const restart = finish(skid, [14])
    expect(intent(restart).label).toContain('돌진 10')
    finish(finish(restart, []), [10])
  })

  test('당구장 불량배는 방어 포함 정확히 세 장에서만 약해지고 네 번째 카드에 다시 세 번 친다', () => {
    const s = opening('HUSTLER', ['BA02', 'TE01', 'PE01', 'TE01'])
    const two = play(play(s))
    finish(two, [7, 7, 7])
    const three = play(two)
    const chalk = finish(three, [4])
    finish(play(three), [7, 7, 7])
    finish(finish(chalk, [11]), [7, 7, 7])
    const trick = opening('HUSTLER', ['BA01'], ['PE01', 'TE01', 'PE01', 'TE01', 'PE01'])
    const bank = finish(trick, [7, 7, 7])
    const pair = play(play(bank))
    finish(pair, [11])
    const triple = play(pair)
    finish(triple, [24])
    finish(play(triple), [11])
  })
})

test.each(Object.keys(visitorSlots) as VisitorEncounter[])(
  '%s 전투실 공유 시드와 턴 중 저장본은 명령·예고·피해까지 재현한다',
  (encounter) => {
    for (const seed of [0, 0xffffffff]) {
      const config = { deck: 'EN', encounter, seed } as const
      const url = challengeURL('https://example.org/play', config)
      if (!url) throw new Error('공유 주소 생성 실패')
      expect(readChallenge(new URL(url).search)).toEqual(config)
      let record = createRecord(config)
      expect(record.state.enemies.map((e) => e.id)).toEqual(visitorSlots[encounter])
      for (const step of ['PLAY', 'END_TURN', 'PLAY']) {
        const s = record.state
        const command = step === 'PLAY' ? playable(s) : end(s)
        const result = advance(record, command)
        if (!result.ok) throw new Error(result.error)
        record = result.record
        const restored = replayJSON(exportJSON(record))
        expect(restored).toStrictEqual(record)
        expect(replay(config, restored.commands)).toStrictEqual(record.state)
        expect(intent(restored.state)).toEqual(intent(record.state))
      }
    }
  },
)
