import {
  fill,
  line,
  dot,
  glimmer,
  shine,
  speed,
  ink,
  paper,
  blue,
  red,
  amber,
  gold,
  mint,
  steel,
  navy,
  bronze,
  white,
} from './ink'

export function Cog({ color = amber }: { color?: string }) {
  return (
    <>
      {fill(
        'M-5-21H5L6-16 10-14 14-17 19-10 15-6 16-3 21-2 20 6 15 7 13 11 15 16 8 20 4 16 0 17-2 22-10 19-10 14-14 11-19 12-22 4-17 1-16-4-21-6-17-14-12-12-7-16Z',
        color,
      )}
      {dot(0, 0, 10, bronze)}
      {dot(0, 0, 6, paper, 2)}
      {shine('M-11-8Q-6-14 1-14')}
    </>
  )
}
function Bolt() {
  return (
    <>
      {fill('M-7-5H7V13L2 16H-7Z', steel)}
      {line('M-7 4 7 0M-7 9 7 5M-7 14 7 10', ink, 1.7)}
      {fill('M-13-15H12V-6L6-3H-9L-13-6Z', bronze)}
      {fill('M-13-15-7-20H6L12-15V-11L6-7H-8L-13-11Z', gold, 2)}
      {line('M-5-15H5M0-18V-11')}
    </>
  )
}
function Nib() {
  return (
    <>
      {fill('M-35 0-7-16Q8-10 16-11V11Q5 10-7 16Z', gold)}
      {fill('M-34 0H14V11Q6 11-7 16Z', amber, 1.8)}
      {line('M-33 0H-5')}
      {dot(-6, 0, 3, ink)}
      {line('M-17-5-7-11', white, 3)}
      {fill('M12-13H34V13H12Z', navy)}
      {fill('M10-14H18V14H10Z', bronze)}
      {shine('M14-10V-6M23-7H29')}
    </>
  )
}
export function Tin() {
  return (
    <>
      {fill('M-13-17 13-17 16-8 8-3 15 4 9 15-15 15-16 6-10 2-17-9Z', red)}
      {fill('M-15-7 14-13 16-8 8-3 13 3-15 10-16 6-10 2Z', paper, 2)}
      {fill('M-14-18 9-20 14-17 11-14-14-13-16-16Z', steel, 2)}
      {fill('M-16 12 10 11 12 15 8 18-13 18Z', steel, 2)}
      {line('M-10 2 3 1-3-4 7-3', bronze, 2)}
      {shine('M-10-10-7-10')}
    </>
  )
}
export const workshop = {
  TE09: (
    <>
      <g transform="translate(37 42) rotate(-23) scale(1.1)">
        <Bolt />
      </g>
      <g transform="translate(66 50) rotate(20) scale(.76)">
        <Bolt />
      </g>
      <g transform="rotate(-32 73 25)">
        {fill('M47 18H79Q88 5 100 14L89 20V27L102 29Q93 43 80 32H47Q32 39 32 25T47 18Z', steel)}
        {dot(42, 25, 4, navy, 2)}
        {shine('M52 22H77')}
        {line('M48 29H79', navy, 2)}
      </g>
      {glimmer(24, 11, 0.85)}
    </>
  ),
  TE10: (
    <>
      <g transform="translate(52 34) rotate(-38) scale(1.25)">
        <Nib />
      </g>
      {dot(84, 39, 18, paper)}
      {dot(84, 39, 14, 'none', 2)}
      {line('M73 39 82 46 96 29', red, 5)}
      {line('M90 16 96 8M100 22 108 19', paper, 3)}
    </>
  ),
  TE11: (
    <>
      {fill('M27 23H92L85 62H35Z', '#389969')}
      {fill('M28 26H82L76 61H35Z', mint)}
      {fill('M23 20H96V30H23Z', amber)}
      {fill('M29 20 38 14H84L91 20Z', navy)}
      {fill('M41 20H75L72 25H44Z', ink, 1.5)}
      <g transform="translate(56 13) rotate(22) scale(.75)">
        <Tin />
      </g>
      {line('M45 21H73', ink, 4)}
      {line('M45 47 52 36 57 42M62 39 70 51 64 52M58 55H43L47 50', ink, 4.3)}
      {line('M45 47 52 36 57 42M62 39 70 51 64 52M58 55H43L47 50', white, 2.2)}
      {speed('M25 8 31 13M87 5 83 12')}
    </>
  ),
  TE12: (
    <g transform="rotate(-6 59 36)">
      {fill('M33 10H74L86 18V56L47 61 32 55Z', bronze)}
      {fill('M32 10 44 18H86L74 10Z', gold)}
      {fill('M40 18H81V59H40Z', amber)}
      {fill('M39 45H80V58H39Z', '#b7eeff')}
      {fill('M43 56 48 51 54 55 61 48 69 54 76 50V56Z', paper, 1.7)}
      {dot(58, 31, 11, steel)}
      {dot(58, 31, 6, ink)}
      {fill('M55 28 17 10 14 18 53 35Z', red, 2)}
      {line('M22 16 48 29', gold, 2)}
      {fill('M82 24H98Q104 34 98 47H82Z', steel)}
      {line('M86 31H97M86 36H97M86 41H97', navy, 2)}
      {shine('M69 23H75')}
      {glimmer(94, 15, 0.65)}
    </g>
  ),
  TE13: (
    <g transform="rotate(-15 57 34)">
      {fill('M21 11H94V58H21Z', '#c2e9f7')}
      {fill('M31 16H81L87 23V54H31Z', amber)}
      {fill('M36 17H78V51H36Z', paper)}
      {line('M43 24H67M43 31H72M43 38H61', navy, 2)}
      {line('M30 21H36M30 31H36M30 41H36', ink, 3.6)}
      {fill('M21 11H83L94 24V58H21Z', '#e9feff55', 2)}
      {fill('M82 11V24H94Z', blue, 1.8)}
      {line('M27 47 49 16M56 51 79 18', white, 4)}
      {line('M25 21V15H31M85 54H90V49', white, 2.3)}
      {glimmer(94, 40, 0.8)}
    </g>
  ),
  TE14: (
    <>
      <g transform="translate(56 34) rotate(-24) scale(1.42)">
        <Tin />
      </g>
      <g transform="translate(96 22) rotate(44) scale(.57)">
        <Bolt />
      </g>
      {speed('M74 25 85 18M82 31 90 29M19 37 26 40M22 51 30 48')}
      {fill('M79 45 91 48 85 51 101 56 80 57 83 52Z', gold, 2)}
    </>
  ),
  TE15: (
    <>
      {fill('M15 57 39 49H93L106 55 83 64H21Z', steel)}
      {fill('M17 58 83 58 105 54 105 59 83 65H19Z', navy, 2)}
      {line('M38 56H64M73 60H81', paper, 2)}
      {fill('M47 32 87 4 94 12 53 41Z', amber)}
      {line('M65 24 87 10', gold, 3)}
      {fill('M31 49 35 42 28 28 38 22Q51 17 66 30L52 28 60 34 46 39 43 43 45 49Z', steel)}
      {fill('M29 48 43 42 48 48 33 55Z', navy, 2)}
      {speed('M24 43 12 41M23 35 16 27M52 49 62 45M37 15 32 9')}
    </>
  ),
  TE16: (
    <>
      {fill('M29 29 32 8H89L93 31 103 51 91 60H24L16 50Z', bronze)}
      {fill('M32 10H87V31H32Z', navy)}
      {fill('M16 34H103V51H16Z', amber)}
      {fill('M17 39 31 31H86L103 39Z', ink)}
      {fill('M32 36 28 20 38 16 44 35Z', steel)}
      {fill('M54 34 49 15 54 10 59 14 62 34Z', red)}
      {fill('M69 35 74 18 82 13 82 21 76 35Z', gold)}
      {fill('M16 39H103V55L92 60H25L16 55Z', amber)}
      {fill('M30 41H39V53H30ZM55 41H64V53H55ZM80 41H89V53H80Z', steel, 2)}
      {line('M22 55H94', gold, 2)}
    </>
  ),
  TE17: (
    <g transform="rotate(12 60 30)">
      {fill('M26 14 54 4 88 12 89 26 80 29 86 35Q77 54 56 63 32 51 30 37L39 33 27 28Z', bronze)}
      {fill('M30 15 55 8 83 15 85 25 75 29 81 36Q73 49 56 57 40 49 33 38L42 34 32 27Z', amber, 2)}
      {line('M43 13 45 33 45 47M68 12 68 50M53 44 54 55M75 16 74 23M35 18 38 27', bronze, 2)}
      {fill('M35 24 80 20 82 27 35 31ZM40 39 77 36 74 43 46 46Z', steel, 2)}
      {dot(43, 27, 2, ink, 0)}
      {dot(74, 24, 2, ink, 0)}
      {dot(53, 42, 2, ink, 0)}
      {dot(67, 40, 2, ink, 0)}
      {fill('M88 29 96 19 98 27ZM19 39 30 40 22 47Z', gold, 1.7)}
    </g>
  ),
  TE18: (
    <>
      <g transform="translate(43 28) rotate(12) scale(1.09)">
        <Cog color={gold} />
      </g>
      <g transform="translate(80 43) rotate(-12) scale(.93)">
        <Cog color={steel} />
      </g>
      {speed('M69 11Q81 11 91 18M85 11 92 18 83 20M55 57Q41 59 30 52M37 51 28 52 33 59')}
    </>
  ),
  TE19: (
    <>
      {fill('M18 39 69 27 97 48 42 62Z', bronze)}
      {fill('M18 39 66 27 87 42 38 55Z', steel)}
      {line('M33 41 61 34M42 44 68 37M56 45 75 40M67 51 85 46', navy, 2)}
      {fill('M43 37 65 12 72 20 60 36Z', gold)}
      {fill('M43 37 51 29 56 35Z', ink)}
      {fill('M61 15 83 2 91 11 69 23Z', red)}
      {line('M70 14 83 7', paper, 2.8)}
      {fill('M41 30 24 23 33 21 26 10 45 22 37 22Z', gold, 2)}
      {glimmer(30, 35, 0.69)}
      {glimmer(47, 48, 0.6)}
    </>
  ),
  TE20: (
    <>
      {fill('M27 15H37V54H27ZM83 15H93V54H83Z', steel)}
      {fill('M21 6H99V16H21ZM21 53H99V63H21Z', navy)}
      {fill('M52 16H69V23H52Z', steel)}
      {fill('M35 22H85V31H35Z', gold)}
      {line('M47 23 42 30M59 23 54 30M71 23 66 30M81 23 76 30', ink, 4)}
      {fill('M40 32H80V52H40Z', bronze)}
      {fill('M41 32 59 43 52 52H41ZM80 52 63 44 77 32H80Z', steel, 1.8)}
      {line('M45 37 53 44 48 48M61 34 68 37M72 46 76 48', gold, 2)}
      {speed('M23 33 14 26M21 42 11 43M96 33 105 24M100 40 110 40')}
    </>
  ),
}
