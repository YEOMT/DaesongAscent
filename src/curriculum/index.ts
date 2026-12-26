import curriculum from '../../docs/brief/fixtures/curriculum.json'

export type SubjectId = keyof typeof curriculum.subjects
export type Decision = { newSubjects: readonly SubjectId[]; major?: SubjectId }
export type Timetable = {
  enrollments: SubjectId[][]
  jointExam: [SubjectId, SubjectId] | null
  major: SubjectId | null
}

function isSubject(value: unknown): value is SubjectId {
  return typeof value === 'string' && Object.hasOwn(curriculum.subjects, value)
}

// Only the newly returned timetable is committed. Recheck earlier choices on
// each call so restored decisions have the same constraints as a fresh run.
export function appendDecision(previous: readonly Decision[], next: unknown): Timetable {
  const seen = new Set<SubjectId>()
  const result: Timetable = { enrollments: [], jointExam: null, major: null }
  for (const [index, value] of [...previous, next].entries()) {
    const count = curriculum.newCounts[index]
    if (count === undefined) throw new Error('이미 다섯 구간을 모두 결정했습니다.')
    if (
      !value ||
      typeof value !== 'object' ||
      Array.isArray(value) ||
      !('newSubjects' in value) ||
      !Array.isArray(value.newSubjects) ||
      value.newSubjects.length !== count ||
      Object.keys(value).some((key) => key !== 'newSubjects' && key !== 'major')
    ) {
      throw new Error(`${index + 1}구간의 새 과목은 ${count}개여야 합니다.`)
    }

    const enrolled: SubjectId[] = []
    for (const id of value.newSubjects) {
      if (!isSubject(id) || seen.has(id)) throw new Error('처음 수강하는 정규 과목만 선택하세요.')
      seen.add(id)
      enrolled.push(id)
    }
    result.enrollments.push(enrolled)
    if (index === 3) {
      const [a, b] = enrolled
      result.jointExam = a < b ? [a, b] : [b, a]
    }
    if (index === 4) {
      if (!('major' in value) || !isSubject(value.major) || !seen.has(value.major)) {
        throw new Error('수강한 다섯 과목 중 한 과목만 심화하세요.')
      }
      result.major = value.major
    } else if ('major' in value) {
      throw new Error('심화는 5구간에서만 선택합니다.')
    }
  }
  return result
}
