import { useState, type ReactNode } from 'react'
import { CardArt } from './CardArt'
import { RelicArt } from './SchoolArt'
import cards from './v041/data/cards.ui.json'
import relics from './v041/data/relics.ui.json'
import frames from './v041/data/rarity.json'

// Eagerly import the URL strings, not the images. The browser requests only
// pictures in the visible game. The portable builder embeds the same files.
const urls = import.meta.glob<string>('./v041/assets/**/*.{png,svg}', {
  eager: true,
  query: '?url&no-inline',
  import: 'default',
})
function picture(path: string) {
  const url = urls['./v041/' + path]
  if (!url) throw new Error('표시 자료에 등록된 그림을 찾을 수 없습니다. ' + path)
  return url
}
export function frameUrl(grade: string): string {
  const row = frames[grade as keyof typeof frames]
  return picture(row?.frame ?? 'assets/frames/' + grade + '.svg')
}

function ImageWithFallback({
  id,
  path,
  used,
  kind,
  children,
}: {
  id: string
  path: string
  kind: 'card' | 'relic'
  used?: boolean
  children: ReactNode
}) {
  const [failed, setFailed] = useState(false)
  if (failed) return <>{children}</>
  return (
    <img
      className={kind + '-picture'}
      data-card-art={kind === 'card' ? id : undefined}
      data-relic-art={kind === 'relic' ? id : undefined}
      data-used={used}
      src={picture(path)}
      alt=""
      draggable={false}
      onError={() => setFailed(true)}
    />
  )
}

export function CardPicture({ id }: { id: string }) {
  const asset = cards[id as keyof typeof cards]?.art
  const svg = <CardArt id={id} upgrade={0} />
  return asset ? (
    <ImageWithFallback key={asset} kind="card" id={id} path={asset}>
      {svg}
    </ImageWithFallback>
  ) : (
    svg
  )
}

export function RelicPicture({ id, used = false }: { id: string; used?: boolean }) {
  const asset = relics[id as keyof typeof relics]?.art
  const svg = <RelicArt id={id} used={used} />
  return asset ? (
    <ImageWithFallback key={asset} kind="relic" id={id} path={asset} used={used}>
      {svg}
    </ImageWithFallback>
  ) : (
    svg
  )
}
