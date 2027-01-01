import { describe, expect, it } from 'vitest'
import { blankProfile, majorOptions, start093, type Subject07 } from '../src/run'
import { availability, eligible09, ready09 } from '../src/run/eligibility09'
import { capabilities091, internReady091, relicEligible091 } from '../src/run/eligibility091'
import { createGift091, giftTargets091 } from '../src/run/gifts091'
import { blankStudy092 } from '../src/run/study08'
import { addCard } from '../src/run/term'
import { steps092 } from '../src/run/unlock08'

const base = start093(93, 'eligibility', {
  ...blankProfile('eligibility'),
  study: { ...blankStudy092(), owned: steps092.map((n) => n.id) },
})
// Isolate each source. Extra defensive basics in the gift fixtures meet the
// permanent deck minimum but cannot accidentally unlock an offensive reward.
function course(
  ids: string[],
  relics: string[] = [],
  subjects: Subject07[] = ['PE', 'HI', 'KO', 'EN', 'MA'],
) {
  const s = structuredClone(base)
  s.deck = []
  s.floor = s.period = 81
  s.stage = 5
  s.local = 1
  s.enrolled = subjects
  s.relics = relics
  for (const id of ids) addCard(s, id, 'reward')
  return s
}
function gift(...ids: string[]) {
  const s = course([...ids, ...Array<string>(5).fill('BA02')], [], ['PE', 'HI', 'KO'])
  s.floor = s.period = 60
  s.stage = 3
  s.local = 20
  return s
}
const science = (ids: string[], relics: string[] = []) => course(ids, relics, ['PE', 'HI', 'SC', 'EN', 'MA'])
describe('093 reward eligibility is a deck property, independent of the current hand', () => {
  it('PE removes momentum, comeback and old X locks. Unlocking is separate from readiness', () => {
    const s = course(['BA02'])
    for (const id of [
      'PE01',
      'PE02',
      'PE04',
      'PE06',
      'PE07',
      'PE08',
      'PE09',
      'PE10',
      'PE11',
      'PE12',
      'PE14',
      'PE16',
      'PE18',
      'PE19',
      'PE20',
    ])
      expect(eligible09(s, id), id).toBe(true)
    for (const id of ['PE03', 'PE05', 'PE13', 'PE15', 'PE17']) expect(ready09(s, id), id).toBe(false)
    s.unlockedCardIds = s.unlockedCardIds.filter((id) => id !== 'PE08')
    expect(ready09(s, 'PE08')).toBe(true)
    expect(eligible09(s, 'PE08')).toBe(false)
  })
  it('pass, baton and rebound require a fitting physical attack, X is never a fixed 3', () => {
    const x = course(['PE08'])
    expect(ready09(x, 'PE03')).toBe(true)
    expect(ready09(x, 'PE05')).toBe(true)
    for (const id of ['PE13', 'PE15', 'PE17', 'MA17']) expect(ready09(x, id), id).toBe(false)
    expect(capabilities091(x).price).toEqual([])
    const one = course(['PE09'])
    for (const id of ['PE13', 'PE15', 'PE17']) expect(ready09(one, id), id).toBe(true)
    one.deck[0].copiedFrom = 'previous'
    expect(ready09(one, 'PE17')).toBe(false)
    one.deck[0].temporary = true
    expect(ready09(one, 'PE03')).toBe(false)
  })
  it('multi-hit and area count for receive but not toss', () => {
    for (const source of ['KO19', 'PE20']) {
      const s = course([source])
      expect(ready09(s, 'PE03'), source).toBe(true)
      expect(ready09(s, 'PE05'), source).toBe(false)
    }
    expect(ready09(course(['PE18']), 'PE05')).toBe(true)
    expect(ready09(course(['HI18']), 'PE03')).toBe(false)
  })
  it('the direct attack must be playable. A damaging fusion still qualifies for receive', () => {
    expect(ready09(science(['SC02']), 'PE03')).toBe(false)
    expect(ready09(science(['SC02', 'SC03']), 'PE03')).toBe(true)
    expect(ready09(science(['HI_SC']), 'PE03')).toBe(true)
    expect(ready09(science(['HI_SC']), 'PE05')).toBe(true)
  })
  it('all twenty HI slots distinguish self-starting effects from consumers, with only HI13 requiring a crowd', () => {
    const self = ['HI01', 'HI02', 'HI03', 'HI07', 'HI09', 'HI10', 'HI11', 'HI15', 'HI16', 'HI18']
    const consumer = ['HI04', 'HI05', 'HI06', 'HI08', 'HI12', 'HI13', 'HI14', 'HI17', 'HI19', 'HI20']
    const empty = course(['BA02'])
    for (const id of self) expect(ready09(empty, id), id).toBe(true)
    for (const id of consumer) expect(ready09(empty, id), id).toBe(false)
    for (const source of self) {
      const s = course([source])
      const a = availability(s, s.deck)
      for (const id of consumer) expect(a.ready(id), source + ' -> ' + id).toBe(true)
      s.floor = s.period = 100
      for (const id of consumer) expect(ready09(s, id), id).toBe(id !== 'HI13')
    }
  })
  it('R62 needs achievable heat spending, not cooling or a card requiring more heat than the deck supplies', () => {
    const decay = (ids: string[]) => ready09(science(ids, ['R62']), 'HI04')
    expect(decay(['SC04'])).toBe(false)
    expect(decay(['SC03', 'SC02'])).toBe(true)
    expect(decay(['SC03', 'SC12'])).toBe(false)
    expect(decay(['SC03', 'SC04', 'SC12'])).toBe(true)
  })
  it('valid fusion production requires the resources it actually spends', () => {
    expect(ready09(science(['HI_SC']), 'HI04')).toBe(false)
    expect(ready09(science(['HI_SC', 'SC04']), 'HI04')).toBe(true)
    const jar = course(['HI_HO'], [], ['HI', 'HO', 'SC', 'EN', 'MA'])
    expect(ready09(jar, 'HI04')).toBe(true)
    jar.deck[0].temporary = true
    expect(ready09(jar, 'HI04')).toBe(false)
  })
  it('KO06 needs discard, EN11 needs a dodge, and MA15 needs two expression entries', () => {
    const s = course(['PE04'])
    for (const id of ['KO05', 'KO19', 'EN07', 'EN12', 'MA06']) expect(ready09(s, id), id).toBe(true)
    for (const id of ['KO06', 'EN11', 'MA15']) expect(ready09(s, id), id).toBe(false)
    const t = course(['PE12', 'PE04'], ['B16'])
    for (const id of ['KO06', 'EN11', 'MA15']) expect(ready09(t, id), id).toBe(true)
    expect(ready09(course(['KO03']), 'KO06')).toBe(true)
    expect(ready09(course(['MA15', 'BA01']), 'MA15')).toBe(false)
  })
  it('R16 needs a fixed PE fee, R17 may spend X, R18 requires both roles, R66 needs a direct hit', () => {
    const x = course(['PE08'])
    expect(relicEligible091(x, 'R16')).toBe(false)
    expect(relicEligible091(x, 'R17')).toBe(true)
    expect(relicEligible091(x, 'R18')).toBe(false)
    expect(relicEligible091(x, 'R66')).toBe(true)
    const volley = course(['PE03', 'PE05', 'PE04'])
    for (const id of ['R16', 'R17', 'R18', 'R66']) expect(relicEligible091(volley, id), id).toBe(true)
    const poison = course(['HI18'])
    for (const id of ['R16', 'R17', 'R18', 'R66']) expect(relicEligible091(poison, id), id).toBe(false)
  })
  it('floor 81 PE internship requires an actual sports hit of 20 with attainable bonuses', () => {
    for (const [cards, ok] of [
      [['PE09'], false],
      [['PE04'], true],
      [['PE11', 'PE14'], false],
      [['PE07', 'PE11', 'PE14'], true],
      [['PE05', 'PE10'], true],
      [['PE05', 'BA01'], false],
      [['PE08'], true],
    ] as [string[], boolean][]) {
      const s = course(cards)
      expect(internReady091(s, 'PE'), cards.join('+')).toBe(ok)
      expect(majorOptions(s, 'PE').intern, cards.join('+')).toBe(ok)
    }
  })
  it('R37/38 require production. R39/67 and HI internship require real reactivation as well', () => {
    for (const [cards, produces, repeats] of [
      [['HI04'], false, false],
      [['HI03'], true, false],
      [['HI18'], true, true],
      [['HI03', 'HI04'], true, true],
      [['HI03', 'HI14'], true, false],
    ] as [string[], boolean, boolean][]) {
      const s = course(cards)
      for (const id of ['R37', 'R38']) expect(relicEligible091(s, id), cards.join('+') + id).toBe(produces)
      for (const id of ['R39', 'R67']) expect(relicEligible091(s, id), cards.join('+') + id).toBe(repeats)
      expect(majorOptions(s, 'HI').intern, cards.join('+')).toBe(repeats)
    }
  })
  it('B09 singles, B15 real attack copies and B22 cross-subject UID pairs use the revised catalog', () => {
    expect(createGift091(gift('PE20')).eligible).not.toContain('B09')
    const s = gift('PE09', 'PE05', 'HI18', 'KO19', 'PE08')
    const offered = createGift091(s).eligible
    for (const id of ['B09', 'B15', 'B22']) expect(offered).toContain(id)
    expect(
      giftTargets091(s, 'B15')
        .map((c) => c.id)
        .sort(),
    ).toEqual(['KO19', 'PE09'])
    const first = s.deck[0].uid
    expect(
      giftTargets091(s, 'B22', [first])
        .map((c) => c.id)
        .sort(),
    ).toEqual(['HI18', 'KO19'])
    expect(createGift091(gift('PE05', 'PE09')).eligible).not.toContain('B22')
  })
  it('X can be reserved with B07 and held with B20 even though B14 cannot make it free', () => {
    const s = gift('PE08')
    expect(giftTargets091(s, 'B07').map((c) => c.id)).toEqual(['PE08'])
    const pool = createGift091(s).eligible
    expect(pool).toContain('B20')
    expect(pool).not.toContain('B14')
  })
})
