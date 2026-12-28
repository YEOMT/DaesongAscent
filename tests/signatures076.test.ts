import { writeFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { attackIds076 } from '../src/presentation/v076/ids076'
import { recipes, prepare076 } from '../src/presentation/v076/stage'
import { storyboard } from '../src/presentation/timeline'
import { applyCommand, effectiveCard, runRuleset071 } from '../src/core'
import { cards073 } from '../src/presentation/profiles073'
import { prepare076 as fixture } from './verify076-fixtures'
import specs from '../docs/brief/v0.7.6/data/attacks.json'

test('161개 공용 판정 ID와 준비·전개·접촉·회수 SVG의 형태를 독립적으로 대조한다', () => {
  const ids = Object.keys(cards073).filter(
    (id) => effectiveCard(id, 0, undefined, runRuleset071).kind === 'ATTACK',
  )
  expect(ids.sort()).toEqual([...attackIds076].sort())
  expect(Object.keys(recipes).sort()).toEqual(ids)
  const fronts = new Set<string>(),
    ends = new Set<string>()
  const strips: Record<string, string[]> = {}
  for (const id of attackIds076) {
    const { s, cmd } = fixture({ id, hero: 'girl', fixture: 'full', duo: true })
    let before = s,
      result = applyCommand(s, cmd!)
    if (!result.ok) throw new Error(id)
    if (id === 'HO20') {
      before = result.state
      const wait = before.festival!.pending!
      result = applyCommand(before, {
        kind: 'DISCARD',
        uids: wait.candidates.slice(0, wait.max),
        rev: before.rev,
      })
      if (!result.ok) throw new Error(id)
    }
    const script = storyboard(before, result.events, result.state)
    const cut = script.cuts.find((c) => c.id === id)!
    const start = cut.start,
      contact = start + cut.impact
    // Isolate one representative target. The Battle harness separately tests
    // the full timing, camera and simultaneous receiver list.
    const hit = cut.hits[0]
    const draw = prepare076(
      cut,
      before,
      [{ at: contact, hold: 36, strikes: hit ? [{ ...hit, damage: 10, hpAfter: 80 }] : [] }],
      cut.impact * 0.62,
    )!
    const silhouettes: string[] = []
    const frames = [0.06, 0.23, 0.4, 0.55, 0.7, 0.84, 0.98].map((x) => x * cut.impact)
    frames.push(...[0, 13, 31, 50, 104].map((x) => cut.impact + x))
    for (const t of frames) {
      let body = ''
      draw(
        start + t,
        true,
        false,
        false,
        1,
        { x: 0, y: 0 },
        { x: -34, y: 20 },
        () => undefined,
        () => ({ x: 196, y: -2 }),
        () => ({ x: 196, y: 90 }),
        (_p, _unit, _, art) => {
          body += art
        },
      )
      expect(body, id + ' ' + t).not.toMatch(/NaN|undefined|Infinity/)
      const mono = body.replace(/#[a-f0-9]{6}/gi, '#222222').replace(/ opacity="[^"]*"/g, '')
      silhouettes.push(mono)
    }
    strips[id] = silhouettes
    expect(silhouettes.slice(0, 7).some(Boolean), id).toBe(true)
    expect(silhouettes.slice(7, 11).some(Boolean), id).toBe(true)
    if (id !== 'HI15') fronts.add(silhouettes.slice(0, 7).join(''))
    if (specs.find((x) => x.id === id)!.rarity === '전설') {
      expect(silhouettes[11], id).toBeTruthy()
      expect(silhouettes[11], id).not.toEqual(silhouettes[8])
      ends.add(silhouettes[11])
    }
  }
  if (process.env.SHAPES076) writeFileSync(process.env.SHAPES076, JSON.stringify(strips))
  expect(fronts.size).toBe(160)
  expect(ends.size).toBe(18)
})
