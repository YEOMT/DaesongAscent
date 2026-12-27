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
  red,
  amber,
  gold,
  mint,
  steel,
  navy,
} from './ink'

export function Basketball() {
  return (
    <>
      {dot(0, 0, 19, amber)}
      {fill('M-14 12Q13 18 16-10Q26 9 8 17-4 23-14 12Z', red, 0)}
      {line('M0-18V18M-18 0H18M-12-14Q2 1-12 14M12-14Q-2 1 12 14', ink, 2)}
      {line('M-10-10-6-13', paper, 2.6)}
    </>
  )
}
export function Trainer() {
  return (
    <>
      {fill('M-30-10Q-25-15-17-9T-4-17L13-4Q29-2 30 8V13H-31Z', red)}
      {fill('M-29-3-17 0-8-4-1-1-21 7-29 6Z', gold, 1.8)}
      {fill('M-31 5Q7 11 30 5V13Q4 17-31 13Z', paper)}
      {line('M-7-8-3-12M-2-5 2-9M4-3 8-7', white, 3)}
      {line('M-23 11V14M-17 11V14M15 11V14M21 11V14', ink, 1.8)}
    </>
  )
}
function Runner({ color }: { color: string }) {
  return (
    <>
      {dot(9, -21, 7, '#ffbc8d')}
      {line('M-19 23-6 19-1 5 14 8 24 19M-17-4-7-14 5-10 13-2 23-7', ink, 9)}
      {line('M-19 23-6 19-1 5 14 8 24 19', paper, 4.6)}
      {line('M-17-4-7-14 5-10 13-2 23-7', '#ffbc8d', 4.5)}
      {fill('M-9-12 4-16 12-8 6 5-10 2Z', color)}
      {fill('M-11 0 5 4 8 9-2 10-6 8-13 10Z', navy, 1.9)}
      {line('M-6-8H4', white, 2)}
    </>
  )
}
export const gym = {
  PE09: (
    <>
      {line('M24 15Q0 58 37 56T43 26Q12 31 36 52 61 70 84 51 107 28 74 26 45 29 77 53 121 64 96 13', ink, 7)}
      {line(
        'M24 15Q0 58 37 56T43 26Q12 31 36 52 61 70 84 51 107 28 74 26 45 29 77 53 121 64 96 13',
        gold,
        3.6,
      )}
      {fill('M27 5 36 9 24 31 15 27ZM85 8 94 4 106 27 97 31Z', red)}
      {line('M20 21 24 23M95 23 100 20', paper)}
      {speed('M54 18 48 9M65 16 68 9')}
    </>
  ),
  PE10: (
    <g transform="rotate(-7 60 33)">
      {fill('M18 8H94V54H18Z', navy)}
      {fill('M24 13H88V49H24Z', '#28796f', 2)}
      {line('M56 14V48M25 24H34V39H25M88 24H78V39H88', paper, 1.8)}
      {dot(56, 31, 8, 'none', 1.5)}
      {line('M44 24Q56 8 74 28L75 19M74 28 65 28M70 40Q54 52 41 33M41 33V43M41 33H49', gold, 3.6)}
      {dot(41, 23, 4, red)}
      {dot(73, 40, 4, mint)}
      {fill('M88 44Q93 34 99 37L96 45 100 46 98 55 88 64 68 57 73 47Q77 41 83 47L88 50Z', '#ffb783')}
      {line('M77 54H88', ink, 1.7)}
    </g>
  ),
  PE11: (
    <>
      {fill('M9 52 41 13H104L87 56H10Z', '#3689a0')}
      {line('M20 46H89M65 14 47 52', white, 4)}
      <g transform="translate(37 26) scale(.71) rotate(-23)">
        <Trainer />
      </g>
      <g transform="translate(80 42) scale(.83) rotate(10)">
        <Trainer />
      </g>
      {fill('M69 15H86L82 9 102 20 80 30 86 23H65Z', gold)}
    </>
  ),
  PE12: (
    <>
      {fill('M12 60 42 40H102L86 60Z', red)}
      {line('M30 59 58 42M56 59 79 42M81 59 98 43', white, 3)}
      {line('M35 59 46 6', ink, 8)}
      {line('M35 59 46 6', steel, 3)}
      {fill('M46 8Q61 2 77 11T103 7L96 32Q77 42 63 31T41 30Z', gold)}
      {fill('M47 17Q61 11 74 20T100 17L98 25Q84 34 72 26T44 23Z', paper, 0)}
      {speed('M34 12 22 9M30 21 15 22')}
    </>
  ),
  PE13: (
    <>
      <g transform="translate(77 25) rotate(9)" opacity=".47">
        <Trainer />
      </g>
      <g transform="translate(58 33) rotate(4)" opacity=".75">
        <Trainer />
      </g>
      <g transform="translate(42 42) rotate(-9)">
        <Trainer />
      </g>
      {fill('M100 46 88 48 91 42 74 52 92 60 88 55 102 54Z', gold)}
    </>
  ),
  PE14: (
    <g transform="rotate(-18 60 33)">
      {fill('M19 44 45 35 51 45 22 58Q16 56 19 44Z', gold)}
      {line('M25 49 40 43', '#a74c30', 2.6)}
      <ellipse cx="59" cy="34" rx="20" ry="23" fill={navy} />
      <ellipse cx="63" cy="32" rx="20" ry="23" fill={red} />
      {shine('M50 27Q50 19 60 16')}
      {dot(93, 27, 9, white)}
      {line('M91 31H94', steel, 3)}
      {speed('M91 43 100 38M89 51 109 44')}
    </g>
  ),
  PE15: (
    <>
      {fill('M10 58 30 25H108L94 58Z', '#ffa34a')}
      {fill('M15 54 32 25H108L91 54Z', '#ffdb83', 1.8)}
      {line('M20 50 35 27M86 52 97 29', paper, 3)}
      <g transform="translate(68 38) rotate(64)">
        {fill('M-9 1Q-20-19-4-23 11-27 11-10L6 2ZM-7 7 7 7Q15 22 0 21T-7 7Z', navy, 2)}
        {line('M-7-14H6M-5-8H5M-3 12H3', amber, 2)}
      </g>
      {speed('M16 24Q42-7 75 12M44 18Q54 12 66 16')}
      {dot(36, 38, 2.5, '#a74c30', 0)}
      {dot(44, 45, 2, '#a74c30', 0)}
    </>
  ),
  PE16: (
    <g transform="rotate(14 60 33)">
      {fill('M33 12Q57 3 83 11L87 26 78 51Q56 66 34 50L30 28Z', navy)}
      {fill('M31 21 32 11Q59 2 87 10V21Q61 29 31 21ZM33 43Q58 53 81 44V55Q53 67 32 53Z', red)}
      {fill('M43 19Q55 10 74 20L77 31Q70 55 50 46L40 37Z', steel)}
      {line('M48 24 61 18M48 31 63 23', white, 3)}
      {fill('M56 39 65 29 75 37 66 47Z', gold, 1.6)}
      {line('M59 33 63 37M64 29 67 33M66 43 70 46M69 39 73 42', ink, 1.7)}
      {speed('M89 28 99 23M89 34 104 35')}
    </g>
  ),
  PE17: (
    <>
      {fill('M7 58 38 36H109L94 63H7Z', red, 2)}
      {line('M15 56 98 54M26 48 104 45', white, 2)}
      <g transform="translate(37 30) skewX(-12) scale(.75)">
        <Runner color={blue} />
      </g>
      <g transform="translate(73 32) skewX(-11)">
        <Runner color={amber} />
      </g>
      {speed('M16 32H26M32 18H14M49 7H37')}
    </>
  ),
  PE18: (
    <g transform="rotate(-21 60 34)">
      {fill('M17 26Q11 45 59 45 96 45 102 26 87 58 39 54T17 26Z', paper, 2)}
      <ellipse cx="67" cy="30" rx="32" ry="13" fill={navy} />
      <ellipse cx="67" cy="26" rx="32" ry="13" fill={red} />
      <ellipse cx="67" cy="26" rx="19" ry="7" fill={gold} />
      {shine('M51 18Q61 14 73 16')}
      {speed('M14 33Q18 14 50 9M13 21 22 14')}
    </g>
  ),
  PE19: (
    <>
      {fill('M43 26 49 60H75L82 26Z', '#d3f4ff', 2)}
      {line('M49 29 74 59M62 28 77 44M44 41 60 60M74 29 50 59M63 28 47 44M79 41 62 60', navy, 1.8)}
      <ellipse cx="63" cy="26" rx="30" ry="8" fill={navy} />
      <g transform="translate(63 23) rotate(-19) scale(1.06)">
        <Basketball />
      </g>
      {fill('M32 24Q61 36 94 24V31Q66 44 32 32Z', red)}
      {speed('M32 17 19 11M91 14 102 7M23 22H13M96 20H110')}
    </>
  ),
  PE20: (
    <>
      {fill('M87 9H110V52H103V18H87Z', steel)}
      {fill('M70 21H104L99 40H77Z', paper)}
      {line('M77 22 96 38M87 22 100 31M96 22 80 39M85 22 79 32', navy, 2)}
      {line('M69 20H104', red, 5)}
      {speed('M12 24Q19 32 26 56Q35-13 57 56Q65 13 84 8')}
      <g transform="translate(48 26) rotate(46) scale(.7)">
        <Basketball />
      </g>
      {line('M15 58H35M48 58H68', ink, 3)}
      {glimmer(78, 13, 0.54)}
    </>
  ),
}
