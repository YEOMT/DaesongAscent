// Isolated rendering of real course states. Advances via commands only, and
// deliberately avoids a campaign save, RNG overrides or production test hooks.
import { createRoot } from 'react-dom/client'
import { useState } from 'react'
import '../src/ui/base.css'
import '../src/ui/battle.css'
import { Battle } from '../src/ui/Battle'
import { HeroProvider } from '../src/ui/mintCassette/Hero'
import '../src/ui/mintCassette/theme'
import { createRunBattle, runRuleset05, type RunCard } from '../src/core'
import { advance, createRecord } from '../src/persistence'
import { usePrefs } from '../src/app/preferences'
import { useSound } from '../src/audio/sound'

function prepare() {
  const opponent = new URLSearchParams(location.search).get('fight')
  const subject = opponent === 'KO' ? 'KO' : 'MU'
  const encounter = opponent === 'TAXI' || opponent === 'HUSTLER' ? opponent : 'EXAM'
  const deck: RunCard[] = ['BA01', 'MU02', 'BA02', 'KO01', 'MU01'].map((id, i) => ({
    id,
    uid: 'u' + i,
    upgrade: 0,
  }))
  const state = createRunBattle({
    ruleset: runRuleset05,
    deck,
    seed: 5,
    subject,
    encounter,
    enrolled: ['EN', subject === 'MU' ? 'KO' : 'MU', subject],
    period: encounter === 'EXAM' ? 60 : 46,
    hp: 80,
  })
  let record = { ...createRecord({ deck: 'EN', encounter: 'BOOK', seed: 5 }), state, ruleset: state.ruleset }
  const skip = opponent === 'MU' ? 2 : opponent === 'TAXI' ? 1 : 0
  for (let i = 0; i < skip; i++) {
    const next = advance(record, { kind: 'END_TURN', rev: record.state.rev })
    if (!next.ok) throw new Error(next.error)
    record = next.record
  }
  return record
}
function Harness() {
  const [record, save] = useState(prepare)
  const options = usePrefs()
  useSound('NORMAL_1', options.prefs)
  return (
    <HeroProvider {...options}>
      <Battle {...options} gear={null} record={record} save={save} home={() => {}} retry={() => {}} />
    </HeroProvider>
  )
}
createRoot(document.querySelector('#root')!).render(<Harness />)
