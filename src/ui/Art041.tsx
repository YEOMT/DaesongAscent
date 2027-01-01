import { relicArt091, relicCell091 } from './mintCassette/integration/relicArt091'
import { useState } from 'react'
import { isBuildRuleset, runRuleset04 } from '../core'
import { current093, current092, isRev09 } from './v09/revision'
import art093 from '../data093/art093.json'
const sources093 = new Map(
  art093.map((row) => [row.id, { ...row, path: row.path.replace('src/ui/mintCassette/mint/', '') }]),
)
import art092 from '../data092/art092.json'

const sources092 = new Map(
  art092.map((row) => [row.id, { ...row, path: row.path.replace('src/ui/mintCassette/mint/', '') }]),
)

import { useRev09 } from './Rev09'
import { cardArt09 } from './mintCassette/integration/cardArt09'
import { getDisplayHero } from './catalog041'
import { cardKey, frames } from './mintCassette/integration/mint'
import { mintURL } from './mintCassette/integration/assets'
import { glyphPath } from './Glyph'

export function frameUrl(grade: string) {
  return mintURL('frames/' + (frames[grade] ?? grade) + '.svg')
}
type PictureProps = {
  id: string
  art: string
  kind: 'card' | 'relic'
  path?: string
  used?: boolean
  level?: number
  lazy?: boolean
}

// Keep the game ID distinct from the cosmetic file key. Asset failures can
// never recurse through CardArt or RelicArt, which are clients of this component.
function Picture({ id, art, kind, used, level, lazy, path }: PictureProps) {
  const [failed, setFailed] = useState(false)
  const relative = path ?? kind + 's/' + art + '.svg'
  let src: string | undefined
  try {
    src = mintURL(relative)
  } catch (error) {
    if (import.meta.env.DEV) console.warn('그림 경로 누락', id, relative, error)
  }
  if (failed || !src)
    return (
      <svg
        data-art-error={relative}
        aria-hidden="true"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth="1.8"
        fill="none"
      >
        <path d={glyphPath(kind === 'card' ? 'Icon.cards' : 'UI.relic')} />
      </svg>
    )
  return (
    <img
      className={kind + '-picture'}
      data-card-art={kind === 'card' ? id : undefined}
      data-relic-art={kind === 'relic' ? id : undefined}
      data-mint-art={art}
      data-used={used}
      data-level={level}
      src={src}
      loading={lazy ? 'lazy' : undefined}
      alt=""
      draggable={false}
      onError={() => {
        if (import.meta.env.DEV) console.warn('그림 로드 실패', id, relative)
        setFailed(true)
      }}
    />
  )
}
export function CardPicture({
  id,
  ruleset,
  upgrade = 0,
  lazy,
}: {
  id: string
  ruleset?: string
  upgrade?: number
  lazy?: boolean
}) {
  const version = useRev09()
  // CardArt passes '' for the original battle lab. Omitted rulesets in the gallery use 0.4.
  const rev = ruleset ?? (typeof version === 'string' ? version : undefined)
  const row =
    (current093(rev) ? sources093.get(id) : undefined) ?? (current092(rev) ? sources092.get(id) : undefined)
  if (row?.viewBox)
    return <Sheet kind="card" id={id} level={upgrade} cell={{ ...row, width: 1254, height: 1254 }} />
  // These are final source paths, never follow a second ID alias at the destination.
  const art = row
    ? row.path.replace(/^cards\//, '').replace(/\.svg$/, '')
    : (ruleset === undefined && version) || isRev09(ruleset)
      ? cardArt09(id, getDisplayHero())
      : cardKey(id, getDisplayHero(), !isBuildRuleset(ruleset ?? runRuleset04))
  return <Picture key={art} path={row?.path} kind="card" id={id} art={art} level={upgrade} lazy={lazy} />
}
function Sheet({
  id,
  kind,
  cell,
  level,
  used,
}: Omit<PictureProps, 'art'> & { cell: { path: string; viewBox: string; width: number; height: number } }) {
  return (
    <svg
      className={kind + '-picture'}
      data-card-art={kind === 'card' ? id : undefined}
      data-relic-art={kind === 'relic' ? id : undefined}
      data-mint-art={id}
      data-level={level}
      data-used={used}
      aria-hidden="true"
      viewBox="0 0 100 100"
      width={100}
      height={100}
    >
      <svg width="100" height="100" viewBox={cell.viewBox} overflow="hidden">
        <image href={mintURL(cell.path)} width={cell.width} height={cell.height} />
      </svg>
    </svg>
  )
}
export function RelicPicture({ id, used = false, lazy }: { id: string; used?: boolean; lazy?: boolean }) {
  const current = useRev09()
  const row =
    (current === 'run-0.9.3' || current === 'run-0.9.4' ? sources093.get(id) : undefined) ??
    sources092.get(id)
  const cell = row?.viewBox ? { ...row, width: 1254, height: 1254 } : relicCell091(id)
  if (cell) return <Sheet kind="relic" id={id} used={used} cell={cell} />
  const art = row ? row.path.replace(/^relics\//, '').replace(/\.svg$/, '') : relicArt091(id)
  return <Picture key={id} kind="relic" id={id} art={art} used={used} lazy={lazy} />
}
