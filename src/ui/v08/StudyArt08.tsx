import { useEffect } from 'react'
import progression from '../../data092/progression092.json'
import subjects from '../../data08/subject-icons.json'
import colors from '../../data08/palette.json'
import pool from '../../data08/pool.json'
import research from '../../data08/research.json'
import type { Study08, StudyAction08 } from '../../run/study08'

export type StudyProps08 = {
  study: Study08
  send: (action: StudyAction08) => void | Promise<void>
  close: () => void
  busy?: boolean
  reduced?: boolean
  issue?: string
}
export const covers08 = [{ ...research.defaultCover, at: 0 }, ...research.milestones]
export const courses08 = [
  ...progression.freeSubjects,
  ...Object.keys(pool.subjects).filter((k) => !progression.freeSubjects.includes(k)),
] as (keyof typeof pool.subjects)[]
export const courseName08 = (id: string) => pool.subjects[id as keyof typeof pool.subjects]?.name
export const hue08 = (id: string) => colors[id as keyof typeof colors] ?? colors.BA

export function useExit08(close: () => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented && !document.querySelector('dialog[open]')) {
        e.preventDefault()
        close()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [close])
}

export function Cassette08({
  cover,
  width,
  className,
}: {
  cover?: string
  width?: number
  className?: string
}) {
  const { id, main, accent, ink } = covers08.find((c) => c.id === cover) ?? covers08[0]
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 96 68"
      width={width ?? '100%'}
      className={className}
      data-cover={id}
      fill="none"
      stroke={ink}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2.4}
    >
      <rect x="2" y="5" width="92" height="60" rx="9" fill={ink} />
      <rect x="2" y="2" width="92" height="60" rx="9" fill={main} />
      <path d="M9 5H85Q90 5 90 10" stroke="white" opacity=".7" />
      <rect x="9" y="9" width="78" height="35" rx="6" fill="#fff9e5" />
      <path d="M10.2 23h75.6v10H10z" stroke="none" fill={accent} />
      <path d="M17 16h41m6 0h4m5 0h6" strokeWidth="1.5" />
      <rect x="21" y="21" width="54" height="17" rx="8.5" fill={ink} />
      <rect x="41" y="25" width="14" height="9" rx="2" fill={main} stroke="none" />
      <path d="M43 25v9m3-9v9" stroke={ink} strokeWidth="1.3" />
      {[29.5, 66.5].map((cx) => (
        <g key={cx} transform={'translate(' + cx + ' 29.5)'} fill="#fff9e5">
          <circle r="5.6" stroke="none" />
          <circle r="1.5" strokeWidth="1.8" />
          <path d="M0 -6v2M0 4v2M-5 -3l1.7 1M5 -3l-1.7 1M-5 3l1.7 -1M5 3l-1.7 -1" strokeWidth="1.5" />
        </g>
      ))}
      <path d="M15 62l6-13h54l6 13z" fill={accent} />
      <path d="M31 55h34" opacity=".55" strokeWidth="1.5" />
      {[9, 87].map((cx) => (
        <circle key={cx} cx={cx} cy="54" r="1.7" fill={ink} stroke="none" />
      ))}
      {[25, 71].map((cx) => (
        <circle key={cx} cx={cx} cy="57" r="1.7" fill="#fff9e5" strokeWidth="1.5" />
      ))}
    </svg>
  )
}

const symbols: Record<string, string> = {
  ...subjects,
  back: 'M10 5l-7 7 7 7M3 12h18',
  lock: 'M5 10h14v11H5zM8 10V7a4 4 0 018 0v3M12 15v2',
  fit: 'M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6M8 8h8v8H8z',
  locate:
    'M12 2v4M12 18v4M2 12h4M18 12h4M12 4a8 8 0 1 1 0 16a8 8 0 1 1 0 -16M12 10a2 2 0 1 1 0 4a2 2 0 1 1 0 -4',
  plus: 'M4 12h16M12 4v16',
  minus: 'M4 12h16',
  check: 'M4 12l5 5L20 6',
  common: 'M5 3H19V21H5ZM9 8H15M9 13H13',
  advanced: 'M7 6H20V22H7ZM16 2H3V18M11 11H16M11 15H15',
  rare: 'M12 2L15 8L22 9L17 14L18 21L12 17L6 21L7 14L2 9L9 8Z',
  legendary: 'M3 6L8 11L12 3L16 11L21 6L19 17H5ZM5 21H19',
  relic: 'M3 9L7 4H17L21 9L12 21ZM3 9H21M8 9L12 4L16 9L12 21Z',
  fusion: 'M11 6L8 3L2 9L8 15L14 9M13 18L16 21L22 15L16 9L10 15',
  bolt: 'M14 2L4 14H11L10 22L20 9H13Z',
  cash: 'M12 3a9 9 0 110 18a9 9 0 110 -18M8 9l2 6 2-5 2 5 2-6M7 12h10',
  carry: 'M5 20V9Q5 5 9 5H15Q19 5 19 9V20ZM9 5V2H15V5M8 20V13H16V20M10 9H14',
  search: 'M10 3a7 7 0 110 14a7 7 0 110 -14M15 15l6 6',
}
export function Symbol08({ name, size = 24 }: { name: string; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={symbols[name]} />
    </svg>
  )
}
