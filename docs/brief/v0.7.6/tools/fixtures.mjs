export function initial(
  createRunBattle,
  runRuleset071,
  id = 'SC12',
  up = 0,
  duo = false,
) {
  const subjects = Array.from(
      new Set([
        ...(id.startsWith('BA') ? [] : id.split('_').map((i) => i.slice(0, 2))),
        'AR',
        'HO',
        'MA',
        'ET',
        'SC',
        'TE',
        'PE',
      ]),
    ).slice(0, 5),
    major = subjects.at(-1)
  const ids = [id, 'BA01', 'BA02', 'TE11', 'BA03', 'BA02', 'BA01', 'BA02']
  const deck = ids.map((id, i) => ({
    id,
    uid: 'u' + i,
    upgrade: i === 0 ? up : 0,
  }))
  const state = createRunBattle({
    ruleset: runRuleset071,
    subject: major,
    period: duo ? 7 : 88,
    seed: 11,
    encounter: duo ? 'GRADING' : 'MILK071',
    hp: 80,
    deck,
    enrolled: subjects,
    major,
    bellSubjects: [major, subjects[0]],
    link: false,
  })
  state.hand = deck.slice(0, 5).map((c) => c.uid)
  state.draw = deck.slice(5).map((c) => c.uid)
  state.student.energy = 8
  return state
}
export function sample(core, id, up = 0, rich = true, duo = false, opt = 0) {
  let state = initial(core.createRunBattle, core.runRuleset071, id, up, duo)
  if (rich) {
    Object.assign(state.student, {
      hp: 39,
      block: 12,
      amplifiable: 12,
      parts: 3,
      heat: 2,
      momentum: 2,
    })
    Object.assign(state.festival, {
      length: 2,
      previous: 2,
      color: 'ATTACK',
      end: 2,
    })
    Object.assign(state.dawn, {
      lunch: 2,
      trust: 2,
      trade: 2,
      lastSubject: 'AR',
      lastRole: 'BLOCK',
    })
    Object.assign(state.advanced, {
      manuscript: { kind: 'ATTACK', value: 8 },
      beat: 2,
    })
    Object.assign(state.enemies[0], {
      poison: 3,
      burn: { uid: 'u2', turns: 2, amount: 2 },
    })
  }
  const plays = core
    .playOptions(state, 'u0')
    .sort(
      (a, b) =>
        (b.spend ?? 0) -
        (a.spend ?? 0) +
        (b.target ? 10 : 0) -
        (a.target ? 10 : 0),
    )
  const out = []
  for (let play of plays) {
    let s = state,
      r = core.applyCommand(s, play)
    if (!r.ok) continue
    if (r.state.festival.pending) {
      const p = r.state.festival.pending
      const c =
        p.kind === 'HO19' || p.kind === 'HO20'
          ? { kind: 'DISCARD', uids: p.candidates.slice(0, p.max) }
          : p.kind === 'AR07'
            ? { kind: 'PAINT', color: 'ATTACK' }
            : { kind: 'CHOOSE', uid: p.candidates[0] }
      if (
        p.kind === 'HO20' ||
        p.kind === 'HO19' ||
        p.kind === 'HO06' ||
        p.kind === 'SO07'
      ) {
        s = r.state
        r = core.applyCommand(s, { ...c, rev: s.rev })
        if (!r.ok) continue
      }
    }
    const hits = r.events.filter(
      (x) => x.type === 'DAMAGE' && x.source === 'student',
    )
    out.push({ s, r, hits, play })
  }
  return out.find((o) => o.hits.some((h) => h.damage > 0)) ?? out[0]
}
