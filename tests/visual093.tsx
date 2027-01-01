import { Rev09 } from '../src/ui/Rev09'
import { createRoot } from 'react-dom/client'
import { useState } from 'react'
import { usePrefs } from '../src/app/preferences'
import { applyCommand, createRunBattle, runRuleset092, runRuleset093 } from '../src/core'
import { blankProfile, start093 } from '../src/run'
import '../src/ui/base.css'
import '../src/ui/battle.css'
import { Battle } from '../src/ui/Battle'
import { CardPicture, RelicPicture } from '../src/ui/Art041'
import { Card041 } from '../src/ui/Card041'
import { HeroProvider } from '../src/ui/mintCassette/Hero'
import '../src/ui/mintCassette/theme'
import art from '../src/data093/art093.json'

const profile = blankProfile('visual093')
const view = location.search.slice(1)
function Filters() {
  return (
    <main className="mint-game">
      {art.map((row) => (
        <section key={row.id} data-drawing={row.id}>
          {row.type === '카드' ? (
            <>
              <CardPicture id={row.id} ruleset={runRuleset093} />
              <CardPicture id={row.id} ruleset={runRuleset092} />
              <div style={{ width: 240 }}>
                <Card041 id={row.id} ruleset={runRuleset093} size="tile" />
                <Card041 id={row.id} ruleset={runRuleset093} upgrade={1} size="tile" />
              </div>
            </>
          ) : (
            <RelicPicture id={row.id} />
          )}
        </section>
      ))}
    </main>
  )
}
function exam() {
  const subject = view === 'history' ? 'HI' : 'PE'
  const ids =
    subject === 'HI'
      ? ['HI03', 'HI06', 'HI02', 'HI18', 'HI19']
      : view === 'recovery'
        ? ['PE09', 'PE17', 'PE08', 'PE13', 'PE02']
        : ['PE03', 'PE05', 'PE04', 'PE07', 'PE20']
  const s = createRunBattle({
    seed: 7,
    hp: 80,
    ruleset: runRuleset093,
    subject,
    enrolled: [subject],
    period: 20,
    encounter: 'EXAM',
    relics: [],
    deck: ids.map((id, i) => ({ id, uid: 'demo' + i, upgrade: 0 as const })),
  })
  s.hand = ids.map((_, i) => 'demo' + i)
  return s
}
function Combat() {
  const options = usePrefs()
  const [run] = useState(() => start093(7, 'exam', profile))
  const [battle, setBattle] = useState(exam)
  const current = { ...run, floor: 20, period: 20, rev: battle.rev, battle }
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
  <Rev09.Provider value={runRuleset093}>{view === 'art' ? <Filters /> : <Combat />}</Rev09.Provider>,
)
