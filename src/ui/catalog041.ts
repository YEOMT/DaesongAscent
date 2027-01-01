import { catalog094, description094 } from '../content/cards094'
import { summary094 } from './v09/copy094'
import { fusionHand094 } from './v09/fusion094'
import { catalog093, description093 } from '../content/cards093'
import { fusion093 } from '../content/fusion093'
import { summary093 } from './v09/copy093'
import { relicListing, current093, current092, isRev09, hasGifts } from './v09/revision'
import { catalog092, description092 } from '../content/cards092'
import { summary092 } from './v09/copy092'
import { describe08 } from './v08/copy08'
import { row09, description09 } from '../content/cards09'
import { ink09, summary09 } from './v09/copy09'
import graduation from '../data07/visual07.json'
import visual from '../data06/visual06.json'
import { newCards, newRelics } from './v05/catalog'
import type { CSSProperties } from 'react'
import {
  cards,
  advancedLabel,
  effectiveCard,
  isBuildRuleset,
  runRuleset08,
  runRuleset071,
  type Card,
} from '../core'
import { authored, speech } from './Effects'
import terms from './v072/terms072.json'
import names from './v041/data/cards.ui.json'
import relics from './v041/data/relics.ui.json'
import builds from './v041/data/builds.ui.json'
import palette from '../../docs/brief/v0.3/data/palette.json'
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
    Object.entries(palette.tokens).flatMap(([key, { light, dark }]) => [
      ['--fx-' + key, light],
      ['--dark-' + key, dark],
    ]),
  ),
} as CSSProperties

