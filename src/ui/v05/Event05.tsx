import type { publicEvent05 } from '../../run'
import { Prop071, Picture071, hasProp } from '../v071/Note071'

export function Event05({
  scene,
  choose,
  flags,
}: {
  scene: NonNullable<ReturnType<typeof publicEvent05>>
  choose: (option: 'A' | 'B' | 'LEAVE') => void
  flags?: readonly string[]
}) {
  const id = scene.options.A.icon.split('-')[0]
  return (
    <section className="event05 note071">
      <h1>{scene.title}</h1>
      {hasProp(id) && <Prop071 id={id} flags={flags} />}
      <p className="line071">{scene.line}</p>
      <div className="choices071">
        {(['A', 'B'] as const).map((side) => {
          const { label, icon } = scene.options[side]
          return (
            <button
              type="button"
              aria-label={label}
              key={side}
              data-choice071={side}
              onKeyDown={(e) => {
                if (e.repeat) e.preventDefault()
              }}
              onClick={(e) => {
                if (e.detail < 2) choose(side)
              }}
            >
              <Picture071 icon={icon} />
            </button>
          )
        })}
      </div>
      <button
        type="button"
        className="pass05"
        aria-label="지나가기"
        onClick={(e) => {
          if (e.detail < 2) choose('LEAVE')
        }}
      >
        지나가기
      </button>
    </section>
  )
}
