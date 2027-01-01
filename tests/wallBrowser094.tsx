import { createRoot } from 'react-dom/client'
import { useState } from 'react'
import { usePrefs } from '../src/app/preferences'
import { applyCommand } from '../src/core'
import { advanceRun, type RunAction } from '../src/run'
import { is094 } from '../src/run/types'
import { fixture, profile } from './wallFixture094'
import { Battle } from '../src/ui/Battle'
import { Ascent05 } from '../src/ui/v05/Ascent05'
import { Rev09 } from '../src/ui/Rev09'
import { HeroProvider } from '../src/ui/mintCassette/Hero'
import '../src/ui/base.css'
import '../src/ui/battle.css'
import '../src/ui/mintCassette/theme'

function Game() {
  const [run, set] = useState(fixture)
  const options = usePrefs()
  function send(a: RunAction) {
    const result = advanceRun(run, a)
    if (!result.ok || !is094(result.state)) throw Error(JSON.stringify(a))
    set(result.state)
  }
  const noop = () => {}
  const battle = run.battle
  return (
    <HeroProvider {...options}>
      {battle ? (
        <Battle
          {...options}
          gear={null}
          home={noop}
          run={run}
          execute={async (cmd) => {
            const next = applyCommand(battle, cmd)
            if (!next.ok) throw Error(next.error)
            set({ ...run, rev: run.rev + 1, battle: next.state })
            return { after: next.state, events: next.events }
          }}
        />
      ) : (
        <Ascent05
          preferences={options}
          send={send}
          profile={profile}
          home={noop}
          learn={noop}
          expose={noop}
          retry={noop}
          practice={noop}
          gear={null}
          run={run}
        />
      )}
    </HeroProvider>
  )
}
createRoot(document.querySelector('#root')!).render(
  <Rev09.Provider value="run-0.9.4">
    <Game />
  </Rev09.Provider>,
)
