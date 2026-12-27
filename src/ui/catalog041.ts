import graduation from '../data07/visual07.json'
import visual from '../data06/visual06.json'
import { newCards, newRelics } from './v05/catalog'
import type { CSSProperties } from 'react'
import { cards, advancedLabel, isBuildRuleset } from '../core'
import names from './v041/data/cards.ui.json'
import relics from './v041/data/relics.ui.json'
import builds from './v041/data/builds.ui.json'
import tokens from './v041/data/tokens.json'
import { skinName, type Hero } from './mintCassette/integration/mint'

// This setting is purely visual. It never enters the run snapshot, IDs or RNG.
let displayHero: Hero = 'boy'
export function setDisplayHero(hero: Hero) {
  displayHero = hero
}
export function getDisplayHero() {
  return displayHero
}
export const penAliases = ['펜 찌르기', '연필 내려긋기'] as const

// Display metadata is deliberately independent of offer pools, replay IDs and unlock thresholds.
export const cardUI: Record<string, (typeof names)[keyof typeof names]> = { ...names, ...newCards }
export const relicUI: Record<string, (typeof relics)[keyof typeof relics]> = { ...relics, ...newRelics }
export const buildUI: Record<string, (typeof builds)[keyof typeof builds]> = builds
export const colors041 = {
  ...Object.fromEntries(
    Object.entries(graduation.subjects).map(([k, v]) => ['--mint-' + k.toLowerCase(), v.color]),
  ),
  '--mint-ma': visual.subjects.MA.color,
  '--mint-ar': visual.subjects.AR.color,
  ...Object.fromEntries(
    Object.entries(tokens).flatMap(([key, { light, dark }]) => [
      ['--fx-' + key, light],
      ['--dark-' + key, dark],
    ]),
  ),
} as CSSProperties

const targets: Record<string, string> = {
  단일: '적 하나',
  자신: '나',
  전체: '적 전체',
  손패: '손패',
  '자신·손패': '나 또는 손패',
  '학생·단일': '나 또는 적',
}
export const targetName = (target: string) => targets[target] ?? target
export function upgradeName(id: string, upgrade = 0, temporaryUpgrade = false) {
  if (!cardUI[id]?.plusFace) return ''
  return temporaryUpgrade ? '임시' : upgrade ? '강화' : ''
}
export function cardName(id: string, ruleset?: string, up: number | boolean = 0) {
  const current = isBuildRuleset(ruleset) && cardUI[id]
  const name = skinName(id, displayHero, current ? current.displayName : (cards[id]?.name ?? id))
  return name + (upgradeName(id, Number(up)) && !name.endsWith('+') ? '+' : '')
}
export function relicName(id: string, ruleset?: string) {
  return isBuildRuleset(ruleset) && relicUI[id] ? relicUI[id].displayName : advancedLabel(id)
}

// Only called on legacy rule descriptions. Never use translated strings for comparisons.
const aliases = [...Object.values(cardUI), ...Object.values(relicUI)]
  .filter(({ displayName, legacyName }) => displayName !== legacyName)
  .sort((a, b) => b.legacyName.length - a.legacyName.length)
export const displayCopy = (copy: string) =>
  aliases.reduce(
    (text, item) => text.replaceAll(item.legacyName, item.displayName),
    copy
      .replaceAll('보조 카드', '유틸 카드')
      .replaceAll(penAliases[0], displayHero === 'girl' ? penAliases[1] : penAliases[0]),
  )
