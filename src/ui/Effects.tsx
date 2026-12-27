import { Fragment, type ReactNode } from 'react'
import { amounts } from '../core'
import { Glyph } from './Glyph'
import palette from '../../docs/brief/v0.3/data/palette.json'
import './effects.css'

export type Tone = keyof typeof palette.tokens | 'ink' | 'quiet'
export type Part = {
  tone: Tone
  text: string
  speech?: string
  cancelled?: boolean
  value074?: 'hit' | 'guard'
  armed074?: boolean
}
export type Line = Array<string | Part>
export function part(tone: Tone, text: string, speech?: string): Part {
  // Accept only a marked damage expression. These digits are already resolved
  // display amounts. They never affect the play or the outcome of a condition.
  const repeated = tone === 'hit' && /^(.*?)(\d+(?:×\d+)?(?:\s*\+\s*\d+(?:×\d+)?)*) 피해$/.exec(text)
  if (!speech && repeated && /[×+]/.test(repeated[2])) speech = repeated[1] + readGroups(repeated[2])
  return { tone, text, speech }
}
function readGroups(text: string) {
  return text
    .split(/\s*\+\s*/)
    .map((group) => {
      const [value, times] = group.split('×')
      return value + ' 피해' + (times ? '씩 ' + times + '회' : '')
    })
    .join(', 이어서 ')
}
export function spokenDamage(hits: number[]) {
  return hits.length ? readGroups(amounts(hits)) : ''
}
export function strike(hits: number[]): Part {
  return part('hit', amounts(hits).replaceAll('+', ' + ') + ' 피해', spokenDamage(hits))
}
export function speech(line: Line) {
  return line.map((token) => (typeof token === 'string' ? token : (token.speech ?? token.text))).join('')
}
export function separate(parts: Line, separator = ' · '): Line {
  return parts.flatMap((p, i) => (i ? [separator, p] : [p]))
}
export function Effect({
  kind,
  children,
  speech,
  cancelled,
  value074,
  armed074,
}: {
  kind: Tone
  children: ReactNode
  speech?: string
  cancelled?: boolean
  value074?: Part['value074']
  armed074?: boolean
}) {
  return (
    <span
      data-tone={kind}
      data-value074={value074}
      data-armed074={armed074 || undefined}
      role={speech ? 'img' : undefined}
      aria-label={speech}
      data-struck={cancelled || undefined}
    >
      {children}
    </span>
  )
}
export function EffectText({ parts, icons }: { parts: Line; icons?: boolean }) {
  return (
    <>
      {parts.map((p, i) =>
        typeof p === 'string' ? (
          p
        ) : (
          <Effect
            key={i}
            kind={p.tone}
            speech={p.speech}
            cancelled={p.cancelled}
            value074={p.value074}
            armed074={p.armed074}
          >
            {icons && p.tone !== 'ink' && p.tone !== 'quiet' && <Glyph icon={'Tone.' + p.tone} />}
            {p.text}
          </Effect>
        ),
      )}
    </>
  )
}

// Only explicitly tagged author copy enters this adapter. Live effects are
// produced by the ruleset and passed as structured parts, never inferred
// from a Korean translation or a damage example.
export function authored(text: string): Line {
  const [prefix, ...chunks] = text.split('[')
  const line: Line = prefix ? [prefix] : []
  for (const chunk of chunks) {
    const marker = chunk.indexOf('|'),
      end = chunk.indexOf(']')
    const key = chunk.slice(0, marker)
    if (marker < 1 || end <= marker || !Object.hasOwn(palette.tokens, key)) {
      line.push('[' + chunk)
      continue
    }
    line.push(part(key as Tone, chunk.slice(marker + 1, end)))
    if (chunk.length > end + 1) line.push(chunk.slice(end + 1))
  }
  return line
}
export function Rich({ text, icons }: { text: string | readonly string[]; icons?: boolean }) {
  const rows = typeof text === 'string' ? [text] : text
  return (
    <>
      {rows.map((row, i) => (
        <Fragment key={i}>
          {i > 0 && <br />}
          <EffectText parts={authored(row)} icons={icons} />
        </Fragment>
      ))}
    </>
  )
}

const icons: Record<string, Tone> = {
  blade: 'hit',
  prime: 'hit',
  counter: 'hit',
  launcher: 'hit',
  reserve: 'hit',
  convert: 'hit',
  release: 'hit',
  eruption: 'hit',
  deadline: 'hit',
  guard: 'guard',
  dodge: 'guard',
  device: 'guard',
  reserve_guard: 'guard',
  insurance: 'guard',
  amplify: 'guard',
  outline: 'guard',
  evade: 'guard',
  opening: 'debuff',
  disrupt: 'debuff',
  charge: 'debuff',
  crust: 'debuff',
  lost: 'debuff',
  draw: 'flow',
  discard: 'flow',
  exhaust: 'flow',
  hold: 'flow',
  process: 'resource',
  machine: 'hit',
  burn: 'dot',
  chain: 'resource',
  comeback: 'resource',
  energy: 'flow',
  dust: 'flow',
  heat: 'resource',
  parts: 'resource',
  momentum: 'resource',
  cool: 'resource',
  beaker: 'resource',
  note: 'resource',
  slot2: 'resource',
  hp_cost: 'pay',
  finish: 'control',
  redLine: 'control',
  confiscated: 'control',
  lock: 'control',
  heal: 'heal',
}
export function tone(icon: string): Tone {
  return icons[icon] ?? 'ink'
}

export function resolved(hit: {
  dodged: boolean
  blocked: number
  damage: number
  reduced?: number
  cause?: string
}): Line {
  if (hit.dodged) return [part('guard', '회피')]
  const out: Line = []
  if (hit.blocked) out.push(part('guard', hit.blocked + ' 막음'))
  if (hit.reduced) out.push(part('guard', '멈춘 초침으로 ' + hit.reduced + ' 감소'))
  if (hit.damage)
    out.push(
      part(hit.cause === 'burn' || hit.cause === 'poison' ? 'dot' : 'hit', '실제 ' + hit.damage + ' 피해'),
    )
  else out.push(part('guard', hit.blocked && !hit.reduced ? '완전 방어' : '피해 없음'))
  return separate(out)
}
