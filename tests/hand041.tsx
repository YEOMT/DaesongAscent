// A display stress case. The synthetic hand intentionally spans more subjects
// than a regular two-course run and never reads or writes an active run.
import { createRoot } from 'react-dom/client'
import { useState } from 'react'
import '@fontsource-variable/noto-sans-kr'
import '@fontsource/black-han-sans/korean.css'
import '../src/ui/base.css'
import '../src/ui/battle.css'
import { Battle } from '../src/ui/Battle'
import { createRunBattle, runRuleset04, type RunCard } from '../src/core'
import { createRecord } from '../src/persistence'
import { usePrefs } from '../src/app/preferences'

const ids = ['TE14', 'EN16', 'PE18', 'SC12', 'TE_EN', 'BA01', 'BA01', 'EN20', 'TE11', 'BA02', 'BA03', 'BA02']
function prepare() {
  const deck: RunCard[] = ids.map((id, i) => ({ uid: 'u' + i, id, upgrade: [1, 6].includes(i) ? 1 : 0 }))
  const state = createRunBattle({
    ruleset: runRuleset04,
    seed: 3,
    subject: 'TE',
    enrolled: ['EN', 'TE'],
    period: 24,
    deck,
    encounter: 'COMIC',
    hp: 67,
    relics: ['R01', 'R14'],
  })
  state.hand = deck.slice(0, 9).map((c) => c.uid)
  state.draw = deck.slice(9).map((c) => c.uid)
  state.student.heat = 2
  state.student.momentum = 2
  state.cards.u6.processed = 6
  state.cards.u7.upgrade = 1
  state.cards.u7.temporaryUpgrade = true
  state.enemies[0].marked = 'u2'
  return { ...createRecord({ deck: 'TE', encounter: 'BOOK', seed: 3 }), state, ruleset: state.ruleset }
}
function Harness() {
  const [record, save] = useState(prepare)
  const options = usePrefs()
  return <Battle {...options} gear={null} record={record} save={save} home={() => {}} retry={() => {}} />
}
createRoot(document.querySelector('#root')!).render(<Harness />)
