import { describe, expect, test } from 'vitest'
import { challengeURL, readChallenge } from '../src/app/challenge'
import { labConfig, type BattleConfig } from '../src/core'

const page = 'https://example.org/DaesongAscent/?private=data#secret'
describe('도전 링크', () => {
  const configs: BattleConfig[] = [
    labConfig('WALL'),
    labConfig('PARTS'),
    labConfig('THRESHOLD', 45),
    labConfig('THRESHOLD', 46),
    { deck: 'EN', encounter: 'BOOK', seed: 0 },
    { deck: 'LIMIT', encounter: 'BROADCAST', seed: 4294967295 },
  ]
  for (const config of configs) {
    test(JSON.stringify(config), () => {
      const url = new URL(challengeURL(page, config)!)
      expect(url.pathname).toBe('/DaesongAscent/')
      expect(url.href).not.toMatch(/private|secret|commands|state/)
      expect(readChallenge(url.search)).toEqual(config)
    })
  }
  test('오프라인 파일 경로는 공유하지 않는다', () => {
    expect(challengeURL('file:///downloads/lab.html', configs[0])).toBeUndefined()
  })
  test.each([
    '',
    '?lab=PARTS&hp=46',
    '?lab=WALL&lab=WALL',
    '?lab=THRESHOLD',
    '?lab=THRESHOLD&hp=47',
    '?deck=constructor&enemy=BOOK&seed=2',
    '?deck=EN&enemy=__proto__&seed=2',
    '?deck=EN&enemy=BOOK&seed=4294967296',
    '?deck=EN&enemy=BOOK&seed=-1',
    '?deck=PE&enemy=RUSH&seed=1e3',
    '?deck=EN&enemy=NOISE&seed=1&hp=45',
  ])('잘못된 설정을 무시한다 %s', (query) => {
    expect(readChallenge(query)).toBeUndefined()
  })
})
