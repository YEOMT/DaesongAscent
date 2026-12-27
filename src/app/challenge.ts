import { decks, encounters, labConfig, type BattleConfig, type EncounterId } from '../core'

// Only starting conditions travel. Never pass through the current query, hash or a save.
export function challengeURL(page: string, config: BattleConfig): string | undefined {
  const url = new URL(page)
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return
  const clean = new URL(url.origin)
  clean.pathname = url.pathname
  if (config.lab) {
    clean.searchParams.set('lab', config.lab)
    if (config.lab === 'THRESHOLD') clean.searchParams.set('hp', String(config.hp ?? 45))
  } else {
    clean.searchParams.set('deck', config.deck)
    clean.searchParams.set('enemy', config.encounter)
    clean.searchParams.set('seed', String(config.seed))
  }
  return clean.href
}

function known<T extends object>(items: T, id: string | null): id is keyof T & string {
  return id !== null && Object.hasOwn(items, id)
}

// Run-only festival formations cannot be launched as independent challenges.
function labEncounter(id: string | null): id is EncounterId {
  return known(encounters, id)
}

export function readChallenge(query: string): BattleConfig | undefined {
  if (query.length > 256) return
  const p = new URLSearchParams(query)
  const lab = p.get('lab')
  if (p.size === 1 && (lab === 'WALL' || lab === 'PARTS')) return labConfig(lab)
  if (p.size === 2 && lab === 'THRESHOLD') {
    const hp = p.get('hp')
    if (hp === '45' || hp === '46') return labConfig(lab, Number(hp))
  }
  const deck = p.get('deck')
  const encounter = p.get('enemy')
  const raw = p.get('seed')
  if (
    p.size === 3 &&
    known(decks, deck) &&
    labEncounter(encounter) &&
    raw !== null &&
    /^\d{1,10}$/.test(raw) &&
    Number(raw) <= 0xffffffff
  ) {
    return { deck, encounter, seed: Number(raw) }
  }
}
