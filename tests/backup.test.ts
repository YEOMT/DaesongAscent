import { test, expect } from 'vitest'
import { exportBackup, verifyBackup, openBackup, backupLimit, type Backup } from '../src/run/backup'
import { freshProfile } from '../src/run/device'
import { applyStudy08, blankStudy08, migrateStudy092, route08 } from '../src/run/study08'
import { start094, advanceRun } from '../src/run/engine'
import { is094 } from '../src/run/types'
import { replayRun } from '../src/run/save'
import { readLocal, writeLocal, localKeys } from '../src/run/storage'
import { activeRow, fixture } from './managementFixture'
import { attendance094 } from './attendance094'
import { room } from '../scripts/late094'
import { vi } from 'vitest'

const current = fixture()
async function backup() {
  const result = await exportBackup(current)
  return JSON.parse(result.source) as Backup
}
test('DM-10·11·12·21 정상 원문과 설정 보존, 빈 슬롯과 구판 참조, 기기 정보 제외', async () => {
  const saved = await backup()
  expect(saved.local.legacyRun).toBeNull()
  expect(saved.slots).toEqual(current.slots)
  expect(saved.local.legacyBattle).toBe(current.local.legacyBattle)
  expect(saved.local.prefs).toEqual(JSON.parse(current.local.prefs!))
  expect(Object.keys(saved)).toEqual([
    'format',
    'formatVersion',
    'gameVersion',
    'exportedAt',
    'profile',
    'slots',
    'receipts',
    'local',
  ])
  const again = { ...saved, slots: { 1: null, 2: null }, gameVersion: '0.9.4-older' }
  const empty = await verifyBackup(JSON.stringify(again))
  expect(empty.data.profile).toEqual(current.profile)
  expect(empty.runs).toEqual({ 1: null, 2: null })
  again.local.legacyRun = current.local.legacyRun
  expect((await verifyBackup(JSON.stringify(again))).runs[1]?.runId).toBe('old')
  expect(
    (
      await verifyBackup(
        JSON.stringify({ ...again, slots: { 1: { raw: null, runId: 'old', rev: 0 }, 2: null } }),
      )
    ).runs[1]?.runId,
  ).toBe('old')
})
test('DM-15·16 읽기 전 크기 제한과 엄격한 UTF-8 / JSON', async () => {
  const input = (bytes: BlobPart) => openBackup(new File([bytes], 'd.json'), new AbortController().signal)
  for (const data of [
    '',
    new Uint8Array([0xc1, 0xa9]),
    '{}',
    '{',
    current.local.legacyBattle!,
    current.slots[1]!.raw!,
  ])
    await expect(input(data)).rejects.toThrow()
  const tooBig = { size: backupLimit + 1, arrayBuffer: vi.fn() }
  await expect(openBackup(tooBig as unknown as File, new AbortController().signal)).rejects.toThrow(/16 MiB/)
  expect(tooBig.arrayBuffer).not.toHaveBeenCalled()
  await expect(verifyBackup(' '.repeat(backupLimit + 1))).rejects.toThrow(/16 MiB/)
  await expect(input('{"format":"DaesongAscentBackup","formatVersion":2}')).rejects.toThrow(/버전/)
})
test('DM-17·18·19 전체 파일, 두 슬롯 재생, 이관 및 영수증 변조 거부', async () => {
  const valid = await backup()
  const cases: ((b: Backup) => void)[] = [
    (b) => {
      b.slots[1]!.rev++
    },
    (b) => {
      b.slots[2]!.runId = 'foreign'
    },
    (b) => {
      b.profile.profileId = 'foreign'
    },
    (b) => {
      b.slots[2]!.raw = b.slots[2]!.raw!.replace('COMBAT', 'NOOP')
    },
    (b) => {
      b.slots[1]!.raw = b.slots[1]!.raw!.replace('"seed":31', '"seed":35')
    },
    (b) => {
      b.slots[2]!.raw = null
    },
    (b) => {
      b.slots[1] = null
      b.slots[2] = valid.slots[1]
    },
    (b) => {
      b.slots[2] = activeRow(start094(1, 'dm1', b.profile, 'regular', 2))
    },
    (b) => {
      b.slots[1] = activeRow(start094(12, 'practice', b.profile, 'practice', 1))
    },
    (b) => {
      b.slots[1] = activeRow(start094(12, 'other', { ...b.profile, profileId: 'other' }))
    },
    (b) => {
      b.local.legacyRun = current.local.legacyRun
    },
    (b) => {
      b.local.legacyBattle = '{}'
    },
    (b) => {
      b.profile.study.owned.splice(-2, 1)
    },
    (b) => {
      b.profile.study.owned.push('fake')
    },
    (b) => {
      b.profile.study.lp = -1
    },
    (b) => {
      b.profile.study.rp = 1.1
    },
    (b) => {
      b.receipts.push(b.receipts[0])
    },
    (b) => {
      b.receipts[1].value = { points: -3 }
    },
    (b) => {
      b.receipts[0].key = ['foreign', 2, 'once094:firstExam']
    },
    (b) => {
      b.receipts.push({ key: ['fixture', 'dm1', 'learning'], value: { forfeited: true } })
    },
    (b) => {
      b.receipts.push({ key: ['fixture', 'migration', '0.9.2'], value: b.profile.study.transfer092 })
    },
    (b) => {
      b.local.prefs = { speed: 9 as 1 }
    },
    (b) => {
      Object.assign(b.local, { randomStore: 'x' })
    },
    (b) => {
      Object.assign(b, { other: 1 })
    },
    (b) => {
      Object.assign(b.local.prefs!, { constructor: 'blocked' })
    },
  ]
  for (const [i, change] of cases.entries()) {
    const b = structuredClone(valid)
    change(b)
    await expect(verifyBackup(JSON.stringify(b)), String(i)).rejects.toThrow()
  }
  const cancelled = new AbortController()
  const work = verifyBackup(JSON.stringify(valid), cancelled.signal)
  cancelled.abort()
  await expect(work).rejects.toThrow()
})
test('DM-19·20 과거 28 LP 이관과 추론한 시험 출석 보존', async () => {
  let old = { ...blankStudy08(), lp: 200 }
  for (const id of route08(old, 'SO.rare').remaining) old = applyStudy08(old, { kind: 'BUY', id })
  const study = { ...migrateStudy092(old), firstExam094: [1 as const] }
  const b = await backup()
  b.slots = { 1: null, 2: null }
  b.profile.study = study
  b.receipts = [{ key: ['fixture', 'migration', '0.9.2'], value: study.transfer092 }]
  const restored = (await verifyBackup(JSON.stringify(b))).data.profile.study
  expect(restored.lp).toBe(old.lp + 28)
  expect(migrateStudy092(restored)).toEqual(study)
  expect(restored.owned).toContain('PE')
  b.receipts = []
  await expect(verifyBackup(JSON.stringify(b))).rejects.toThrow()
})
test('DM-07·24 실제 20층 첫 시험 복구 뒤 다음 명령·시드·영수증 일치', async () => {
  const { active, profile } = attendance094()
  const s = replayRun(active.raw)
  if (!is094(s)) throw Error()
  const next = advanceRun(s, { kind: 'ENTER', nodeId: s.graph[19][0].id })
  if (!next.ok || !is094(next.state)) throw Error()
  const run = next.state
  const b = await backup()
  b.profile = { ...profile, study: { ...profile.study, firstExam094: [1] } }
  b.receipts = [{ key: [profile.profileId, 1, 'once094:firstExam'], value: { runId: run.runId } }]
  b.slots = { 1: activeRow(run), 2: null }
  const result = await verifyBackup(JSON.stringify(b))
  const command = { kind: 'COMBAT' as const, command: { kind: 'END_TURN' as const, rev: run.battle!.rev } }
  expect(advanceRun(result.runs[1]!, command)).toEqual(advanceRun(run, command))
  expect(start094(11, 'next', b.profile).firstExamDue094).toBe(false)
  expect(start094(11, 'other', b.profile, 'regular', 2).firstExamDue094).toBe(true)
  const second = replayRun(attendance094(true).active.raw)
  if (!is094(second)) throw Error()
  expect(second.runId).not.toBe(run.runId)
  const repeat = advanceRun(second, { kind: 'ENTER', nodeId: second.graph[19][0].id })
  if (!repeat.ok || !is094(repeat.state)) throw Error()
  expect(repeat.state.floor).toBe(20)
  expect(repeat.state.ledger.some((x) => x.type === 'once094:firstExam')).toBe(false)
})
test('DM-29·30 초기 1000시드와 4 충전, 사회 일반 3 + 체육 7', () => {
  const p = freshProfile()
  const seen = new Set<string>()
  for (let i = 0; i < 1000; i++) {
    const s = start094(i, 'new', p)
    if (s.candidates.length !== 3 || new Set(s.candidates).size !== 3) throw Error('중복 ' + i)
    for (const k of s.candidates) seen.add(k)
    if (i === 0) expect(room(room(s)).battle?.student.energy).toBe(4)
  }
  expect([...seen].sort()).toEqual(['EN', 'KO', 'MA', 'SC', 'SO'])
  const before = { ...p.study, lp: 10 }
  expect(() => applyStudy08(before, { kind: 'BUY', id: 'PE' })).toThrow()
  const common = applyStudy08(before, { kind: 'BUY', id: 'SO.common' })
  expect(common.lp).toBe(7)
  const study = applyStudy08(common, { kind: 'BUY', id: 'PE' })
  expect(study.lp).toBe(0)
  expect(
    Array.from({ length: 50 }, (_, i) => start094(i, 'now', { ...p, study })).some((r) =>
      r.candidates.includes('PE'),
    ),
  ).toBe(true)
}, 30000)
test('DM-32 로컬 원문 되돌림, 다른 키 보존', () => {
  const values = new Map<string, string>([['elsewhere', 'unrelated']])
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => values.get(k) ?? null,
    setItem: (k: string, v: string) => values.set(k, v),
    removeItem: (k: string) => values.delete(k),
  })
  try {
    writeLocal(current.local)
    values.delete(localKeys.legacyRun)
    values.set(localKeys.prefs, 'changed')
    writeLocal(current.local)
    expect(readLocal()).toEqual(current.local)
    expect(values.get('elsewhere')).toBe('unrelated')
  } finally {
    vi.unstubAllGlobals()
  }
})
