import teachers from '../../data08/teachers.json'
import { relics091 } from '../../content/relics091'
import { relics092 } from '../../content/relics092'

export const current092 = (ruleset?: string) => ruleset === 'run-0.9.2'
export const isRev09 = (ruleset?: string) =>
  ruleset === 'run-0.9.0' || ruleset === 'run-0.9.1' || current092(ruleset)
export const hasGifts = (ruleset?: string) => ruleset === 'run-0.9.1' || current092(ruleset)
export const relicListing = (ruleset?: string) => (current092(ruleset) ? relics092 : relics091)

const current = {
  ...teachers,
  SC: ['과학', '과열', '어디까지 올려 볼까?', '턴이 끝나면 남은 열만큼 체력을 잃고 열이 1 내려갑니다.'],
  SO: [
    '사회',
    '학급회의',
    '펜이랑 교과서, 벌써 버리려고?',
    '거래하고 양끝을 잇고 투표하며 기본기를 활용합니다.',
  ],
}
export const teacherListing = (ruleset?: string) => (current092(ruleset) ? current : teachers)
