import { defaultAudio } from '../src/audio/sound'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/noto-sans-kr'
import '@fontsource/black-han-sans/korean.css'
import '@fontsource/black-han-sans/latin.css'
import '../src/ui/base.css'
import '../src/ui/battle.css'
import { Battle } from '../src/ui/Battle'
import { createRecord } from '../src/persistence'
import { applyCommand, createRunBattle, decks } from '../src/core'

// Stress the real component with a legal pile partition that isn't a starting hand.
const record = createRecord({ deck: 'TE', encounter: 'BROADCAST', seed: 0 })
const s = record.state
const ids = Object.keys(s.cards)
const order = [7, 8, 9, 10, 0, 1, 2, 3, 4, 5, 6].map((i) => ids[i])
if (decks.TE[7] !== 'TE01') throw Error('Update long-name fixture')
s.hand = order.slice(0, 9)
s.draw = order.slice(9)
s.student.parts = 2
// Isolate layout for each teacher intent, using real upgrade and turn rules.
const turn = Number(new URLSearchParams(location.search).get('exam'))
if (turn) {
  const deck = ['BA02', 'EN06', 'BA01', 'BA02', 'BA01', 'BA03', 'EN08', 'BA01'].map((id, i) => ({
    id,
    uid: 'r00' + (i + 1),
    upgrade: 1 as const,
  }))
  let b = createRunBattle({ deck, seed: 0, hp: 80, encounter: 'EXAM', reservedUid: 'r001' })
  if (turn >= 2) {
    b = applyCommand(b, { kind: 'PLAY', rev: b.rev, uid: 'r001' }).state
    b = applyCommand(b, { kind: 'END_TURN', rev: b.rev }).state
  }
  if (turn >= 3) b = applyCommand(b, { kind: 'END_TURN', rev: b.rev }).state
  record.state = b
}
const noop = () => undefined
createRoot(document.querySelector('#root')!).render(
  <Battle
    gear={null}
    record={record}
    prefs={{ ...defaultAudio, speed: 0, shake: false, reduced: true }}
    change={noop}
    home={noop}
    save={noop}
    retry={noop}
  />,
)
