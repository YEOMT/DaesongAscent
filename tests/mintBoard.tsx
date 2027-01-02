// Isolated renderer fixture. Use real commands and UIDs, with a controlled opening hand.
import { activeRelics094 } from '../src/content/relics094'
import { createRoot } from 'react-dom/client'
import { useState } from 'react'
import { applyCommand, createRunBattle, runRuleset094 } from '../src/core'
import { start094, blankProfile } from '../src/run'
import { usePrefs } from '../src/app/preferences'
import '../src/ui/base.css'
import '../src/ui/battle.css'
import { Battle } from '../src/ui/Battle'
import { Rev09 } from '../src/ui/Rev09'
import { HeroProvider } from '../src/ui/mintCassette/Hero'
import { Icon } from '../src/ui/common'
import '../src/ui/mintCassette/theme'

const args = new URLSearchParams(location.search)
const count = Number(args.get('hand') || 5)
function setup() {
  const ids = ['BA01', 'BA02', 'MA01', 'MA02', 'BA01', 'EN06', 'BA02', 'BA03', 'MA04', 'BA01', 'BA01', 'BA01']
  const deck = ids.slice(0, Math.max(count, 8)).map((id, i) => ({ id, uid: 'u' + i, upgrade: 0 as const }))
  const s = createRunBattle({
    seed: 7,
    hp: 80,
    ruleset: runRuleset094,
    subject: 'MA',
    enrolled: ['EN', 'MA'],
    period: 24,
    encounter: args.has('duo') ? 'MIC94' : 'PRINT94',
    relics: [...activeRelics094.filter((id) => /^R/.test(id)).slice(0, 13), 'B12'],
    cash091: 1500,
    deck,
  })
  s.hand = deck.slice(0, count).map((c) => c.uid)
  s.draw = deck.slice(count).map((c) => c.uid)
  return s
}
function Board() {
  const options = usePrefs()
  const [run] = useState(() => start094(7, 'layout', blankProfile('layout')))
  const [battle, show] = useState(setup)
  const current = { ...run, floor: 24, period: 24, rev: battle.rev, battle }
  return (
    <HeroProvider {...options}>
      <Battle
        {...options}
        gear={
          <button aria-label="설정">
            <Icon name="settings" />
          </button>
        }
        home={() => {}}
        run={current}
        execute={async (cmd) => {
          const step = applyCommand(battle, cmd)
          if (!step.ok) throw Error(step.error)
          show(step.state)
          return { after: step.state, events: step.events }
        }}
      />
    </HeroProvider>
  )
}
createRoot(document.querySelector('#root')!).render(
  <Rev09.Provider value={runRuleset094}>
    <Board />
  </Rev09.Provider>,
)
