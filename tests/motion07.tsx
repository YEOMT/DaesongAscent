import { Cast072 } from './r4'
import { createRoot } from 'react-dom/client'
import { useState, useLayoutEffect, useRef } from 'react'
import '../src/ui/base.css'
import '../src/ui/battle.css'
import { Battle } from '../src/ui/Battle'
import { HeroProvider } from '../src/ui/mintCassette/Hero'
import '../src/ui/mintCassette/theme'
import {
  createRunBattle,
  runRuleset071,
  runRuleset07,
  type DawnEncounter,
  type Subject07,
  type RunCard,
} from '../src/core'
import { start071, blankProfile } from '../src/run'
import { advance, createRecord } from '../src/persistence'
import { usePrefs } from '../src/app/preferences'
import { useSound } from '../src/audio/sound'

import { Actor } from '../src/presentation'
import { rig } from '../src/presentation/rig'
import visual from '../src/data07/visual07.json'
import encounters from '../src/data07/encounters07.json'
type Cast = keyof typeof visual.motions
function Sheet() {
  const wrap = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const actors = Array.from(wrap.current!.querySelectorAll<SVGSVGElement>('svg[data-actor]')).map((el) => {
      const clock = rig(el)
      const id = clock.id as Cast
      const { contactMs, recoverMs } = visual.motions[id]
      if (el.dataset.actor === 'attack') clock.attack(contactMs, contactMs, recoverMs, 45, false, 'dawn')
      if (el.dataset.actor === 'hurt') clock.hit(45, false, false, 45)
      return clock
    })
    return () => actors.forEach((clock) => clock.dispose())
  }, [])
  return (
    <div ref={wrap} style={{ display: 'grid', gridTemplateColumns: 'repeat(6,1fr)', background: '#fff9eb' }}>
      {(Object.keys(visual.motions) as Cast[]).map((id) =>
        ['idle', 'attack', 'hurt'].map((pose) => <Actor key={id + pose} id={pose} kind={id} />),
      )}
    </div>
  )
}
// Test-only checkpoints: play and all follow-up inputs still pass through
// the production command, event, targeting and playback APIs.
function prepareHand074(scene: string) {
  const approved = ['BA01', 'BA02', 'SC17', 'SC13', 'SC12']
  const ids =
    scene === 'chain'
      ? ['BA02', 'MA02', 'AR03', 'EN03', 'BA01']
      : scene === 'discard'
        ? ['TE11', 'TE14', 'BA02', 'BA01', 'TE17']
        : scene === 'nine'
          ? [...approved, 'AR06', 'MA_AR', 'EN03', 'SC16']
          : scene === 'six'
            ? [...approved, 'AR06']
            : approved
  const deck: RunCard[] = [...ids, 'BA03', 'BA01'].map((id, i) => ({
    id,
    uid: 'u' + i,
    upgrade: id === 'AR06' || (id === 'BA02' && !['chain', 'discard'].includes(scene)) ? 1 : 0,
  }))
  const state = createRunBattle({
    ruleset: runRuleset071,
    deck,
    seed: 11,
    encounter: 'MILK071',
    hp: 80,
    period: 88,
    subject: 'AR',
    link: false,
    enrolled: ['SC', 'EN', 'TE', 'MA', 'AR'],
    major: 'AR',
    bellSubjects: ['MA', 'AR'],
  })
  state.hand = deck.slice(0, ids.length).map((c) => c.uid)
  state.draw = deck.slice(ids.length).map((c) => c.uid)
  state.student.heat = scene === 'chain' || scene === 'discard' ? 0 : 2
  state.student.energy = 8
  // Same card, opponent and seed. Only the initial heat or guard changes.
  if (scene === 'guarded' || scene === 'blocked') state.enemies[0].block = scene === 'blocked' ? 20 : 16
  if (scene === 'cold' || scene === 'power') state.student.heat = scene === 'power' ? 3 : 0
  return { ...createRecord({ deck: 'EN', encounter: 'BOOK', seed: 11 }), state, ruleset: state.ruleset }
}

