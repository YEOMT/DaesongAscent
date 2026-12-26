// Development-only fixtures. No imports from the production entrypoint.
import { createRoot } from 'react-dom/client'
import { useState } from 'react'
import '@fontsource-variable/noto-sans-kr'
import '@fontsource/black-han-sans/korean.css'
import '../src/ui/base.css'
import '../src/ui/battle.css'
import { Battle } from '../src/ui/Battle'
import { createRecord } from '../src/persistence'
import {
  runRulesetC,
  runRulesetB,
  createRunBattle,
  createPracticeB,
  applyCommand,
  type Subject,
} from '../src/core'
import { usePrefs } from '../src/app/preferences'
import { useSound } from '../src/audio/sound'
import { Glyph } from '../src/ui/Glyph'
const url = new URLSearchParams(location.search)
const mode = url.get('scene') ?? 'book'
const course = (url.get('course') ?? 'EN') as Subject
const ids = (url.get('ids') ?? 'BA03 BA01 BA02 BA01 BA02').split(' ')
const record = createRecord({ deck: 'EN', encounter: 'BOOK', seed: 0 })
function prepare() {
  if (mode === 'book') return createPracticeB()
  const encounter =
    mode === 'elite' ? 'BROADCAST' : mode === 'rush' ? 'RUSH' : mode === 'exam' ? 'EXAM' : 'BOOK'
  const period = encounter === 'BROADCAST' ? 7 : encounter === 'RUSH' ? 4 : encounter === 'EXAM' ? 20 : 1
  const deck = ids.concat(['BA01', 'BA02', 'BA03', 'BA02', 'BA01']).map((id, i) => ({
    id: id.slice(0, 4),
    uid: 'k' + i,
    upgrade: id.endsWith('!') ? (1 as const) : (0 as const),
  }))
  let s = createRunBattle({
    deck,
    hp: 80,
    seed: Number(url.get('seed') ?? 12),
    subject: course,
    ruleset: url.has('growth') ? runRulesetC : runRulesetB,
    encounter,
    period,
    reservedUid: 'k0',
  })
  const turn = Number(url.get('turn') ?? (mode === 'exam' || mode === 'elite' ? 2 : 1))
  for (let i = 1; i < turn; i++) {
    if (mode === 'exam' && course === 'EN') s.student.block = 8
    s = applyCommand(s, { kind: 'END_TURN', rev: s.rev }).state
  }
  s.hand = deck.slice(0, ids.length).map((c) => c.uid)
  s.draw = deck.slice(ids.length).map((c) => c.uid)
  s.discard = []
  s.student.block = Number(url.get('shield') ?? 0)
  s.student.parts = Number(url.get('parts') ?? 0)
  s.student.heat = Number(url.get('heat') ?? 0)
  s.student.hp = Number(url.get('hp') ?? 80)
  return s
}
function Lesson() {
  const [progress, set] = useState(() => ({ ...record, state: prepare() }))
  const prefs = usePrefs()
  useSound(mode === 'exam' ? 'BOSS_20' : 'NORMAL_1', prefs.prefs)
  return <Battle gear={null} record={progress} save={set} home={() => {}} retry={() => {}} {...prefs} />
}
function Sheet() {
  const icons =
    'blade guard opening echo broken charge dodge counter reserve amplify release heat beaker parts momentum prime comeback hp_cost note slot2 outline process reserve_guard device discard exhaust hold finish pressure lock draw convert eruption cool'.split(
      ' ',
    )
  return (
    <div>
      {['#fff7e1', '#213552', 'white'].map((background, i) => (
        <div key={i} style={{ background, padding: 12, filter: i === 2 ? 'grayscale(1)' : undefined }}>
          {[18, 24, 32].map((n) => (
            <div
              key={n}
              style={{ display: 'grid', gridTemplateColumns: 'repeat(17,1fr)', gap: 5, padding: 6 }}
            >
              {icons.map((icon) => (
                <span key={icon} style={{ fontSize: n / 1.15, textAlign: 'center' }}>
                  <Glyph icon={icon} />
                </span>
              ))}
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}
createRoot(document.querySelector('#root')!).render(mode === 'icons' ? <Sheet /> : <Lesson />)
