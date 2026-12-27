import { base } from '../content'
import { effectiveCard, type RunCard } from '../core'
import { manuscriptSources, usable05 } from './capabilities05'
import { rules07, type Run07 } from './types'
import sources from '../../docs/brief/v0.4/data/capabilities.json'

export function poisonSource(deck: readonly RunCard[]) {
  const ids = deck.filter((c) => !c.temporary).map((c) => c.id)
  const has = (...s: string[]) => s.some((id) => ids.includes(id))
  return (
    has('HI01', 'HI02', 'HI03', 'HI08', 'HI15', 'HI17', 'HI18', 'HI_HO') ||
    (has('HI_SC') && has(...sources.burn)) ||
    (has('HI_TE') && has(...sources.part)) ||
    (has('HI_MA') && ids.some((id) => /^[A-Z]{2}\d\d$/.test(id))) ||
    (has('HI_AR') &&
      (has('AR07') ||
        deck.some(
          (c) =>
            !c.temporary &&
            c.type !== 'pollution' &&
            c.id !== 'HI_AR' &&
            ['ATTACK', 'BY_MODE'].includes(effectiveCard(c.id, c.upgrade, undefined, rules07).kind),
        )))
  )
}

export function dawnRelic(s: Run07, id: string) {
  const subject = (['HI', 'HO', 'ET', 'SO'] as const)[Math.floor((Number(id.slice(1)) - 37) / 3)]
  if (!subject || !s.enrolled.includes(subject)) return false
  const all = [...usable05(s.deck), ...s.deck.filter((c) => c.type === 'fusion' && !c.temporary)].flatMap(
    (c) => {
      const card = effectiveCard(c.id, c.upgrade, undefined, s.ruleset)
      return card.ops.some(([op, n]) => op === 'pay' && n >= s.hp && card.id !== 'SC05')
        ? []
        : [{ ...c, card }]
    },
  )
  const has = (...ids: string[]) => all.some((c) => ids.includes(c.id))
  if (subject === 'HI') return poisonSource(all) && (id !== 'R39' || has('HI05', 'HI10', 'HI12', 'HI20'))
  const singles = all.filter((c) => c.type === 'subject' && c.subject && s.enrolled.includes(c.subject))
  const trade =
    has('SO01', 'SO07', 'SO12', 'SO15') ||
    singles.some((a) =>
      singles.some((b) => a.subject !== b.subject && a.card.cost + b.card.cost <= base.energy),
    )
  if (subject === 'HO') {
    const fill =
      has('HO01', 'HO02', 'HO06', 'HO10', 'HO12', 'HO18') ||
      (has('HO16') && has('HO03', 'HO11', 'HO19', 'HO20', 'SO07')) ||
      (has('HO_SC') && has('SC01', 'SC04', 'SC05', 'SC18', 'EN_SC')) ||
      (has('HO_KO') && manuscriptSources(all).any) ||
      (has('HO_SO') && trade) ||
      (has('HO_AR') && all.some((c) => c.card.kind === 'SKILL'))
    if (!fill) return false
    if (id === 'R41') return has('HO04', 'HO15')
    if (id === 'R42') {
      const repeat = has('HO01', 'HO02', 'HO06', 'HO16', 'HO18', 'HO_KO', 'HO_SC', 'HO_SO', 'HO_AR')
      return (
        (repeat || all.filter((c) => ['HO10', 'HO12'].includes(c.id)).length >= 2) &&
        has('HO05', 'HO09', 'HO13', 'HO14', 'HO_ET')
      )
    }
    return true
  }
  if (subject === 'ET') {
    const promises = has('ET01', 'ET02', 'ET03', 'ET08', 'ET11', 'ET12', 'ET20')
    if (id === 'R44') return promises
    const roles = new Set(all.map((c) => c.card.kind))
    const keep =
      has('ET01', 'ET03', 'ET08', 'ET12', 'ET20') ||
      (has('ET02') && (roles.has('BLOCK') || roles.has('BY_MODE'))) ||
      (has('ET11') && roles.size > 1 && all.length >= 3)
    if (id === 'R43') return keep
    const trust =
      keep ||
      (has('ET_KO') && manuscriptSources(all).any) ||
      (has('HO_ET') && has('HO01', 'HO02', 'HO06', 'HO18'))
    return trust && has('ET06', 'ET14', 'ET19')
  }
  if (id === 'R46') return trade
  if (id === 'R47')
    return (
      trade &&
      (has(
        'SO04',
        'SO10',
        'SO14',
        'SO19',
        'SO_KO',
        'SO_EN',
        'SO_TE',
        'SO_AR',
        'SO_MU',
        'SO_PE',
        'HI_SO',
        'HO_SO',
      ) ||
        (has('SO08') && singles.some((c) => c.subject !== 'SO' && c.card.cost > 1)) ||
        (has('SO_MA') && all.length >= 3) ||
        (has('SO_SC') && has('SC01', 'SC04', 'SC05', 'SC18', 'EN_SC')) ||
        (has('ET_SO') && has('ET01', 'ET02', 'ET03', 'ET08', 'ET11', 'ET12', 'ET20')))
    )
  return singles.some((x) =>
    singles.some(
      (y) =>
        y.subject !== x.subject &&
        singles.some(
          (z) =>
            z.uid !== x.uid &&
            z.subject === x.subject &&
            x.card.cost + y.card.cost + z.card.cost <= base.energy,
        ),
    ),
  )
}