const targets: Record<string, string> = {
  단일: terms.target.one,
  자신: terms.target.self,
  전체: terms.target.all,
  손패: terms.target.card,
  '자신·손패': terms.target['student-or-card'],
  '학생·단일': terms.target['student-or-one'],
}
export const targetName = (target: string) => targets[target] ?? target
export function upgradeName(id: string, upgrade = 0, temporaryUpgrade = false) {
  if (!cardUI[id]?.plusFace) return ''
  return temporaryUpgrade ? '임시' : upgrade ? '강화' : ''
}
export function cardName(id: string, ruleset?: string, up: number | boolean = 0) {
  const rows =
    ruleset === 'run-0.9.4'
      ? catalog094
      : current093(ruleset)
        ? catalog093
        : current092(ruleset)
          ? catalog092
          : row09
  if (isRev09(ruleset) && rows[id]) return rows[id].name + (up ? '+' : '')
  if (current093(ruleset) && fusion093[id]) return fusion093[id].name
  const current = isBuildRuleset(ruleset) && cardUI[id]
  const name = skinName(id, displayHero, current ? current.displayName : (cards[id]?.name ?? id))
  return name + (upgradeName(id, Number(up)) && !name.endsWith('+') ? '+' : '')
}
export function relicView(id: string, ruleset?: string): (typeof relicUI)[string] {
  const row = relicListing(ruleset)[id]
  const legacy = relicUI[id]
  if (!row || row.decision === '제외' || (legacy && !hasGifts(ruleset))) return legacy
  return {
    id,
    displayName: row.name,
    legacyName: legacy?.legacyName ?? row.name,
    subject: row.subject,
    effectText: ink09([row.effect, row.cost].filter(Boolean).join(' ')),
    usesPerBattle: Number(row.limit.match(/전투당? (\d+)회/)?.[1] ?? 0),
    lore: legacy?.lore ?? '',
    unlockPoints: 0,
    art: row.file,
  }
}
export function relicName(id: string, ruleset?: string) {
  if (hasGifts(ruleset) || !relicUI[id]) {
    const view = relicView(id, ruleset)
    if (view) return view.displayName
  }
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

/** One physical identity for the print, its accessible name and the inspection panel.
 * The UID is never inferred from a prototype or a translated display name. */
export type CardIdentity = {
  id: string
  ruleset?: string
  uid?: string
  upgrade?: number | boolean
  temporaryUpgrade?: boolean
  processed?: number
  copiedFrom?: string
}

function explanation(card: Card, processed: number, face: string[], note: string) {
  const [[, a, b, c], second] = card.ops
  switch (card.id) {
    case 'BA03':
      return `[hit|${a + processed} 피해]를 준 뒤 [debuff|빈틈 ${second[1]}]을 남긴다. ${second[1] === 1 ? '이번 턴' : '다음 내 턴까지'} 이 적에게 주는 후속 직접 공격 [hit|피해가 50%] 늘어난다. 소수점은 버린다.`
    case 'EN03':
      return `[guard|방어]를 전부 써서 그만큼 [hit|피해]를 준다. ${a ? '[hit|' + a + ' 피해] 추가. ' : ''}[guard|방어 1] 이상이 필요하다.`
    case 'SC02':
      return `적 전체에 [hit|${a} 피해]. [resource|열]을 전부 쓴다. [resource|열 1]당 [hit|${b} 피해] 추가.`
    case 'TE14':
      return `직접 내면 적 하나에게 [hit|${a} 피해]. 골라 버리면 대신 적 전체에 [hit|${second[1]} 피해]. 턴 종료 때는 발동하지 않는다.`
    case 'TE17':
      return `직접 내면 [guard|방어 ${a}]. 골라 버리면 대신 [guard|방어 ${second[1]}]. 턴 종료 때는 발동하지 않는다.`
    case 'PE04':
      return `[hit|${a}×${c} 피해]. [resource|기세]를 전부 쓴다. [resource|기세 1]당 매 타격에 [hit|${b} 피해] 추가. 이 공격은 기세를 쌓지 않는다.`
    case 'KO01':
      return `[hit|${a} 피해]. [resource|원고]를 지워 그 값의 절반만큼 피해를 더한다. 소수점은 버리고 [hit|최대 ${b}]까지 더한다.`
    case 'MU01':
      return `적 하나에게 [hit|${a} 피해]. [resource|셋째 박자]라면 살아 있는 모든 적에게 다시 [hit|${b} 피해].`
    case 'MA01':
      return `[hit|${a} 피해]에 [resource|수열 1칸]당 [hit|${b} 피해] 추가. 3칸 이상이면 [guard|방어 ${c}]. 수열을 비운다.`
    case 'MA02':
      return `[guard|방어 ${a}]. 직전 카드의 [flow|기본 비용이 2]라면 [hit|${b} 피해].`
    case 'AR03':
      return `[guard|방어 ${a}]. 밑색이 파랑이면 [guard|방어 ${b}] 추가.`
    case 'HI04':
      return `[hit|${a} 피해]. 이 적의 [resource|연표 두 칸]을 더한 만큼 피해를 더한다. [hit|최대 ${b} 추가].`
    case 'HO03':
      return `[hit|${a} 피해]. [flow|1장 뽑고] [flow|1장 버린다]. 도시락이 있으면 [resource|1칸]을 써서 [guard|방어 ${b}]를 얻는다.`
    case 'ET01':
      return `[guard|방어 ${a}]. 이번 턴 첫 약속이면 이후 카드를 [control|1장까지만] 더 낸다. 지키면 [resource|신뢰 1]을 얻고 다음 턴에 [flow|1장 더 뽑는다].`
    case 'SO02':
      return `[hit|${a} 피해]. 이번 턴 직전 과목이 있고 사회와 다르면 [flow|1장 뽑는다].`
    default:
      if (card.id.includes('_') && note) return note
      return [face.join(' · '), note].filter(Boolean).join('. ')
  }
}

export function cardView({
  id,
  ruleset = runRuleset071,
  uid,
  upgrade,
  temporaryUpgrade,
  processed = 0,
}: CardIdentity) {
  const modern =
    isRev09(ruleset) &&
    (ruleset === 'run-0.9.4'
      ? catalog094
      : current093(ruleset)
        ? catalog093
        : current092(ruleset)
          ? catalog092
          : row09)[id]
  const combo = current093(ruleset) && fusion093[id]
  const describe =
    ruleset === 'run-0.9.4'
      ? description094
      : current093(ruleset)
        ? description093
        : current092(ruleset)
          ? description092
          : description09
  const summarize =
    ruleset === 'run-0.9.4'
      ? summary094
      : current093(ruleset)
        ? summary093
        : current092(ruleset)
          ? summary092
          : summary09
  const state = modern
    ? temporaryUpgrade
      ? '임시'
      : upgrade
        ? '강화'
        : ''
    : upgradeName(id, Number(upgrade), temporaryUpgrade)
  const card = effectiveCard(id, state ? 1 : 0, undefined, ruleset)
  const revised = ruleset === 'run-0.9.4' ? fusionHand094(id) : undefined
  const name = cardName(id, ruleset, !!state)
  const row = modern
    ? {
        ...cardUI[id],
        displayName: modern.name,
        rarity: modern.rarity,
        cost: modern.cost,
        role: card.kind === 'BY_MODE' ? '선택' : terms.role[card.kind],
        target: terms.target[card.target],
        face: [ink09(describe(id))],
        plusFace: [ink09(describe(id, 1))],
        hand: summarize(id, false),
        plusHand: summarize(id, true),
        detail: ink09(describe(id, state ? 1 : 0)),
        lore: '',
      }
    : revised
      ? {
          ...cardUI[id],
          displayName: card.name,
          cost: card.cost,
          face: [ink09(card.text)],
          hand: revised,
          detail: ink09(card.text),
          target: terms.target[card.target],
        }
      : combo
        ? {
            ...cardUI[id],
            displayName: combo.name,
            cost: card.cost,
            face: [ink09(combo.effect)],
            hand: summary093(id, false),
            detail: ink09(combo.effect),
            target: terms.target[card.target],
          }
        : cardUI[id]
  const role = card.kind === 'BY_MODE' ? row.role : terms.role[card.kind]
  const target = targetName(row.target)
  const face = ((state && row.plusFace) || row.face).filter(Boolean)
  const hand = ((state && row.plusHand) || row.hand).filter(Boolean)
  if (processed && id.startsWith('BA')) {
    const value = card.ops[0][1] + processed
    const main = id === 'BA02' ? '[guard|방어 ' + value + ']' : '[hit|' + value + ' 피해]'
    hand[0] = face[0] = main + (id === 'BA03' ? ' · [debuff|빈틈 ' + card.ops[1][1] + ']' : '')
  }
  const copy08 =
    !modern &&
    !combo &&
    !revised &&
    (ruleset === runRuleset08 || isRev09(ruleset)) &&
    describe08(card, !!state, processed)
  const detail =
    modern || combo || revised ? row.detail : copy08 || explanation(card, processed, face, row.detail)
  if (copy08) face.splice(0, face.length, copy08)
  const flags = [
    temporaryUpgrade && terms.states.temporaryUpgrade,
    processed > 0 && '가공 +' + processed,
  ].filter(Boolean)
  const label = [
    name,
    row.rarity,
    '정신력 ' + (card.variableCost ?? card.cost),
    role,
    row.subject,
    target,
    ...flags,
    ...face.map((line) => speech(authored(line))),
  ].join(' · ')
  return {
    id,
    uid,
    ruleset,
    row,
    name,
    role,
    target,
    cost: card.variableCost ?? card.cost,
    state,
    face,
    hand,
    detail,
    label,
    processed,
  }
}
