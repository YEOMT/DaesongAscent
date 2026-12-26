import { createRunBattle, type CombatState } from '../core'
import { afterSchool } from './afterSchool'
import { periodSeed } from './rewards'
import { isCourseRun, type RegularEncounters, type Route, type RunState } from './types'

const lessons = ['RUSH', 'M02', 'M05', 'M07'] as const
const elites = ['BROADCAST', 'GRADING'] as const

// TERM and PLAN are independent namespaces. Both sets have power-of-two
// lengths so the uint32 mix partitions them into exactly equal intervals.
export function regularEncounters(seed: number, tutorial = false): RegularEncounters {
  return {
    four: tutorial ? 'RUSH' : lessons[periodSeed(seed ^ 0x5445524d, 4, 'combat') % 4],
    elite: elites[periodSeed(seed ^ 0x504c414e, 7, 'combat') % 2],
  }
}

export function routeChoices(s: RunState): [Route, Route] {
  return s.course ? ['CAMPUS', 'STREET'] : ['NOISE', s.encounters?.elite ?? 'BROADCAST']
}

export function lesson(s: RunState, period: 1 | 4 | 7, route?: Route) {
  if (period === 1) return s.course ? afterSchool(s.seed).one : 'BOOK'
  if (period === 4) return s.course ? afterSchool(s.seed).four : (s.encounters?.four ?? 'RUSH')
  if (!route || !routeChoices(s).includes(route)) throw Error('공개된 실습 경로에서 선택하세요.')
  return route === 'CAMPUS' || route === 'STREET' ? afterSchool(s.seed)[route] : route
}

// Exposes a throwaway state for the enemy portrait, stats and opening
// action. No reward, reserve or actual combat RNG is touched.
export function previewLesson(s: RunState, period: 1 | 4 | 7, route?: Route): CombatState {
  return createRunBattle({
    deck: s.deck,
    seed: periodSeed(s.seed, period, 'combat'),
    hp: s.hp,
    encounter: lesson(s, period, route),
    ...(isCourseRun(s) ? { subject: s.subject!, period, ruleset: s.ruleset } : {}),
  })
}
