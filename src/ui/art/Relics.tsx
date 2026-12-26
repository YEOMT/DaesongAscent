import type { ReactNode } from 'react'
import {
  fill,
  line,
  dot,
  glimmer,
  shine,
  speed,
  ink,
  white,
  paper,
  amber,
  gold,
  red,
  blue,
  navy,
  steel,
  bronze,
  mint,
  glass,
  lilac,
} from './ink'
import { Basketball } from './Gym'
import { Cog, Tin } from './Workshop'
import { Crystal, Flame } from './Science'

// Reserved area at (58,49) carries the charge socket even in the small HUD.
export const newRelics: Record<string, ReactNode> = {
  R07: (
    <g transform="rotate(-10 34 31)">
      {fill('M12 9H50L60 18V55H15Q6 54 6 45V17Z', navy)}
      {fill('M13 17H51V50H13Q8 50 8 43V25Z', paper)}
      {fill('M12 17 20 10H57L50 17Z', blue)}
      {line('M13 25H25M14 32H22M14 39H28', steel, 2.3)}
      {fill('M25 16 58 8V46L25 53Z', red)}
      {fill('M25 16 33 14V50L25 53Z', amber, 2)}
      {fill('M52 30 42 34V28Q35 29 35 38 29 24 43 23L42 18Z', white, 2)}
      {line('M37 42 49 39', gold, 2.7)}
    </g>
  ),
  R08: (
    <>
      {fill('M5 39 20 32H57L66 39V47H7Z', amber)}
      {fill('M10 38 29 34 47 37 57 43 30 46Z', ink)}
      {fill('M42 8 61 36 55 38 40 16 27 57 18 58Z', steel)}
      {fill('M17 8H45L34 39H7Z', navy)}
      {fill('M19 14H36L30 32H13Z', glass, 2)}
      {line('M11 28 3 18M48 42 42 52M51 28 62 22', gold, 3)}
      {dot(43, 12, 3, amber, 1.8)}
    </>
  ),
  R09: (
    <g transform="rotate(6 36 32)">
      {line('M20 31Q0 12 28 18T49 10Q49 2 36 9T58 22L52 37', ink, 5)}
      {line('M20 31Q0 12 28 18T49 10Q49 2 36 9T58 22L52 37', lilac, 2)}
      {fill('M7 26H63V57H7Z', navy)}
      {fill('M12 29H58V47H12Z', amber, 1.8)}
      {dot(23, 38, 6, paper)}
      {dot(47, 38, 6, paper)}
      {line('M30 38H40M19 54H49', white, 2.5)}
      {dot(26, 13, 2, white, 1.4)}
      {dot(33, 14, 2, white, 1.4)}
    </g>
  ),
  R10: (
    <g transform="rotate(-11 35 32)">
      {fill('M15 5H56L54 11 59 51 55 57H10L14 51 10 12Z', red)}
      {line('M19 11H50M18 51H49', amber, 2)}
      {fill(
        'M28 45 18 32Q16 24 26 31L22 21Q22 14 29 18L32 25 30 16Q35 11 37 18L39 25 40 17Q45 16 45 20V26Q52 21 50 28L46 41Q42 48 28 45Z',
        gold,
        2,
      )}
      {glimmer(36, 34, 0.9)}
      {speed('M8 19 3 15M61 22 67 17')}
    </g>
  ),
  R11: (
    <>
      {fill('M11 24H54L48 56H20Z', glass)}
      <g transform="translate(37 23) rotate(16)">
        <Crystal />
      </g>
      <g transform="translate(21 25) rotate(-24) scale(.72)">
        <Crystal />
      </g>
      {fill('M11 27 22 31 29 26 38 36 48 23 56 26 48 57H18Z', blue)}
      {fill('M29 26 35 41 28 39 36 56 45 55 37 45 43 41Z', paper, 1.7)}
      {shine('M18 35 21 45')}
      {glimmer(58, 15, 0.73)}
    </>
  ),
  R12: (
    <g transform="rotate(-12 34 33)">
      {fill('M10 9H52V55H10Z', gold)}
      {fill('M14 14H47V50H14Z', paper, 2)}
      {line('M24 22H36M19 29H42M20 35H34', navy, 2.6)}
      {fill('M25 45 21 59 28 55 34 59 33 44Z', red)}
      {dot(29, 44, 7, amber)}
      <g transform="translate(49 23) rotate(15) scale(.88)">
        <Flame outer={blue} inner={white} />
      </g>
    </g>
  ),
  R13: (
    <>
      {fill('M3 45 34 27 68 41 35 61Z', steel)}
      {line('M15 52 52 34M17 39 52 52', white, 2)}
      {fill('M11 19 32 7 55 18V39L34 51 11 40Z', bronze)}
      {fill('M11 19 32 7 55 18 55 29 34 40 11 30Z', gold)}
      {fill('M23 18 33 14 44 19V25L33 29 23 25Z', bronze, 2)}
      {line('M24 24 33 20 43 23M34 40V50', ink, 2)}
      {shine('M16 22V26L26 31')}
    </>
  ),
  R14: (
    <g transform="rotate(14 36 31)">
      {fill('M26 22 10 8 1 10 11 22 7 25 18 34 31 31ZM29 14Q41 1 58 4L55 11H60L47 20 33 24Z', glass)}
      {line('M11 16 19 24M38 15 49 10', blue, 2.2)}
      {fill('M33 23 59 41 55 51 47 46 43 51 37 46 41 40 26 31Z', gold)}
      {dot(27, 21, 13, amber)}
      {dot(27, 21, 6, paper)}
      {shine('M18 21 21 15')}
    </g>
  ),
  R15: (
    <>
      <g transform="translate(21 25) rotate(-12) scale(.82)">
        <Tin />
      </g>
      <g transform="translate(41 22) rotate(24) scale(.76)">
        <Cog color={steel} />
      </g>
      {fill('M6 27H50L45 46H15Z', bronze)}
      {line('M16 48H45L57 17H66', ink, 4)}
      {dot(22, 51, 7, navy)}
      {dot(41, 51, 7, navy)}
      {line('M16 34H40M23 39H37', gold, 2)}
    </>
  ),
  R16: (
    <g transform="rotate(-18 35 30)">
      {fill('M3 9 19 29 11 27 19 43 3 31ZM66 16 49 32 58 29 48 47 66 34Z', red)}
      {fill('M21 10Q35-2 49 9 53 15 50 40 47 52 39 57 13 61 16 37Z', white)}
      {fill('M18 25H51L50 32H17Z', blue)}
      {fill('M18 39Q32 43 49 37L48 49Q29 65 17 51Z', navy)}
      {line('M23 16 43 14M23 21 44 20', steel, 2)}
      {speed('M8 46 4 49M59 10 66 3')}
    </g>
  ),
  R17: (
    <g transform="rotate(-8 34 31)">
      {fill('M6 13H60V48H6ZM18 48H44V54H18Z', steel)}
      {fill('M10 18H56V42H10Z', ink)}
      {line('M16 24H22V36H16ZM26 24H32V36H26Z', '#5f7892', 2.7)}
      {line('M41 22H51V37H41Z', amber, 5)}
      {line('M41 22H51V37H41Z', paper, 2)}
      {line('M8 11 15 14M10 43 17 49', bronze, 2)}
      {glimmer(54, 17, 0.77)}
    </g>
  ),
  R18: (
    <>
      {fill('M9 24Q33 33 56 24V47Q39 61 10 48Z', red)}
      {line('M10 26 21 51 32 31 43 50 55 27', gold, 3)}
      <ellipse cx="32" cy="24" rx="24" ry="9" fill={paper} />
      {fill('M31 20 41 26 36 27 45 31 35 29 26 24 32 24Z', ink, 1.6)}
      {line('M16 26 57 5M46 25 10 5', ink, 7)}
      {line('M16 26 57 5M46 25 10 5', amber, 3)}
      {dot(16, 26, 5, blue)}
      {dot(46, 25, 5, blue)}
    </>
  ),
  R19: (
    <>
      {dot(34, 10, 6, red)}
      {fill('M13 30 18 26Q19 10 34 10 48 10 49 26L54 30V36H13Z', gold)}
      {line('M15 31H52M25 10 28 13', bronze, 2)}
      {line('M26 36V54M40 36V56M46 36V56', ink, 3)}
      <ellipse cx="26" cy="51" rx="5" ry="8" fill={steel} />
      {shine('M25 24 28 17')}
      {glimmer(58, 19, 0.7)}
    </>
  ),
  R20: (
    <g transform="rotate(-29 34 31)">
      {fill('M20 9H46V58H20Z', navy)}
      {fill('M17 5H49V17H17Z', mint)}
      {line('M26 22V53M31 22V53', steel, 1.6)}
      {line('M15 39 29 30 40 38 52 27', gold, 2)}
      {glimmer(15, 39, 0.8)}
      {glimmer(29, 30, 0.66)}
      {glimmer(40, 38, 0.9)}
      {glimmer(52, 27, 0.6)}
      {line('M14 21V50M53 37V59', ink, 2)}
    </g>
  ),
  R21: (
    <g transform="rotate(12 34 31)">
      {line('M34 6V48Q35 61 22 55L21 49', ink, 6)}
      {line('M34 7V48Q35 61 22 55L21 49', amber, 2.6)}
      {fill('M5 34Q8 10 34 10 60 10 64 34 54 28 45 35 34 28 23 35 12 29 5 34Z', red)}
      {line('M23 34Q23 16 34 11 45 18 45 34', ink, 2)}
      {shine('M13 26 19 20')}
      {fill('M9 8Q0 18 9 18 15 19 9 8ZM54 4Q47 14 56 13 60 11 54 4Z', blue, 1.8)}
    </g>
  ),
  R22: (
    <g transform="rotate(-17 33 32)">
      {fill('M6 17Q6 12 13 12H51Q61 12 61 20V46Q61 50 54 50H11Q5 50 5 44Z', blue)}
      {fill('M7 26H60V33H7Z', navy)}
      {line('M11 29H53', paper, 2)}
      {fill('M38 29 53 30 60 46 42 54 34 37Z', gold)}
      {dot(43, 35, 3, white, 2)}
      {glimmer(49, 44, 0.54)}
      {shine('M13 17H27')}
    </g>
  ),
  R23: (
    <>
      {line('M7 6H59M18 7 30 22M50 7 39 22', ink, 4)}
      <g transform="translate(34 34) rotate(17) scale(1.1)">
        <Basketball />
      </g>
      {line('M14 8 23 31 39 50 55 30 52 6M20 28 42 28 51 39', ink, 2.4)}
      {line('M7 18 12 24M54 17 60 13', blue, 3)}
    </>
  ),
  R24: (
    <g transform="rotate(-12 35 31)">
      {fill('M21 26 48 55 60 45 50 32 44 36 31 17Z', blue)}
      {dot(23, 19, 15, navy)}
      {dot(23, 19, 10, glass)}
      {fill('M14 21Q22 4 32 21Z', gold, 1.8)}
      {line('M15 24H30M21 27H28', amber, 2)}
      {line('M39 14 48 9M42 21H55M36 8 38 4', gold, 3)}
      {shine('M31 27 42 39')}
    </g>
  ),
}
