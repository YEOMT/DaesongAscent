import { describe, it, expect, vi, afterEach } from 'vitest'
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { inspectAudio } from '../scripts/audio'
import { render, lengths, layers, type Cue } from '../src/audio/foley'
import { Player, scene, type Manifest } from '../src/audio/music'
import { playSfx } from '../src/audio/sound'
import cases from '../docs/brief/v0.2-b/data/feedback-cases.json'
import type { RunState } from '../src/run'
import { createPracticeB, applyCommand } from '../src/core'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})
describe('R2 음향', () => {
  it('V01~02 각 재질의 실제 파형과 부분 방어 시차', () => {
    const cues = Object.keys(lengths) as Cue[]
    const unique = new Set<number>()
    for (const cue of cues) {
      const a = render(cue, 48000)
      expect(a.length).toBe(lengths[cue] * 48)
      const peak = Math.max(...a.map(Math.abs))
      unique.add(a[232])
      expect(peak).toBeGreaterThan(0.08)
      expect(peak).toBeLessThan(1)
    }
    expect(unique.size).toBe(cues.length)
    expect(layers('guard.partial').map((l) => l[1])).toEqual([0, 12, 26])
    expect(layers('guard.partial', false).map((l) => l[1])).toEqual([0, 26])
    for (const [shield, hits, evade, expected] of cases.contacts as [number, number[], number, unknown[]][]) {
      const s = createPracticeB()
      s.student.block = shield
      s.student.dodge = evade
      if (!hits[0]) {
        expect(expected).toEqual([[0, 0, []]])
        continue
      }
      if (hits.length === 2) {
        s.config.encounter = 'NOISE'
        s.enemies[0].id = 'speaker'
        s.enemies[0].intent = 'burst'
        s.enemies[0].index = 1
      }
      const step = applyCommand(s, { kind: 'END_TURN', rev: s.rev })
      if (!step.ok) throw Error(step.error)
      const actual = step.events
        .filter((e) => e.type === 'DAMAGE')
        .map((e) => [
          e.blocked,
          e.damage,
          layers(e.dodged ? 'evade' : e.blocked ? (e.damage ? 'guard.partial' : 'guard.full') : 'hit.hp').map(
            (l) => l[0],
          ),
        ])
      expect(actual).toEqual(expected)
    }
  })
  it('A01 빈 폴더, 잘못된 크기, HTML, 디코딩 실패 구별', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'daesong-audio-'))
    try {
      expect((await inspectAudio(dir)).count).toBe(0)
      writeFileSync(join(dir, '_MainMenu.mp3'), '<html>'.repeat(100))
      writeFileSync(join(dir, '_GameOver.mp3'), new Uint8Array(1))
      writeFileSync(join(dir, '2040BOSS.mp3'), new Uint8Array(4096))
      const result = await inspectAudio(dir)
      expect(result.errors).toHaveLength(3)
      expect(result.log.join(' ')).toMatch(/HTML.*디코드.*크기/)
      expect(result.count).toBe(0)
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })
  it('A02 로비·연습·일반·시험·결과를 실제 화면에 대응', () => {
    const lesson = { period: 20, phase: 'BATTLE' } as RunState
    expect(scene('lobby', false, lesson)).toBe('MENU')
    expect(scene('lab', false, lesson)).toBe('NORMAL_1')
    expect(scene('run', true, lesson)).toBe('NORMAL_1')
    expect(scene('run', false, lesson)).toBe('BOSS_20')
    for (const phase of [
      'REWARD',
      'ROUTE',
      'LUNCH',
      'STUDY',
      'EARLY',
      'RESELECT',
      'COUNSEL',
      'BONUS',
      'TUTORIAL',
    ] as const)
      expect(scene('run', false, { ...lesson, phase })).toBe('NORMAL_1')
    expect(scene('run', false, { ...lesson, phase: 'ENROLL' })).toBe('MENU')
    expect(scene('run', false, { ...lesson, phase: 'RESULT', result: { won: true } })).toBe('VICTORY')
    expect(scene('run', false, { ...lesson, phase: 'RESULT' })).toBe('GAMEOVER')
  })
  it('A01~04 다섯 슬롯 연결 모형, 거절 재시도, 같은 곡, 세대 교체, 일회곡과 일시 정지', async () => {
    vi.useFakeTimers()
    vi.stubGlobal('window', globalThis)
    const all: Media[] = []
    let release = () => {}
    let reject = true
    class Media {
      paused = true
      ended = false
      loop = false
      count = 0
      constructor(public url: string) {
        all.push(this)
      }
      async play() {
        this.count++
        if (reject) {
          reject = false
          throw new DOMException('blocked', 'NotAllowedError')
        }
        if (this.url === 'menu')
          await new Promise<void>((done) => {
            release = done
          })
        this.paused = false
      }
      pause() {
        this.paused = true
      }
      removeAttribute() {}
      load() {}
    }
    vi.stubGlobal('Audio', Media)
    const context = {
      currentTime: 0,
      createGain: () => ({
        connect() {},
        disconnect() {},
        gain: { cancelScheduledValues() {}, setValueAtTime() {}, linearRampToValueAtTime() {} },
      }),
      createMediaElementSource: () => ({ connect() {} }),
    } as unknown as AudioContext
    const map: Manifest = {
      MENU: 'menu',
      NORMAL_1: 'normal',
      BOSS_20: 'exam',
      VICTORY: 'yes',
      GAMEOVER: 'no',
    }
    const p = new Player(context, context.createGain(), map)
    await p.update('MENU', true)
    const stale = p.update('MENU', true)
    await p.update('NORMAL_1', true)
    await p.update('NORMAL_1', true)
    release()
    await stale
    expect(all[0].count).toBe(2)
    expect(all[0].paused).toBe(true)
    expect(all[1].count).toBe(1)
    await p.update('BOSS_20', true)
    expect(all.filter((x) => !x.paused)).toHaveLength(2)
    vi.advanceTimersByTime(320)
    expect(all.filter((x) => !x.paused)).toHaveLength(1)
    await p.update('VICTORY', true)
    const win = all.at(-1)!
    win.ended = true
    p.pause()
    await p.update('VICTORY', true)
    expect(win.count).toBe(1)
    await p.update('GAMEOVER', true)
    expect(all.at(-1)!.loop).toBe(false)
    map.MENU = null
    await p.update('MENU', true)
    expect(all.every((x) => x.paused)).toBe(true)
    expect(all).toHaveLength(5)
    p.stop()
    playSfx('ko', 'silent-replay')
  })
})
