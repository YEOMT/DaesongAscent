import { createRoot } from 'react-dom/client'
import { useState } from 'react'
import { usePrefs } from '../src/app/preferences'
import { applyCommand, createRunBattle, runRuleset091, runRuleset092 } from '../src/core'
import { blankProfile, start092 } from '../src/run'
import '../src/ui/base.css'
import '../src/ui/battle.css'
import { Battle } from '../src/ui/Battle'
import { CardPicture, RelicPicture } from '../src/ui/Art041'
import { Card041 } from '../src/ui/Card041'
import { HeroProvider } from '../src/ui/mintCassette/Hero'
import '../src/ui/mintCassette/theme'
import art from '../src/data092/art092.json'

const profile = blankProfile('visual092')
const view = location.search.slice(1)
function Filters() {
  return (
    <main className="mint-game">
      {art.map((row) => (
        <section key={row.id} data-drawing={row.id}>
          {/^(?:SO|SC)\d{2}$/.test(row.id) ? (
            <>
              <CardPicture id={row.id} ruleset={runRuleset092} />
              <CardPicture id={row.id} ruleset={runRuleset091} />
              <div style={{ width: 240 }}>
                <Card041 id={row.id} ruleset={runRuleset092} size="tile" />
                <Card041 id={row.id} ruleset={runRuleset092} upgrade={1} size="tile" />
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
  const subject = view === 'science' ? 'SC' : 'SO'
  const ids =
    subject === 'SC' ? ['SC09', 'SC10', 'SC11', 'SC15', 'SC20'] : ['SO02', 'BA01', 'SO03', 'BA02', 'BA03']
  const s = createRunBattle({
    seed: 7,
    hp: 80,
    ruleset: runRuleset092,
    subject,
    enrolled: [subject],
    period: 20,
    encounter: 'EXAM',
    relics: subject === 'SC' ? ['R02'] : ['R47', 'R77'],
    deck: ids.map((id, i) => ({ id, uid: 'demo' + i, upgrade: 0 as const })),
  })
  // Keep both endpoints and the remaining basic in a known order. All
  // subsequent state is resolved by the actual battle and command engine.
  s.hand = ids.map((_, i) => 'demo' + i)
  if (subject === 'SC') {
    s.student.heat = 4
    s.lesson09!.science092!.insulation = 1
  } else s.dawn!.trade = 3
  return s
}
function Combat() {
  const options = usePrefs()
  const [run] = useState(() => start092(7, 'exam', profile))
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
createRoot(document.querySelector('#root')!).render(view === 'art' ? <Filters /> : <Combat />)
