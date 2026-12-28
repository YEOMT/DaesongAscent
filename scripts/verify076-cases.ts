import attacks from '../docs/brief/v0.7.6/data/attacks.json'
import type { Case076 } from '../tests/verify076-fixtures'

export const byId = new Map(attacks.map((x) => [x.id, x]))
export const special = attacks.filter((x) => x.rarity === '전설' || x.rarity === '융합')
export const normal: Case076[] = []
for (const { id, upgrade075 } of attacks)
  for (const up of (upgrade075 ? [0, 1] : [0]) as (0 | 1)[])
    for (const hero of ['boy', 'girl'] as const) normal.push({ id, up, hero, fixture: 'full', duo: true })
if (normal.length !== 560 || special.length !== 60) throw Error('공격 자료 개수 변경')

export const early: Case076[] = attacks
  .filter((x) => x.id !== 'HI15')
  .map(({ id }) => ({
    id,
    hero: 'boy',
    up: 0,
    duo: id === 'HI18',
    fixture: 'early',
  }))
export const branches: Case076[] = [
  ...special.map(({ id }) => ({ id, duo: true, fixture: 'empty' as const })),
  ...['AR20', 'AR_MU', 'AR_SC', 'AR_KO', 'ET_AR', 'HI_AR', 'SO_AR'].map((id) => ({
    id,
    color: 'BLOCK' as const,
  })),
  { id: 'AR_MU', color: 'SKILL' },
  { id: 'AR20', color: 'SKILL' },
  { id: 'AR_MU', color: 'SKILL', beat: 2 },
  { id: 'AR_MU', color: 'ATTACK', beat: 2 },
  { id: 'AR_MU', color: 'BLOCK', beat: 2 },
  { id: 'SO_MU', beat: 2 },
  { id: 'SO14', trade: 1 },
  { id: 'SO_AR', trade: 1 },
  { id: 'SO_PE', duo: false },
  { id: 'MU14', duo: false },
  { id: 'MU14', duo: true, target: 'e2' },
  { id: 'PE18', duo: false },
  { id: 'HI06', duo: true, fixture: 'empty' },
  { id: 'SC_PE', mode: 'boost' },
  { id: 'SC_PE', mode: 'heal' },
  { id: 'TE02', spend: 0 },
  { id: 'TE02', spend: 1 },
  { id: 'TE02', spend: 2 },
  { id: 'SC05', mode: 'free' },
  { id: 'SC05', mode: 'paid' },
  { id: 'TE14', fixture: 'turn' },
  { id: 'HO20', fixture: 'discard', duo: true, discard: 2 },
  ...[0, 1, 2, 3].map((discard) => ({ id: 'HO20', discard })),
  { id: 'EN_SC', fixture: 'refund' },
  { id: 'EN_SC', fixture: 'lost' },
  { id: 'TE_MU', fixture: 'refund' },
  { id: 'TE_MU', fixture: 'lost', duo: true },
  { id: 'ET12', fixture: 'refund' },
  { id: 'ET12', fixture: 'break' },
  { id: 'TE_EN', fixture: 'refund' },
  ...['MA13', 'AR16', 'PE09', 'HI12', 'HI05', 'EN18', 'PE18'].map((id) => ({
    id,
    fixture: 'empty' as const,
    duo: true,
  })),
  { id: 'BA01', fixture: 'block' },
  { id: 'BA01', fixture: 'partial' },
  { id: 'BA01', speed: 0 },
  { id: 'BA01', fixture: 'evade' },
  { id: 'BA01', fixture: 'disrupt' },
  { id: 'EN03', paid: 1 },
  { id: 'ET_PE', trust: 0 },
  { id: 'ET_SO', trust: 0 },
  { id: 'HO_TE', parts: 0 },
  { id: 'SO_SC', heat: 0 },
  { id: 'AR_SC', heat: 0 },
  { id: 'ET_MA', trust: 0 },
  ...[0, 1, 6, 7, 14, 15, 24, 25].map((loss) => ({ id: 'SC12', loss })),
  { id: 'AR16', speed: 2 },
  { id: 'TE15', reduced: true },
  { id: 'HI12', fixture: 'skip' },
]
export const profiles: Case076[] = [
  { id: 'BA01', hero: 'boy' },
  { id: 'BA01', hero: 'girl' },
  { id: 'PE09' },
  { id: 'SC12', hero: 'girl' },
  { id: 'HI15', duo: true },
  { id: 'HI12', speed: 2, hero: 'girl' },
  { id: 'KO14', duo: true },
  { id: 'HO_TE', reduced: true },
  { id: 'AR_MU', speed: 0 },
  { id: 'MA13', fixture: 'skip' },
  { id: 'SC_MU', low: true, duo: true },
]
