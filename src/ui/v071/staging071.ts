import type { SceneId, Side } from './Note071'
export function personalize(
  stage: HTMLElement,
  id: SceneId,
  side: Side,
  tween: (
    node: Element | null,
    frames: Keyframe[],
    duration?: number,
    delay?: number,
  ) => Animation | undefined,
) {
  const one = (key: string) => stage.querySelector(key)
  const pop = [
    { opacity: 0, transform: 'scale(1.6)' },
    { opacity: 1, transform: 'scale(.9)' },
    { opacity: 1, transform: 'none' },
  ]
  const change = (node: Element | null, duration = 40, start = 100) =>
    tween(node, [{ opacity: 1 }, { opacity: 0 }], duration, start)
  const target = ':scope>.prop071 .object071>svg>g'
  const guest = one('.guest071')
  if (guest) {
    change(one(':scope>.prop071'), 40, 50)
    tween(guest, [
      { opacity: 0, transform: 'translateY(14px) scale(.6)' },
      { opacity: 1, transform: 'translateY(-3px) scale(1.04)', offset: 0.25 },
      { opacity: 1, transform: 'none', offset: 0.7 },
      { opacity: 0, transform: 'translateY(8px) scale(.9)' },
    ])
    change(guest.querySelector('[data-pose=idle]'), 14, 86)
    tween(
      guest.querySelector('[data-pose=attack]'),
      [{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 1, offset: 0.95 }, { opacity: 0 }],
      176,
      86,
    )
    tween(guest.querySelector('[data-pose=hurt]'), [{ opacity: 0 }, { opacity: 1 }], 12, 250)
  }
  if (id === 'E81' && side === 'B') {
    change(one(':scope>.prop071'), 30, 82)
    tween(
      one('.drawer071'),
      [
        { opacity: 0, transform: 'translateY(12px)' },
        { opacity: 1, transform: 'none' },
        { transform: 'translateY(-6px)' },
        { transform: 'none' },
        { transform: 'translateY(-4px)' },
        { transform: 'none' },
      ],
      274,
      86,
    )
  }

  const detail = (name: string) => {
    const node = document.createElement('i')
    node.className = name + '071'
    stage.append(node)
    return node
  }
  const patch = one('.after071 .patch071,.after071 .stamp071')
  if (id === 'E82' || id === 'E84' || id === 'E92') tween(patch, pop, 125, 100)
  // Individual translate/rotate leave the artist's nested SVG transforms intact.
  const main = target + '>g:nth-of-type(3)'
  const rise = (h: number) => [{ translate: '0 0' }, { translate: '0 ' + h + 'px' }, { translate: '0 0' }]
  if (id === 'E83' && side === 'B') {
    tween(
      one('[data-pose=attack]'),
      [{ translate: '18px 5px' }, { translate: '-13px -4px' }, { translate: '0 0' }],
      135,
      76,
    )
  }
  if (id === 'E85' && side === 'B') {
    for (let i = 0; i < 6; i++) {
      const piece = detail('confetti')
      piece.style.background = ['#9ddebd', '#f8c765', '#ee9076'][i % 3]
      const a = (i * Math.PI) / 3
      tween(
        piece,
        [
          { opacity: 0 },
          { opacity: 1, offset: 0.12 },
          {
            opacity: 0,
            translate: Math.cos(a) * 73 + 'px ' + (Math.sin(a) * 50 + 14) + 'px',
            rotate: (i % 2 ? 130 : -158) + 'deg',
          },
        ],
        240,
        92,
      )
    }
  }
  if (id === 'E86' && side === 'B') {
    const frame = detail('frame')
    tween(frame, pop, 110, 80)
    tween(
      one(main + '>g'),
      [{ translate: '0 0' }, { translate: '22px -21px' }, { translate: '14px -14px' }],
      185,
      85,
    )
  }
  if (id === 'E87') tween(one(main), rise(-12), 208, 66)
  if (id === 'E88') {
    for (const path of stage.querySelectorAll(target + '>path[d^="M-41"]'))
      tween(path, [{ scale: '1 1' }, { scale: '1 -.85' }, { scale: '1 1' }], 240, 80)
  }
  if (id === 'E89') {
    tween(
      one(main + '>path:nth-of-type(2)'),
      [{ rotate: '0deg' }, { rotate: '30deg', translate: '0 -6px' }],
      112,
      75,
    )
    tween(
      detail('cloud'),
      [
        { opacity: 0 },
        { opacity: 1, translate: '0 -19px' },
        { opacity: 1, translate: '0 2px' },
        { translate: '0 -5px', opacity: 1 },
      ],
      215,
      106,
    )
  }
  if (id === 'E90' || id === 'E91')
    tween(
      detail('fold'),
      [
        { transform: 'rotateY(178deg)', opacity: 0 },
        { transform: 'rotateY(0deg)', opacity: 1 },
      ],
      205,
      82,
    )
  if (id === 'E93')
    tween(
      detail('glow'),
      [{ opacity: 0 }, { opacity: 1, translate: '-3px -9px' }, { translate: '-12px -31px', opacity: 0 }],
      177,
      102,
    )
  if (id === 'E94') {
    for (const [left, top] of [
      [36, 44],
      [54, 38],
    ]) {
      const reel = detail('reel')
      reel.style.left = left + '%'
      reel.style.top = top + '%'
      tween(
        reel,
        [
          { rotate: '0deg', opacity: 0 },
          { opacity: 1, offset: 0.15 },
          { rotate: '-400deg', opacity: 1 },
        ],
        232,
        87,
      )
    }
  }
  if (id === 'E95')
    tween(one(main), [{ translate: '0 0' }, { translate: '8px -16px' }, { translate: '0 0' }], 240, 75)
  if (id === 'E96') {
    const needle = one(target + ' path[d^="M-18 9"]')
    tween(needle, [{ rotate: '-80deg' }, { rotate: '3deg', offset: 0.83 }, { rotate: '0deg' }], 100)
  }
}
