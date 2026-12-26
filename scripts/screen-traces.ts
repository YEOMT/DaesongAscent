import { advanceRun, createRun, type RunAction, type RunState } from '../src/run'
import { search } from '../scripts/ascent/decide'
function step(s: RunState, a: RunAction) {
  const r = advanceRun(s, a)
  if (!r.ok) throw Error(r.error + ' ' + JSON.stringify(a))
  return r.state
}
// Only reach a scene by playing accepted commands. exportRun/replayRun validates the complete trace.
function scenes(seed = 0) {
  const registration = step(createRun(seed, 'screen' + seed), { kind: 'REGISTER', subject: 'SC' })
  const first = step(registration, { kind: 'PICK_STARTER', id: 'SC03', tutorial: false })
  function clear(initial: RunState) {
    let s = initial
    while (s.phase === 'BATTLE' && s.rev < 120) {
      const { commands } = search(s.battle!, false, 48)
      if (!commands.length) throw Error('empty search')
      for (const command of commands) {
        s = step(s, { kind: 'COMBAT', command })
        if (s.phase !== 'BATTLE') break
      }
    }
    if (!s.offer) throw Error('no offer ' + s.phase)
    return s
  }
  function accept(s: RunState, idx = 0) {
    return step(s, { kind: 'REWARD', offerId: s.offer!.id, card: s.offer!.cards[idx] })
  }
  const reward = clear(first)
  const route = accept(clear(accept(reward, 1)))
  const elite = step(route, { kind: 'ROUTE', route: route.encounters!.elite })
  const counsel = accept(clear(step(route, { kind: 'ROUTE', route: 'NOISE' })))
  const lunch = step(counsel, { kind: 'LEAVE' })
  const study = step(lunch, { kind: 'RESERVE', uid: 'r009' })
  return { registration, first, reward, route, elite, counsel, lunch, study }
}

process.stdout.write(JSON.stringify(scenes()))
