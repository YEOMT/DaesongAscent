// Isolated rendering of real course states. Advances via commands only, and
// deliberately avoids a campaign save, RNG overrides or production test hooks.
import { createRoot } from 'react-dom/client'
import { useState } from 'react'
import '../src/ui/base.css'
import '../src/ui/battle.css'
import { Battle } from '../src/ui/Battle'
import { HeroProvider } from '../src/ui/mintCassette/Hero'
import '../src/ui/mintCassette/theme'
import { createRunBattle, runRuleset06, type EncounterId, type RunCard } from '../src/core'
import { advance, createRecord } from '../src/persistence'
import { usePrefs } from '../src/app/preferences'
import { useSound } from '../src/audio/sound'

function prepare() {
  const params = new URLSearchParams(location.search)
  const opponent = params.get('fight')
  const single = opponent === 'MA' || opponent === 'AR'
  const subject = opponent === 'MA' ? 'MA' : 'AR'
  const encounter: EncounterId | 'EXAM' = opponent?.startsWith('FEST_') ? (opponent as EncounterId) : 'EXAM'
  const selection = params.has('pick')
  const deck: RunCard[] = (
    params.has('split')
      ? ['BA01', 'BA01', 'BA01', 'BA01', 'BA01']
      : selection
        ? ['AR07', 'MA09', 'AR03', 'MA01', 'BA01', 'AR01']
        : ['BA01', 'BA02', 'MA01', 'AR03', 'AR01']
  ).map((id, i) => ({
    id,
    uid: 'u' + i,
    upgrade: 0,
  }))
  const state = createRunBattle({
    ruleset: runRuleset06,
    deck,
    seed: 5,
    relics: ['R31', 'R32', 'R34'],
    reservedUids: selection ? ['u0', 'u1', 'u3'] : undefined,
    subject,
    encounter,
    enrolled: single ? ['EN', 'MU', subject] : ['EN', 'MU', 'SC', 'MA', 'AR'],
    period: single ? 60 : encounter === 'EXAM' ? 80 : encounter === 'FEST_INTRO' ? 61 : 67,
    effects: params.has('swap') ? { exchange: true } : undefined,
    hp: 80,
  })
  let record = { ...createRecord({ deck: 'EN', encounter: 'BOOK', seed: 5 }), state, ruleset: state.ruleset }
  const skip = Number(params.get('turn'))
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
