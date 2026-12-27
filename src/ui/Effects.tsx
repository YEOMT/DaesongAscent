import { Fragment, type ReactNode } from 'react'
import { amounts, spokenAmounts } from '../core'
import palette from '../../docs/brief/v0.3/data/palette.json'
import './effects.css'

export type Tone = keyof typeof palette.tokens | 'ink' | 'quiet'
export type Part = { tone: Tone; text: string; speech?: string; cancelled?: boolean }
export type Line = Array<string | Part>
export function part(tone: Tone, text: string, speech?: string): Part {
  return { tone, text, speech }
}
export function strike(hits: number[]): Part {
  return part('hit', amounts(hits) + ' 피해', spokenAmounts(hits) + ' 피해')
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
}: {
  kind: Tone
  children: ReactNode
  speech?: string
  cancelled?: boolean
}) {
  return (
    <span
      data-tone={kind}
      role={speech ? 'img' : undefined}
      aria-label={speech}
      data-struck={cancelled || undefined}
    >
      {children}
    </span>
  )
}
export function EffectText({ parts }: { parts: Line }) {
  return (
    <>
      {parts.map((p, i) =>
        typeof p === 'string' ? (
          p
        ) : (
          <Effect key={i} kind={p.tone} speech={p.speech} cancelled={p.cancelled}>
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
export function Rich({ text }: { text: string | readonly string[] }) {
  const rows = typeof text === 'string' ? [text] : text
  return (
    <>
      {rows.map((row, i) => (
        <Fragment key={i}>
          {i > 0 && <br />}
          <EffectText parts={authored(row)} />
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