function prepare() {
  const params = new URLSearchParams(location.search)
  const scene = params.get('hand074')
  if (scene) return prepareHand074(scene)
  const key = params.get('fight') ?? 'DAWN_PAPER'
  const info = [encounters.intro, ...encounters.elites, ...encounters.final].find((e) => e.id === key)
  const milk = key === 'MILK071'
  const solo = !info && !milk
  const encounter = milk ? 'MILK071' : info ? (info.id as DawnEncounter) : 'EXAM'
  const subject = solo ? (key as Subject07) : 'AR'
  const swapping = params.has('discard')
  const classes = params.has('cases')
  const hand = Number(params.get('hand072'))
  const ids = hand
    ? ['BA01', 'BA02', 'BA03', 'HI04', 'TE11', 'TE14'].slice(0, hand)
    : swapping
      ? ['HO19', 'HO20', 'BA02', 'SO01', 'BA01', 'HI02', 'HO11']
      : classes
        ? ['HI01', 'HO02', 'ET01', 'SO01', 'BA02']
        : ['BA01', 'BA02', 'MA01', 'AR03', 'AR01']
  const deck: RunCard[] = ids.map((id, i) => ({ id, uid: 'u' + i, upgrade: hand && i === 3 ? 1 : 0 }))
  const state = createRunBattle({
    ruleset: milk || hand ? runRuleset071 : runRuleset07,
    deck,
    seed: 11,
    encounter,
    hp: 80,
    period: milk ? 88 : (info?.floor ?? 60),
    subject,
    link: false,
    ...(hand ? { effects: { hand: hand - 5 }, reservedUids: ['u0', 'u1'] } : {}),
    enrolled: hand
      ? ['TE', 'HI', 'HO', 'ET', 'AR']
      : solo
        ? ['KO', 'EN', subject]
        : classes || swapping
          ? ['HI', 'HO', 'ET', 'SO', 'AR']
          : ['MA', 'HI', 'HO', 'ET', 'AR'],
    ...(!solo
      ? {
          major: 'AR',
          majorRelic: 'SP_AR',
          bellSubjects: [hand || classes || swapping ? 'HI' : 'MA', 'AR'],
          relics: milk ? ['R54'] : ['R37', 'R40', 'R42', 'R44'],
        }
      : {}),
    ...(swapping ? { reservedUids: ['u0', 'u1'] } : {}),
  })
  if (params.has('recoil')) {
    const loss = Number(params.get('recoil'))
    state.turn = 3
    state.dawn!.slots = 2
    state.dawn!.loss = loss
    delete state.dawn!.question
    state.enemies[0].hp = 230 - loss
  }
  if (params.has('broadcast')) {
    const loss = Number(params.get('broadcast'))
    state.dawn!.loss = loss
    state.enemies[1].hp -= loss
  }
  return { ...createRecord({ deck: 'EN', encounter: 'BOOK', seed: 11 }), state, ruleset: state.ruleset }
}
function Harness() {
  const [record, save] = useState(prepare)
  const [run] = useState(() =>
    new URLSearchParams(location.search).has('hand074')
      ? start071(11, 'hand074', blankProfile('hand'))
      : null,
  )
  const current = run && { ...run, floor: 88, period: 88, rev: record.state.rev, battle: record.state }
  const options = usePrefs()
  useSound('NORMAL_1', options.prefs)
  return (
    <HeroProvider {...options}>
      {current ? (
        <Battle
          {...options}
          gear={null}
          home={() => {}}
          run={current}
          execute={async (command) => {
            const step = advance(record, command)
            if (!step.ok) throw Error('승인되지 않은 전투 명령')
            save(step.record)
            return { after: step.record.state, events: step.events }
          }}
        />
      ) : (
        <Battle {...options} gear={null} record={record} save={save} home={() => {}} retry={() => {}} />
      )}
    </HeroProvider>
  )
}
createRoot(document.querySelector('#root')!).render(
  location.search === '?r4' ? <Cast072 /> : location.search === '?sheet' ? <Sheet /> : <Harness />,
)
