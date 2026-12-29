import { createRoot } from 'react-dom/client'
import { useState } from 'react'
import { usePrefs } from '../src/app/preferences'
import { applyCommand, createRunBattle, runRuleset09, runRuleset08 } from '../src/core'
import { blankProfile, start09, start08 } from '../src/run'
import '../src/ui/base.css'
import '../src/ui/battle.css'
import { Battle } from '../src/ui/Battle'
import { HeroProvider } from '../src/ui/mintCassette/Hero'
import '../src/ui/mintCassette/theme'

const exam09 = location.search === '?exam09'
function Harness() {
  const options = usePrefs()
  const [run] = useState(() => (exam09 ? start09 : start08)(7, 'exam', blankProfile('hud')))
  const [battle, setBattle] = useState(() =>
    createRunBattle({
      seed: 7,
      hp: 80,
      ruleset: exam09 ? runRuleset09 : runRuleset08,
      subject: location.search === '?ko' ? 'KO' : 'MA',
      period: 20,
      encounter: 'EXAM',
      deck: Array.from({ length: 5 }, (_, i) => ({ uid: 'guard' + i, id: 'BA02', upgrade: 0 as const })),
    }),
  )
  const current = { ...run, floor: 20, period: 20, rev: battle.rev, battle }
  return (
    <HeroProvider {...options}>
      <Battle
        {...options}
        gear={null}
        home={() => {}}
        run={current}
        execute={async (cmd) => {
          const step = applyCommand(battle, cmd)
          if (!step.ok) throw Error(step.error)
          setBattle(step.state)
          return { after: step.state, events: step.events }
        }}
      />
    </HeroProvider>
  )
}
createRoot(document.querySelector('#root')!).render(<Harness />)
