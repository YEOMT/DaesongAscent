import { createRoot } from 'react-dom/client'
import { useState } from 'react'
import { usePrefs } from '../src/app/preferences'
import { applyCommand, createRunBattle, runRuleset091 } from '../src/core'
import { advanceRun, blankProfile, is091, start091 } from '../src/run'
import { blankStudy08 } from '../src/run/study08'
import { steps091 } from '../src/run/unlock08'
import { addCard } from '../src/run/term'
import { victory05 } from '../src/run/advance05'
import '../src/ui/base.css'
import '../src/ui/battle.css'
import { Battle } from '../src/ui/Battle'
import { Ascent05 } from '../src/ui/v05/Ascent05'
import { HeroProvider } from '../src/ui/mintCassette/Hero'
import '../src/ui/mintCassette/theme'

const profile = { ...blankProfile('gifts'), study: { ...blankStudy08(), owned: steps091.map((n) => n.id) } }
function won() {
  const s = start091(122, 'gifts', profile)
  s.floor = s.period = s.local = 20
  s.currentNode = s.graph[19][0].id
  s.visitId = s.runId + '-' + s.currentNode
  s.resolvedPath = s.graph.slice(0, 19).map((row) => row[0].kind)
  s.encounter = 'EXAM'
  s.enrolled = ['KO']
  s.teachers = ['KO']
  s.currentTeacher = 'KO'
  s.starterBySubject.KO = 'KO01'
  s.won = 741
  s.phase = 'BATTLE'
  for (const id of ['KO01', 'KO02', 'KO04', 'KO05', 'KO19', 'KO20']) addCard(s, id, 'fixture')
  victory05(s)
  return s
}
function Offer() {
  const preferences = usePrefs()
  const [run, setRun] = useState(won)
  return (
    <HeroProvider {...preferences}>
      <Ascent05
        {...{ run, preferences, profile }}
        gear={null}
        home={() => {}}
        learn={() => {}}
        expose={() => {}}
        retry={() => {}}
        practice={() => {}}
        send={(a) => {
          const step = advanceRun(run, a)
          if (!step.ok) throw Error(step.error)
          if (!is091(step.state)) throw Error(step.state.ruleset)
          setRun(step.state)
        }}
      />
    </HeroProvider>
  )
}

// Isolate the multi-hit exam in the same fixed scenario as hud081, with a gifted relic already held.
function exam(id: string) {
  let s = createRunBattle({
    seed: 7,
    hp: 80,
    ruleset: runRuleset091,
    subject: 'MA',
    period: 20,
    encounter: 'EXAM',
    relics: [id],
    cash091: 60,
    deck: Array.from({ length: 5 }, (_, i) => ({
      uid: 'guard' + i,
      id: i > 0 || id === 'B12' ? 'BA02' : 'KO01',
      upgrade: 0 as const,
    })),
  })
  if (id === 'B12')
    for (let i = 0; i < 3; i++) {
      const r = applyCommand(s, { kind: 'END_TURN', rev: s.rev })
      if (!r.ok) throw Error(r.error)
      s = r.state
    }
  return s
}
function Combat({ id }: { id: string }) {
  const options = usePrefs()
  const [run] = useState(() => start091(7, 'exam', profile))
  const [battle, setBattle] = useState(() => exam(id))
  const current = {
    ...run,
    floor: 20,
    period: 20,
    won: 60 - (battle.spent091 ?? 0),
    relics: [id],
    rev: battle.rev,
    battle,
  }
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
const id = location.search.slice(1)
createRoot(document.querySelector('#root')!).render(id ? <Combat id={id} /> : <Offer />)
