import type { publicEvent05 } from '../../run'
import { MintIcon } from '../mintCassette/MintIcon'

// Trusted local drawings use currentColor, including in high contrast mode.
const illustrations = import.meta.glob<string>('./events/*.svg', {
  eager: true,
  query: '?raw',
  import: 'default',
})
export function Event05({
  scene,
  choose,
}: {
  scene: NonNullable<ReturnType<typeof publicEvent05>>
  choose: (option: 'A' | 'B' | 'LEAVE') => void
}) {
  return (
    <section className="event05">
      <MintIcon name="Room.unknown" size={40} />
      <h1>{scene.title}</h1>
      <p>{scene.line}</p>
      <div>
        {(['A', 'B'] as const).map((key) => {
          const { icon, label } = scene.options[key]
          return (
            <button
              key={key}
              aria-label={label}
              onClick={(e) => {
                if (e.detail < 2) choose(key)
              }}
            >
              <span
                aria-hidden="true"
                dangerouslySetInnerHTML={{ __html: illustrations['./events/' + icon + '.svg'].trim() }}
              />
            </button>
          )
        })}
      </div>
      <button
        className="pass05"
        aria-label="지나가기"
        onClick={(e) => {
          if (e.detail < 2) choose('LEAVE')
        }}
      >
        <MintIcon name="Icon.skip" />
      </button>
    </section>
  )
}
