import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { setDisplayHero } from '../catalog041'
import { mintURL } from './integration/assets'
import { sheet, type Hero } from './integration/mint'
import type { SettingsProps } from '../../app/preferences'

const Reduced = createContext(false)
export const useReduced = () => useContext(Reduced)
const HeroContext = createContext<Hero>('boy')
const Options = createContext<{ selected: Hero; select: (value: Hero) => void } | null>(null)
const Locks = createContext<(() => () => void) | null>(null)
export const useHero = () => useContext(HeroContext)

// A change made during a cut must not replace the sprite that the rig holds.
export function useHeroLock(playing: boolean) {
  const acquire = useContext(Locks)
  useLayoutEffect(() => {
    if (playing && acquire) return acquire()
  }, [playing, acquire])
}
export function HeroProvider({ prefs, change, children }: SettingsProps & { children: ReactNode }) {
  const selected = prefs.hero ?? 'boy'
  const [visible, paint] = useState(selected)
  const requested = useRef(selected),
    locks = useRef(0)
  const apply = useCallback((value: Hero) => {
    setDisplayHero(value)
    paint(value)
  }, [])
  const acquire = useCallback(() => {
    locks.current++
    return () => {
      if (--locks.current === 0) apply(requested.current)
    }
  }, [apply])
  function select(hero: Hero) {
    requested.current = hero
    if (!locks.current) apply(hero)
    change({ ...prefs, hero })
  }
  return (
    <Reduced.Provider value={prefs.reduced}>
      <Locks.Provider value={acquire}>
        <HeroContext.Provider value={visible}>
          <Options.Provider value={{ selected, select }}>{children}</Options.Provider>
        </HeroContext.Provider>
      </Locks.Provider>
    </Reduced.Provider>
  )
}

export function HeroChoice() {
  const options = useContext(Options)
  const current = useHero()
  if (!options) return null
  return (
    <div className="hero-choice" role="group" aria-label="학생 외형">
      {(['boy', 'girl'] as const).map((key) => {
        const {
          size,
          src: [x, y, w, h],
          path,
        } = sheet(key)
        return (
          <button
            type="button"
            data-testid={'hero-' + key}
            key={key}
            aria-pressed={options.selected === key}
            onClick={() => options.select(key)}
          >
            <svg viewBox={[x, y, w, Math.min(h, w)].join(' ')} aria-hidden="true" overflow="hidden">
              <image href={mintURL(path)} width={size[0]} height={size[1]} />
            </svg>
            {key === 'boy' ? '남학생' : '여학생'}
          </button>
        )
      })}
      {current !== options.selected && <small role="status">연출 후 변경</small>}
    </div>
  )
}
