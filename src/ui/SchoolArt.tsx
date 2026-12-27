import { mintURL } from './mintCassette/integration/assets'
export { RelicPicture as RelicArt } from './Art041'

// Callers choose a known room or an event only after entering. The map
// always requests “unknown” until the run has resolved the event.
export function RoomArt({ id }: { id: string }) {
  return (
    <img
      className="mint-spot"
      data-spot={id}
      src={mintURL('spots/' + id + '.svg')}
      width={240}
      height={140}
      alt=""
    />
  )
}
