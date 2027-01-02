// Pure selectors. Copy integration/ and mint/ as siblings under src/ui/mintCassette/.
// The game supplies the absolute period and the encounter locked at battle start.
import dawn from '../../../data07/encounters07.json' with { type: 'json' }
import graduation from '../../../data07/visual07.json' with { type: 'json' }
import encounters from '../../../data06/encounters06.json' with { type: 'json' }
import visual from '../../../data06/visual06.json' with { type: 'json' }
import actorData from '../mint/actors.json' with { type: 'json' }
import mobile from './mobile-actors.json' with { type: 'json' }
import variants from './rework7-elites.json' with { type: 'json' }
export type Hero = 'boy' | 'girl'
export type ActorID = keyof typeof actorData
export type Place = 'indoor' | 'field' | 'alley'
export type Pose = 'idle' | 'windup' | 'attack' | 'follow' | 'guard' | 'hurt'
export type Source = 'graduation' | 'festival' | 'ascent' | 'regular' | 'afterSchool' | 'preview' | 'lab'
type Rect = { src: number[]; dst: number[] }
type Variant = (typeof variants)['DAWN_PHOTO']['gradCamera']
const elites: Record<string, Partial<Record<ActorID, Variant>>> = variants
function elite(id: ActorID, encounter?: string) {
  return encounter && Object.hasOwn(elites, encounter) ? elites[encounter][id] : undefined
}
export function isEliteVisual(id: ActorID, encounter?: string) {
  return !!elite(id, encounter)
}
// Select by encounter and rig together: other textbook/senior encounters keep their own sheets.
export function wallSheet(id: ActorID, encounter?: string) {
  if (id === 'textbook' && encounter === 'PRINT94') return mobile.PRINT94
  if (id === 'senior' && encounter === 'ROPE94') return mobile.ROPE94
}
export function actorVisual(id: ActorID, encounter?: string) {
  const actor = actorData[id]
  if (!actor) throw new RangeError('Missing actor ' + id)
  const variant = wallSheet(id, encounter) ?? elite(id, encounter)
  return variant ? { ...actor, ...variant } : actor
}
export function elitePose(pose: Pose) {
  return pose === 'attack' || pose === 'hurt' ? pose : 'idle'
}
export function sheet(id: ActorID, pose: Pose = 'idle', encounter?: string) {
  const actor = actorVisual(id, encounter)
  const key = wallSheet(id, encounter) || isEliteVisual(id, encounter) ? elitePose(pose) : pose
  const frame = (actor.frames as Partial<Record<Pose, Rect>>)[key]
  if (!frame) throw new RangeError('Missing pose ' + id + '/' + pose)
  return { ...frame, size: actor.size, path: actor.sheet }
}
export const locations = ['01-morning', '02-noon', '03-sunset', '04-festival', '05-dawn'] as const
export function room(
  source: Source,
  period: number,
  encounter: string,
  teacher?: ActorID,
  previewPlace?: Place,
) {
  const max = {
    graduation: 100,
    festival: 80,
    ascent: 60,
    regular: 40,
    afterSchool: 20,
    preview: 100,
    lab: 1,
  }[source]
  if (!max || !Number.isInteger(period) || period < 1 || period > max)
    throw new RangeError('Invalid period for ' + source)
  const zone = source === 'afterSchool' ? 2 : Math.floor((period - 1) / 20)
  if (source === 'graduation' && zone === 4) {
    const match = [dawn.intro, ...dawn.common, ...dawn.elites, ...dawn.final].find(
      (row) => row.id === encounter,
    )
    const place = (encounter === 'DAWN_RALLY' ? 'field' : (match?.place ?? 'indoor')) as Place
    return { zone, place, curtain: place === 'indoor', path: graduation.dawn[place] }
  }
  if ((source === 'festival' || source === 'graduation') && zone === 3) {
    // A mixed faculty always shares one classroom, including a PE examiner.
    const match =
      encounters.elites.find((e) => e.id === encounter) ??
      encounters.common.find((_, i) => encounter === 'FEST_' + (i + 1))
    const place = (encounter === 'FEST_PARADE' ? 'field' : (match?.place ?? 'indoor')) as Place
    return { zone, place, curtain: place === 'indoor', path: visual.festival[place] }
  }
  const field =
    ['FIELD_TEAM', 'RUSH', 'BROADCAST', 'CLEAT', 'SIGN'].includes(encounter) ||
    (encounter === 'EXAM' && teacher === 'pe')
  const place: Place =
    source === 'preview' && previewPlace
      ? previewPlace
      : ['STREET_TEAM', 'SENIOR', 'TAXI', 'HUSTLER'].includes(encounter)
        ? 'alley'
        : field
          ? 'field'
          : 'indoor'
  return {
    zone,
    place,
    curtain: place === 'indoor' && zone !== 1,
    path: 'rooms/' + place + '/' + locations[zone] + '.png',
  }
}
export function cardKey(id: string, hero: Hero, legacy = false) {
  if (id === 'BA01' && hero === 'girl') return 'BA01-girl'
  return legacy && id === 'SC08' ? 'legacy-SC08' : id
}
// Pass a name already produced by catalog041.cardName (including + where warranted).
export function skinName(id: string, hero: Hero, original: string) {
  return hero === 'girl' && id === 'BA01' ? original.replace('펜 찌르기', '연필 내려긋기') : original
}
export const frames: Record<string, string> = {
  일반: 'common',
  고급: 'advanced',
  희귀: 'rare',
  전설: 'legend',
  융합: 'dual',
}
export function heroKey(id: string, hero: Hero): ActorID {
  if (id === 'student') return hero
  if (!Object.hasOwn(actorData, id)) throw new Error('Unknown ActorKind ' + id)
  return id as ActorID
}
export type FrameState = {
  pose: Pose
  x: number
  y: number
  rotate: number
  sx: number
  sy: number
  opacity: number
}
const clamp01 = (p: number) => Math.min(1, Math.max(p, 0))
const smooth = (p: number) => {
  const t = clamp01(p)
  return t * t * (3 - 2 * t)
}
export function atRest(): FrameState {
  return { pose: 'idle', x: 0, y: 0, rotate: 0, sx: 1, sy: 1, opacity: 1 }
}
// Sample absolute cut time. No timers, no damage, no replay side effects.
// dx is already in 256-unit local coordinates. A front anchor determines the distance.
export function swing(
  id: ActorID,
  ms: number,
  impact: number,
  end: number,
  dx: number,
  reduced = false,
): FrameState {
  const state = atRest()
  if (reduced || ms < 0 || ms >= end) return state
  const a = ms / Math.max(impact, 1)
  const b = clamp01((ms - impact) / Math.max(1, end - impact))
  const lean = smooth((a - 0.35) / 0.65) * (1 - smooth((b - 0.21) / 0.76))
  const wind = Math.sin(Math.PI * clamp01(a / 0.78))
  state.pose =
    id === 'boy'
      ? a < 0.68
        ? 'windup'
        : b < 0.56
          ? 'attack'
          : b < 0.91
            ? 'follow'
            : 'idle'
      : a < 0.77
        ? id === 'girl'
          ? 'windup'
          : 'idle'
        : b < 0.29
          ? 'attack'
          : id === 'girl' && b < 0.63
            ? 'follow'
            : id === 'girl' && b < 0.82
              ? 'guard'
              : 'idle'
  state.x = dx * lean - Math.sign(dx) * 6 * wind
  state.y = -Math.sin(lean * Math.PI) * 3
  state.rotate = (id === 'girl' ? -4 : 2) * wind
  return state
}
export function recoil(id: ActorID, age: number, fatal: boolean, reduced = false, exitMs = 395): FrameState {
  const f = atRest()
  if (age < 0) return f
  const human = id === 'boy' || id === 'girl'
  const sign = human ? -1 : 1
  const t = smooth((age - 45) / exitMs)
  if (reduced) {
    if (fatal) f.opacity = age < 45 ? 1 : age < 45 + exitMs ? 0.38 : 0
    return f
  }
  if (!fatal && age > 174) return f
  f.pose = 'hurt'
  const pulse = smooth(age / 33) * (1 - smooth((age - 44) / 100))
  f.x = sign * 7 * pulse
  f.sy = 1 - 0.055 * pulse
  f.sx = 1 + 0.04 * pulse
  if (!fatal) return f
  f.opacity = 1 - smooth((t - 0.34) / 0.66)
  const q = Math.sin(t * Math.PI)
  switch (actorData[id].exit) {
    case 'fold':
      f.sx = 1 - 0.8 * t
      f.sy = 1 - 0.23 * t
      f.rotate = 11 * q
      break
    case 'slide':
      f.x += 62 * t
      f.rotate = -12 * q
      break
    case 'retreat':
      f.x += sign * 41 * t
      f.rotate = sign * 6 * q
      break
    case 'dust':
      f.y = -30 * t
      f.sx = 1 + 0.12 * t
      f.sy = 1 - 0.22 * t
      break
    case 'squash':
      f.sy = 1 - 0.8 * t
      f.sx = 1 + 0.16 * t
      break
    case 'twist':
      f.rotate = 38 * t
      f.sx = f.sy = 1 - 0.54 * t
      f.y = 16 * t
      break
    case 'tip':
      f.rotate = 55 * t
      f.y = -18 * q
      break
  }
  return f
}
