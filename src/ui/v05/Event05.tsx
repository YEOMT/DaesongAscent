import eventCopy from '../v072/event-copy072.json'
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
  const id = 'id' in scene && typeof scene.id === 'string' ? scene.id : scene.options.A.icon.split('-')[0]
  const copy = Object.hasOwn(eventCopy, id) ? eventCopy[id as keyof typeof eventCopy] : scene
  return (
    <section className="event05 note071" data-risk={['E97', 'E98', 'E99', 'E100'].includes(id) || undefined}>
      <h1>{copy.title}</h1>
      {hasProp(id) && <Prop071 id={id} flags={flags} />}
      <p className="line071">{copy.line}</p>
      <div className="choices071">
        {(['A', 'B'] as const).map((side) => {
          const { icon } = scene.options[side]
          const { label } = copy.options[side]
          return (
            <button
              type="button"
              aria-label={label}
              key={side}
              data-choice071={side}
              onKeyDown={(e) => {
                if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault()
              }}
              onClick={(e) => {
                if (e.detail < 2) choose(side)
              }}
            >
              <Picture071 icon={icon} />
              <span className="caption072">{label}</span>
            </button>
          )
        })}
      </div>
      <button
        type="button"
        className="pass05"
        aria-label="지나가기"
        onKeyDown={(e) => {
          if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault()
        }}
        onClick={(e) => {
          if (e.detail < 2) choose('LEAVE')
        }}
      >
        지나가기
      </button>
    </section>
  )
}
