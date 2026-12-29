import { relicArt091, relicCell091 } from './mintCassette/integration/relicArt091'
import { useState } from 'react'
import { isBuildRuleset, runRuleset04, runRuleset09, runRuleset091 } from '../core'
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
  used?: boolean
  level?: number
  lazy?: boolean
}

// Keep the game ID distinct from the cosmetic file key. Asset failures can
// never recurse through CardArt or RelicArt, which are clients of this component.
function Picture({ id, art, kind, used, level, lazy }: PictureProps) {
  const [failed, setFailed] = useState(false)
  const relative = kind + 's/' + art + '.svg'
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
  ruleset = runRuleset04,
  upgrade = 0,
  lazy,
}: {
  id: string
  ruleset?: string
  upgrade?: number
  lazy?: boolean
}) {
  const rev09 = useRev09()
  const art =
    rev09 || ruleset === runRuleset09 || ruleset === runRuleset091
      ? cardArt09(id, getDisplayHero())
      : cardKey(id, getDisplayHero(), !isBuildRuleset(ruleset))
  return <Picture key={art} kind="card" id={id} art={art} level={upgrade} lazy={lazy} />
}
export function RelicPicture({ id, used = false, lazy }: { id: string; used?: boolean; lazy?: boolean }) {
  const cell = relicCell091(id)
  if (cell)
    return (
      <svg
        className="relic-picture"
        data-relic-art={id}
        data-mint-art={id}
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
  return <Picture key={id} kind="relic" id={id} art={relicArt091(id)} used={used} lazy={lazy} />
}
