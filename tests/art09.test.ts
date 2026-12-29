import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { row09, description09, efficiency09 } from '../src/content/cards09'
import { runRuleset08, runRuleset09, effectiveCard, createRunBattle } from '../src/core'
import { cardView, Card041, handView } from '../src/ui/Card041'
import { project074 } from '../src/ui/live041'
import { cardArt09 } from '../src/ui/mintCassette/integration/cardArt09'
import { mintURL } from '../src/ui/mintCassette/integration/assets'
import { authored, speech } from '../src/ui/Effects'

const cards = 'src/ui/mintCassette/mint/cards/'
const ids = Object.keys(row09).sort()
it('실물 손패가 식, 현재 박자, 보색 반전과 할인 후 비용을 읽고 전투 상태를 보존한다', () => {
  const s = createRunBattle({
    ruleset: runRuleset09,
    period: 20,
    subject: 'MA',
    encounter: 'EXAM',
    seed: 12,
    hp: 80,
    openingEnergy: 5,
    deck: ['MA01', 'MU01', 'BA02', 'KO05', 'BA03', 'BA01', 'BA02'].map((id, i) => ({
      id,
      uid: 'c' + i,
      upgrade: 0,
    })),
  })
  s.hand = ['c0', 'c1', 'c2', 'c3', 'c4']
  s.draw = ['c5', 'c6']
  s.lesson09!.expression = [0, 1]
  s.lesson09!.beat = 3
  s.lesson09!.paint = 'AR16'
  s.cards.c0.discount = 1
  const before = structuredClone(s)
  const view = (uid: string) => handView(s, uid, { uid })
  expect(view('c0').cost).toBe(row09.MA01.cost - 1)
  expect(project074(s, 'c0').damage?.hits).toEqual([25])
  expect(view('c1').context).toBe('현재 3박')
  expect(view('c2').target).toBe('적 하나')
  expect(view('c3').target).toBe('나')
  expect(s).toEqual(before)
})
const newArt =
  'KO02 MA04 MA05 MA06 MA12 MA16 MA17 SC03 SC12 HI02 HI05 HI17 HI20 PE14 PE20 AR04 AR14 MU12 MU14 MU16 HO03 HO17 HO19 ET04 SO04 SO06'.split(
    ' ',
  )
const changed =
  'KO04 KO06 KO20 MA03 MA07 MA08 MA09 MA11 MA14 EN03 EN05 EN11 EN13 SC05 SC08 SC14 SC20 HI03 HI07 HI18 PE10 PE17 TE01 TE04 TE10 TE13 TE15 TE20 AR11 AR15 AR16 AR18 MU09 MU10 MU13 MU20 HO01 HO05 HO06 HO14 ET03 ET07 SO03 SO09 SO16'.split(
    ' ',
  )
const moved: Record<string, string> = {
  KO03: 'KO02',
  KO07: 'KO03',
  MA01: 'MA13',
  MA13: 'MA16',
  MA20: 'MA05',
  MU06: 'MU12',
  MU08: 'MU06',
}
const sha = (input: string) => createHash('sha256').update(input).digest('hex')
const digest = (id: string) => sha(readFileSync(cards + id + '.svg', 'utf8').replaceAll('\r\n', '\n'))

it('Art_240.csv 원본 지문과 Rev C 원화 162 유지, 7 이동, 45 수정, 26 신규', () => {
  expect(ids).toHaveLength(240)
  expect(sha(ids.map((id) => id + ':' + digest(id)).join('\n'))).toBe(
    '78ad499f4b27dd66ef2abce079d1074c4938f1173a8be0c3d1f484a223b1c983',
  )
  const painted = [...newArt, ...changed]
  expect(readdirSync(cards + 'rev09').sort()).toEqual(painted.map((id) => id + '.svg').sort())
  const originals = new Set(ids.map(digest))
  for (const id of ids) {
    const key = cardArt09(id, 'boy')
    expect(key).toBe(painted.includes(id) ? 'rev09/' + id : (moved[id] ?? id))
    expect(cardArt09(id, 'girl')).toBe(key)
    expect(mintURL('cards/' + key + '.svg')).toBeTruthy()
    if (painted.includes(id)) expect(originals.has(digest(key)), id).toBe(false)
  }
  expect(new Set(painted.map((id) => digest('rev09/' + id))).size).toBe(71)
  expect(cardArt09('BA01', 'girl')).toBe('BA01-girl')
})

it('240장의 원화·효과·등급·비용·강화가 같은 규칙판을 따른다', () => {
  for (const id of ids) {
    for (const upgrade of [0, 1] as const) {
      const identity = { id, upgrade, ruleset: runRuleset09 }
      const print = cardView(identity)
      expect(print.name).toBe(row09[id].name + (upgrade ? '+' : ''))
      expect(print.cost).toBe(effectiveCard(id, upgrade, undefined, runRuleset09).cost)
      expect(print.row.rarity).toBe(row09[id].rarity)
      expect(speech(authored(print.detail)), id).toBe(description09(id, upgrade))
      expect(print.hand.length).toBeGreaterThan(0)
      if (upgrade && !efficiency09(id))
        expect(print.hand, id).not.toEqual(cardView({ ...identity, upgrade: 0 }).hand)
      const art = renderToStaticMarkup(createElement(Card041, identity))
      expect(art).toContain('data-mint-art="' + cardArt09(id, 'boy') + '"')
      expect(art).toContain('data-grade="' + row09[id].rarity + '"')
      expect(art).not.toContain('data-art-error')
    }
    const old = renderToStaticMarkup(createElement(Card041, { id, ruleset: runRuleset08 }))
    expect(old).toContain('data-mint-art="' + id + '"')
  }
})
