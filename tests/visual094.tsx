import { Rev09 } from '../src/ui/Rev09'
import { createRoot } from 'react-dom/client'
import { useState } from 'react'
import { usePrefs } from '../src/app/preferences'
import { applyCommand, createRunBattle, runRuleset094 } from '../src/core'
import { blankProfile, start094 } from '../src/run'
import '../src/ui/base.css'
import '../src/ui/battle.css'
import { Battle } from '../src/ui/Battle'
import { RelicPicture } from '../src/ui/Art041'
import { Card041 } from '../src/ui/Card041'
import { HeroProvider } from '../src/ui/mintCassette/Hero'
import '../src/ui/mintCassette/theme'

import cards from '../src/data094/cards094.json'
import relics from '../src/data094/relics094.json'
const profile = blankProfile('visual094')
const view = location.search.slice(1)
function Index094() {
  return (
    <main className="mint-game">
      {relics.map((r) => (
        <div key={r.id} style={{ width: 90 }} data-relic={r.id}>
          <RelicPicture id={r.id} />
        </div>
      ))}
      {cards.flatMap((c) =>
        ([0, 1] as const).map((up) => (
          <div style={{ width: 228 }} key={c.id + up} data-preview={c.id}>
            <Card041 id={c.id} ruleset={runRuleset094} upgrade={up} size="tile" />
          </div>
        )),
      )}
    </main>
  )
}
const wall = view === 'PRINT94' || view === 'ROPE94' ? view : undefined
const floor = wall === 'PRINT94' ? 24 : wall === 'ROPE94' ? 26 : 20
function exam() {
  const subject = 'AR' as const
  const ids = ['AR01', 'BA01', 'BA03', 'AR04', 'AR11']
  const s = createRunBattle({
    seed: 7,
    hp: 80,
    ruleset: runRuleset094,
    subject,
    enrolled: [subject],
    period: floor,
    encounter: wall ?? 'EXAM',
    relics: [],
    deck: ids.map((id, i) => ({ id, uid: 'demo' + i, upgrade: 0 as const })),
  })
  s.hand = ids.map((_, i) => 'demo' + i)
  return s
}
function Combat() {
  const options = usePrefs()
  const [run] = useState(() => start094(7, 'exam', profile))
  const [battle, setBattle] = useState(exam)
  const current = { ...run, floor, period: floor, rev: battle.rev, battle }
  return (
    <HeroProvider {...options}>
      <Battle
        {...options}
        gear={null}
        home={() => {}}
        run={current}
        execute={async (cmd) => {
          const next = applyCommand(battle, cmd)
          if (!next.ok) throw Error(next.error)
          setBattle(next.state)
          return { after: next.state, events: next.events }
        }}
      />
    </HeroProvider>
  )
}
createRoot(document.querySelector('#root')!).render(
  <Rev09.Provider value={runRuleset094}>{view === 'art' ? <Index094 /> : <Combat />}</Rev09.Provider>,
)
