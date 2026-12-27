import {
  fill,
  line,
  dot,
  glimmer,
  shine,
  speed,
  ink,
  paper,
  white,
  blue,
  glass,
  red,
  amber,
  gold,
  mint,
  steel,
  navy,
  lilac,
} from './ink'

export function Crystal() {
  return (
    <>
      {fill('M-15-8 0-23 15-9 9 12 1 21-11 10Z', blue)}
      {fill('M-15-8 0-23 6-8-4-3Z', white, 1.6)}
      {fill('M-4-3 6-8 1 21Z', glass, 1.6)}
      {line('M6-8H15M-11 10-4-3', navy, 1.6)}
    </>
  )
}
export function Flame({ outer = red, inner = gold }: { outer?: string; inner?: string }) {
  return (
    <>
      {fill('M-4 20Q-22 14-12-9L-8 0Q3-12-3-25Q9-20 8-5L14-12Q24 15 5 20Z', outer)}
      {fill('M-3 18Q-10 12-3 2L0 7 5-5Q14 14 2 18Z', inner, 1.6)}
      {shine('M-7 4-9 8')}
    </>
  )
}
const steam = (
  <>
    {fill(
      'M-24 9Q-6 9-8-2T-17-7Q-26-11-18-15-2-22 0-5 2-16 15-13 22-9 12-8Q1-5 2 7 15 4 13 0 22-4 23 2 26 10 9 12Z',
      white,
      2,
    )}
    {line('M-18 11Q-1 16 6 11', blue, 2)}
  </>
)
export const science = {
  SC09: (
    <>
      {fill('M48 41H70V58H48ZM40 56H78V63H40Z', navy)}
      {dot(59, 30, 26, steel)}
      {dot(59, 30, 21, paper)}
      {line('M44 35Q39 21 55 15', mint, 6)}
      {line('M62 15Q74 17 74 29', red, 6)}
      {line('M42 28H47M46 18 50 23M59 12V18M70 17 67 22M76 25H71', ink, 2)}
      {fill('M51 35 79 29 56 40Z', red, 1.7)}
      {dot(59, 34, 4, amber)}
      {speed('M88 15 98 7M92 24 106 22')}
      {glimmer(28, 30, 0.72)}
    </>
  ),
  SC10: (
    <>
      <g transform="translate(53 35) rotate(25)">
        {fill('M-15-21H15V-15H11V16A11 11 0 0 1-11 16V-15H-15Z', glass)}
        {fill('M-10-2 0-6 10-1V16A10 10 0 0 1-10 16Z', blue, 1.6)}
        {line('M-11 5H-6M-11 12H-5', navy, 2)}
        {shine('M6-10V15M-1 13V20M-5 15 3 18M-5 18 3 15')}
      </g>
      <g transform="translate(82 20) scale(.83)">{steam}</g>
      <g transform="translate(26 43) rotate(-20) scale(.56)">
        <Crystal />
      </g>
      {glimmer(81, 40, 0.68)}
    </>
  ),
  SC11: (
    <>
      {fill('M19 51Q21 41 48 44T70 38L56 27 65 20 81 34Q92 46 69 55T31 50Z', steel)}
      {fill('M19 51Q25 63 49 54T48 44Q27 43 26 52Z', navy, 2)}
      {line('M49 48Q64 53 75 45', white, 3)}
      {fill('M51 19 41 5 60 13 65 2 70 14 92 6 83 20 104 24 78 30 86 39 66 33 46 39 50 29 29 21Z', gold, 2)}
      {fill('M59 21 55 13 64 18 70 9 68 20 86 17 72 24 81 28 66 26 57 35 60 26 46 24Z', white, 0)}
      {glimmer(27, 33, 0.73)}
      {glimmer(96, 46, 0.8)}
    </>
  ),
  SC12: (
    <g transform="rotate(-28 60 33)">
      {fill('M32 24H64Q74 24 82 30H90V41H82Q72 46 63 46H32L26 41V29Z', glass)}
      {fill('M33 30H53L60 43H31Z', blue, 1.7)}
      {fill('M40 24V46H57V24Z', mint, 2)}
      {fill('M34 24 25 10 47 24ZM34 46 25 60 47 46Z', red)}
      {line('M66 24V45M72 27V43', navy, 2)}
      {shine('M37 30H59')}
      <g transform="translate(104 35) rotate(17)">
        {fill('M-5-8H5V8H-5Z', amber)}
        {line('M-1-6V5', gold, 2)}
      </g>
      {speed('M20 28 10 24M18 36H5M20 42 10 46M90 25 96 21M91 45 96 49')}
    </g>
  ),
  SC13: (
    <>
      <g transform="translate(38 35) rotate(-30) scale(.93)">
        <Flame outer={lilac} inner={blue} />
      </g>
      <g transform="translate(83 33) rotate(28)">
        <Flame outer={mint} inner={white} />
      </g>
      <g transform="translate(59 31) scale(1.1)">
        <Flame />
      </g>
      {fill('M26 49Q63 58 95 49L80 61H40Z', steel)}
      {line('M43 56H70', white, 2.3)}
    </>
  ),
  SC14: (
    <g transform="rotate(-9 57 33)">
      {fill('M58 61 17 31 26 27 30 15 44 17 48 7 61 13 72 7 79 16 91 17 96 31 106 35 64 61Z', paper)}
      {fill(
        'M58 61 26 27 30 15ZM60 61 44 17 48 7ZM61 61 61 13 72 7ZM64 61 79 16 91 17ZM65 61 96 31 106 35Z',
        steel,
        1.5,
      )}
      {line('M35 22 41 29M51 17 54 26M66 16 65 25M81 21 77 28', navy, 2.4)}
      {dot(61, 54, 5, amber)}
      {speed('M13 17 22 8M90 46 101 42')}
    </g>
  ),
  SC15: (
    <g transform="rotate(13 60 34)">
      {fill('M44 10H76V18L81 22V55Q81 63 72 63H46Q39 63 39 55V22L44 18Z', steel)}
      {fill('M61 19V59H73Q77 59 77 53V24L73 19Z', navy, 2)}
      {fill('M64 25H73V52H64Z', glass, 1.5)}
      {fill('M65 34H72V51H65Z', amber, 0)}
      {fill('M43 5H77V18H43Z', blue)}
      {line('M47 9H71M46 29V50', white, 4)}
      {line('M55 26V56', navy, 2)}
      {glimmer(28, 38, 0.85)}
    </g>
  ),
  SC16: (
    <>
      {fill('M27 7H88V52H27Z', amber)}
      {fill('M32 12H83V47H32Z', blue)}
      {line('M39 28H79M56 12V48', white, 4)}
      {fill('M17 15 39 9V48L17 56ZM74 9 97 15V56L74 48Z', glass)}
      {line('M24 20 32 17M23 31 33 24M80 20 90 25', blue, 2.7)}
      {fill('M23 54H93V61H23Z', amber)}
      <g transform="translate(71 31) scale(.82)">{steam}</g>
      {line('M46 43Q80 45 100 30T110 32', white, 3.5)}
    </>
  ),
  SC17: (
    <g transform="rotate(-12 58 34)">
      {line('M38 4V12Q39 25 68 23T67 12Q32 11 33 27T66 39Q91 36 76 29T39 35Q20 53 56 54H80V62', ink, 11)}
      {line('M38 4V12Q39 25 68 23T67 12Q32 11 33 27T66 39Q91 36 76 29T39 35Q20 53 56 54H80V62', blue, 6.7)}
      {shine('M47 22 60 22M45 38 61 38M38 51 52 52')}
      <g transform="translate(80 43) rotate(27) scale(.76)">
        <Crystal />
      </g>
      <g transform="translate(26 20) rotate(-7) scale(.52)">
        <Crystal />
      </g>
    </g>
  ),
  SC18: (
    <>
      {fill('M20 50H82V61H20Z', navy)}
      {fill('M28 26H57L68 34V49H28Z', mint)}
      {dot(37, 37, 15, steel)}
      {dot(37, 37, 8, navy)}
      {fill('M31 26Q24 19 31 11T47 15Q50 21 45 26Z', gold)}
      {line('M34 25V20L41 18V25', ink, 1.6)}
      {shine('M31 15 34 12')}
      {line('M55 38H76V18H96', ink, 9)}
      {line('M55 38H76V18H96', steel, 4)}
      {fill('M80 18Q78 8 86 9L91 6Q99 6 102 13V21L93 27V48H79V31L76 26Q73 16 80 18Z', '#ffbb85')}
      {line('M83 13 84 19M90 10 91 17M97 12 97 17', ink, 1.9)}
      {fill('M76 42H97V59H76Z', blue)}
      {speed('M19 12 23 16M53 15 60 11')}
    </>
  ),
  SC19: (
    <g transform="rotate(-12 60 33)">
      {fill('M12 23H37L55 31V40L37 48H12Z', steel)}
      {fill('M12 23H28V48H12Z', blue)}
      {fill('M47 27H56V44H47Z', navy, 2)}
      {shine('M17 29H37')}
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <ellipse cx={63 + i * 17} cy="35" rx={4 + i * 2} ry={10 + i * 6} stroke={navy} strokeWidth="7" />
          <ellipse cx={63 + i * 17} cy="35" rx={4 + i * 2} ry={10 + i * 6} stroke={white} strokeWidth="4" />
        </g>
      ))}
      {glimmer(78, 10, 0.64)}
    </g>
  ),
  SC20: (
    <>
      {fill('M21 62V39Q21 31 29 31H43Q51 31 51 39V62Z', blue)}
      {fill('M29 30V22H44V17H56V29H44V34Z', steel)}
      {dot(34, 17, 12, red)}
      {dot(34, 17, 5, steel, 2)}
      {line('M34 6V11M23 17H28M39 17H45M34 22V28', ink, 2)}
      {shine('M27 40V54')}
      {line('M59 20 72 19M59 25 70 30', white, 3)}
      <g transform="translate(82 36) rotate(8) scale(1.24)">
        <Flame outer={mint} inner={gold} />
      </g>
      {glimmer(105, 18, 0.7)}
    </>
  ),
}
