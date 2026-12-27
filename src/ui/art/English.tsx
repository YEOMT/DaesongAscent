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
  white,
} from './ink'

function Book() {
  return (
    <>
      {fill('M-35-14Q-19-23 0-13Q16-24 35-14V17Q20 9 0 20Q-20 9-35 17Z', blue)}
      {fill('M-30-19Q-15-24 0-15Q14-23 30-19V11Q17 7 0 15Q-15 7-30 11Z', paper)}
      {line('M0-14V13')}
      {line('M-22-10-8-8M-22-3-8-2M-22 4-14 4M9-9 23-12M9-2 23-5M9 4 19 3', navy, 1.9)}
    </>
  )
}

function Speaker() {
  return (
    <>
      {fill('M-22-9H-10L6-20V20L-10 9H-22Z', navy)}
      {fill('M-10-9 7-19V19L-10 9Z', steel)}
      <ellipse cx="6" cy="0" rx="8" ry="20" fill={blue} />
      {fill('M1-7Q10-5 10 0T1 7Z', ink, 1.5)}
      {shine('M6-14Q9-11 10-8')}
    </>
  )
}
function Phone() {
  return (
    <>
      {fill('M-6-1H2V22Q-2 27-6 22Z', paper)}
      {fill('M-4-8Q-18 0-7 10H4L11 5V-9Z', glassColor)}
      {fill('M6-10Q14-12 15-1T7 8Q1 0 6-10Z', navy)}
      {shine('M-7-3-4-5')}
    </>
  )
}
const glassColor = '#deefff'
const tape = fill('M-11-5-8-3-6-6 10-6 8-3 11 5 8 4 5 6-10 6-9 3Z', gold, 1.5)
const wave = (
  <>
    {line('M-5-9Q4 0-5 9M4-17Q20 0 4 17', ink, 8)}
    {line('M-5-9Q4 0-5 9M4-17Q20 0 4 17', amber, 4)}
  </>
)
export const english = {
  EN09: (
    <>
      {fill('M17 9H103V49H17Z', amber)}
      {fill('M21 13H99V45H21Z', '#327971', 2)}
      {line('M26 20H53M27 29H33M27 37H47M77 19H93M75 39H92', paper, 2)}
      {fill('M28 65 54 36 66 47 47 66Z', navy)}
      {fill('M39 51 52 40 64 51 50 61Z', white)}
      <g transform="rotate(9 65 29)">
        {fill('M38 12H88V46H38Z', paper)}
        {line('M46 22H80M46 30H61M65 30H76', navy, 3)}
        {line('M55 37H81', red, 3)}
        <g transform="translate(44 13) rotate(-12)">{tape}</g>
      </g>
      {fill('M51 42Q45 38 48 31L52 26Q58 26 54 36L64 42Q66 53 57 54Z', '#ffbf8a', 2)}
    </>
  ),
  EN10: (
    <>
      {line('M41 42Q38 59 55 59T79 44', ink, 6)}
      {line('M41 42Q38 59 55 59T79 44', white, 2.5)}
      <g transform="translate(47 23) rotate(18)">
        <Phone />
      </g>
      <g transform="translate(73 23) scale(-1 1) rotate(18)">
        <Phone />
      </g>
      <g transform="translate(24 29) scale(-1 1)">{wave}</g>
      <g transform="translate(96 29)">{wave}</g>
      {line('M60 4V11', paper, 3)}
    </>
  ),
  EN11: (
    <>
      {fill('M24 11H91Q102 11 102 25V29Q102 40 89 40H55L42 52V40H24Q13 40 13 29V23Q13 11 24 11Z', white)}
      {line('M22 22H50M68 22H89M22 30H42M64 30H84', navy, 2.2)}
      {fill('M60 10 53 23 59 22 53 40H62L68 16 62 18 66 10Z', blue, 1.7)}
      {fill('M47 20Q37 33 65 44L83 46 82 40Z', steel)}
      {fill('M81 15Q70 15 61 34L47 47 52 52 67 39Z', steel)}
      {dot(63, 37, 4, gold, 2)}
      {dot(44, 53, 10, red)}
      {dot(44, 53, 5, paper, 1.6)}
      {dot(86, 48, 10, red)}
      {dot(86, 48, 5, paper, 1.6)}
    </>
  ),
  EN12: (
    <g transform="rotate(-7 60 33)">
      {fill('M27 10H89L96 18V59H27Z', blue)}
      {fill('M23 6H89V55H23Z', paper)}
      {line('M34 8V53', red, 1.5)}
      {fill('M39 14H94V29H39Z', gold, 1.7)}
      {fill('M39 34H94V49H39Z', glassColor, 1.7)}
      {line('M45 21H55M61 21H83M45 41H69M75 41H87', navy, 3)}
      {fill('M25 18V44L18 37H32L25 44Z', red)}
      {line('M21 13H28M21 24H28M21 35H28M21 46H28', ink, 3)}
      <g transform="translate(82 9) rotate(12)">{tape}</g>
    </g>
  ),
  EN13: (
    <>
      {fill('M11 55 40 35H85L79 58 59 63Z', paper)}
      {line('M25 52 40 43M37 54 52 43M49 56Q64 45 63 52T77 49', navy, 2)}
      {fill('M49 46Q53 24 74 14L70 20Q81 8 105 5 101 19 86 25L96 24Q81 44 49 46Z', blue)}
      {fill('M47 47Q72 29 90 17L58 48Z', steel, 1.4)}
      {line('M41 54 86 21', ink, 2.5)}
      {shine('M76 20 89 14')}
      <g transform="translate(40 23) scale(.85)">{wave}</g>
      {glimmer(24, 30, 0.7)}
    </>
  ),
  EN14: (
    <>
      <g transform="rotate(16 64 32)">
        {fill('M49 13Q57 2 76 7 96 13 81 39 71 56 45 62L35 55Q55 42 53 33L40 30Z', paper)}
        {fill('M49 13 68 24 82 11Q67 1 49 13Z', blue)}
        {fill('M40 30 53 33 64 29 52 23Z', steel, 1.8)}
        {line('M57 22 69 30M63 39Q61 48 47 54', navy, 2.5)}
      </g>
      {speed('M15 18 33 21M11 28 31 29M103 31Q103 44 90 50')}
      {glimmer(95, 14, 0.7)}
    </>
  ),
  EN15: (
    <>
      <g transform="translate(60 42) scale(.98 .9)">
        <Book />
      </g>
      {fill('M59 54 28 41 35 10Q50 12 59 27Z', paper)}
      {fill('M60 54 91 41 84 10Q69 12 60 27Z', paper)}
      {line('M32 6Q5 21 25 51M88 6Q115 21 95 51', ink, 9)}
      {line('M32 6Q5 21 25 51M88 6Q115 21 95 51', amber, 4)}
      {line('M43 21 41 35M77 21 79 35', blue, 3)}
      {glimmer(59, 12, 0.7)}
    </>
  ),
  EN16: (
    <>
      <g transform="translate(56 49) scale(.94 .72)">
        <Book />
      </g>
      <g transform="translate(59 26) rotate(-17)">
        <path d="M-17 4h9l5 18h-8Z" fill={red} />
        <Speaker />
      </g>
      <g transform="translate(85 20) rotate(-10) scale(.92)">{wave}</g>
      {speed('M25 28 13 25M30 19 21 12')}
    </>
  ),
  EN17: (
    <>
      <g transform="translate(58 43) rotate(6)">
        <Book />
      </g>
      {fill('M58 58Q57 25 73 10L91 19Q73 32 78 50Z', white)}
      {fill('M73 10 68 26 86 19Z', steel, 1.8)}
      {fill('M20 34Q41-6 82 16L86 8 101 32 74 34 79 25Q49 7 20 34Z', gold)}
      {line('M45 15Q59 10 75 18', white, 2.6)}
    </>
  ),
  EN18: (
    <>
      {fill('M26 59V21Q26 6 43 6H67L79 16 80 59Z', navy)}
      {fill('M33 14H70V46H33Z', glassColor)}
      {fill('M39 30Q37 14 52 14 66 14 64 31H59V25Q53 10 44 24V32Z', gold, 2)}
      {fill('M46 32q12-4 12 7v6H46Z', steel, 1.8)}
      {line('M58 27Q54 30 50 28M34 52H53', mint, 3)}
      {fill('M64 32 99 9 105 21 82 32 105 43 99 56Z', amber)}
      {line('M79 30 98 18M79 34 98 46', white, 3)}
    </>
  ),
  EN19: (
    <>
      {fill('M20 35Q20 21 33 21L42 14H58Q67 14 67 26V30Q67 42 56 42H37L25 54V42Z', paper)}
      <g transform="translate(42 30) scale(.64)">{wave}</g>
      {fill('M58 5Q104 2 111 32 109 48 88 51V58L70 46 88 34V41Q122 18 58 5Z', blue)}
      {fill('M57 15Q87 12 90 27 90 33 74 35V40L61 31 74 22V28Q88 21 57 15Z', gold, 2.2)}
      {line('M71 8Q88 8 95 14', white, 2.8)}
    </>
  ),
  EN20: (
    <>
      <g transform="translate(32 33) rotate(12) scale(-1 1)">
        <Speaker />
      </g>
      <g transform="translate(88 33) rotate(-12)">
        <Speaker />
      </g>
      {dot(60, 34, 20, white)}
      {line('M49 23 71 45M71 23 49 45', ink, 9)}
      {line('M49 23 71 45M71 23 49 45', red, 5)}
      <g transform="translate(60 14) rotate(-13)">{tape}</g>
    </>
  ),
}
