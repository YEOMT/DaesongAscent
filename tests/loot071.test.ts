import { expect, it } from 'vitest'
import { blankProfile, fullXp07, start071, subjects07, partner05 } from '../src/run'
import { grade071, weights071, offer071, eliteRelics071, reward071 } from '../src/run/loot071'
import { reroll06, strictRarity } from '../src/run/reward06'
import { openSchool05, schoolStep05 } from '../src/run/school05'
import faces from '../src/ui/v041/data/cards.ui.json'

function student() {
  const p = blankProfile('loot')
  p.xp = fullXp07(p.xp)
  for (const k of subjects07) p.xp[k] = 18
  const s = start071(710, 'school', p)
  s.enrolled = ['MU']
  s.currentTeacher = 'MU'
  s.starterId = 'MU01'
  s.visitId = 'school-1'
  s.floor = s.period = 1
  return s
}
it('정규 240장 등급, 고정 첫 제안과 불운 보정 제외', () => {
  const s = student()
  expect(s.unlockedCardIds).toHaveLength(240)
  for (const id of s.unlockedCardIds) {
    if (Object.hasOwn(faces, id)) expect(strictRarity(id)).toBe(faces[id as keyof typeof faces].rarity)
    expect(['일반', '고급', '희귀', '전설']).toContain(strictRarity(id))
  }
  expect(() => strictRarity('BLANK')).toThrow()
  s.legendaryMiss = 8
  s.rareDrought = 3
  const offer = reward071(s, false)
  expect(offer.cards).toContain(partner05(s))
  expect([s.legendaryMiss, s.rareDrought]).toEqual([8, 3])
})
it('4회째 희귀 보장, 5~9회 전설 상승과 희소 후보 동결', () => {
  const pool = ['일반', '고급', '희귀', '전설'].flatMap((rarity, i) =>
    [1, 2, 3].map((n) => ({ subject: 'MA', id: 'MA' + i + n, rarity })),
  )
  const req = {
    slots: ['MA', 'MA', 'MA'],
    pool,
    rolls: [0, 2000, 5000],
    picks: [0, 1, 2],
    guaranteeRoll: 5000,
    source: 'normal' as const,
  }
  let rareDrought = 0,
    legendaryMiss = 0
  for (let i = 1; i <= 9; i++) {
    const result = offer071({ ...req, rareDrought, legendaryMiss })
    expect(result.guaranteeIndex).toBe(i % 4 === 0 ? 1 : -1)
    expect(new Set(result.cards).size).toBe(3)
    expect(result.tiers[1]).toBe(i % 4 === 0 ? '희귀' : '일반')
    expect(weights071('normal', legendaryMiss)[3]).toBe(2 + Math.max(i - 4, 0))
    rareDrought = result.rareDrought
    legendaryMiss = result.legendaryMiss
  }
  expect(weights071('elite', legendaryMiss)).toEqual([15, 40, 33, 12])
  expect(weights071('shop', 8)).toEqual([35, 40, 20, 5])
  expect([5399, 5400, 8599, 8600, 9699, 9700].map((r) => grade071('normal', 4, r))).toEqual([
    '일반',
    '고급',
    '고급',
    '희귀',
    '희귀',
    '전설',
  ])
  expect(offer071({ ...req, rareDrought: 3, legendaryMiss: 4, rolls: [0, 9700, 0] })).toMatchObject({
    tiers: ['일반', '전설', '일반'],
    rareDrought: 0,
    legendaryMiss: 0,
  })
  expect(offer071({ ...req, rareDrought: 2, legendaryMiss: 5, pool: pool.slice(0, 1) })).toMatchObject({
    tiers: ['일반', null, null],
    rareDrought: 2,
    legendaryMiss: 5,
  })
})
it('4구간 매점 둘째 칸 강화와 일반전 다시 뽑기는 최초 제안만 집계한다', () => {
  const s = student()
  s.floor = s.period = 65
  s.stage = 4
  s.enrolled = ['MU', 'PE', 'EN', 'MA', 'AR']
  s.teachers = ['MA', 'AR']
  s.rareDrought = 3
  s.legendaryMiss = 4
  s.phase = 'SCHOOL'
  s.won = 5000
  const r = (s.room = openSchool05(s, 'shop'))
  expect(['MA', 'AR']).toContain(r.stock[0].slice(0, 2))
  expect(r.tiers).toEqual(r.stock.slice(0, 2).map(strictRarity))
  expect(schoolStep05(s, { kind: 'SCHOOL', action: 'BUY', visitId: s.visitId, id: r.stock[1] })).toBe('stay')
  expect(s.deck.at(-1)).toMatchObject({ id: r.stock[1], upgrade: 1 })
  expect([s.rareDrought, s.legendaryMiss]).toEqual([3, 4])
  delete s.room
  s.visitId = 'school-66'
  s.floor = s.period = 66
  s.phase = 'REWARD'
  s.reroll = true
  const old = (s.offer = reward071(s, false))
  const counts = [s.rareDrought, s.legendaryMiss, s.olderCursor]
  expect(reward071(s, false)).toEqual(old)
  expect(reroll06(s, old.id)).toBe(true)
  expect(s.offer.id).not.toBe(old.id)
  expect(s.offer.key).toBe(old.key)
  expect(s.offer.tiers).toEqual(s.offer.cards.map(strictRarity))
  expect(reroll06(s, old.id)).toBe(false)
  expect([s.rareDrought, s.legendaryMiss, s.olderCursor]).toEqual(counts)
})
it('정예 유물 두 칸은 중복·보유·이전 제안·한정품을 피하고 서로 다른 수강 과목을 우선한다', () => {
  const pool = ['R01', 'R07', 'R08', 'R09', 'R10', 'R11', 'R49', 'SP_EN'].map((id, i) => ({
    id,
    subject: i === 0 ? undefined : i < 4 ? ('EN' as const) : ('SC' as const),
    relevant: i > 0,
  }))
  expect(eliteRelics071(pool, ['R07', 'R10'], ['R08'], [0, 0])).toEqual(['R09', 'R11'])
  expect(eliteRelics071(pool.slice(-2), [], [], [0, 0])).toEqual([])
})
