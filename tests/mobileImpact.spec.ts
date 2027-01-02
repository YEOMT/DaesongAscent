import { expect, test } from '@playwright/test'

test('민트 전장 · 미술 시험 20×3의 손실, 소품, 손패와 체력 위치', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/tests/visual094.html')
  await expect(page.locator('.exam09')).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  for (const [width, height] of [
    [390, 844],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height })
    await expect(page.locator('.room[data-place="indoor"] [data-room-prop="radio"]').first()).toBeAttached()
    const trace = await page.evaluate(async () => {
      const load = (file: string) => import(/* @vite-ignore */ '/src/' + file + '.ts')
      const { createRunBattle, runRuleset094, applyCommand }: typeof import('../src/core') =
        await load('core/index')
      const { scene }: typeof import('../src/presentation/scene') = await load('presentation/scene')
      const { storyboard }: typeof import('../src/presentation/timeline') =
        await load('presentation/timeline')
      const { contacts073 }: typeof import('../src/presentation/contact073') =
        await load('presentation/contact073')
      const stage = document.querySelector<HTMLElement>('.field .stage')!
      const room = document.querySelector<SVGSVGElement>('.field .room')!
      const hero = stage.querySelector<SVGSVGElement>('[data-actor="student"]')!
      const snapshot = () =>
        ['.top', '.player .life', '.foe .life', '.hand', '[data-testid="end"]'].map((q) => {
          const { x, y, width, height } = document.querySelector(q)!.getBoundingClientRect()
          return [x, y, width, height]
        })
      const before = snapshot()
      let s = createRunBattle({
        ruleset: runRuleset094,
        subject: 'AR',
        encounter: 'EXAM',
        period: 20,
        hp: 80,
        seed: 7,
        deck: ['AR01', 'BA01', 'BA03', 'AR04', 'AR11'].map((id, i) => ({ id, uid: 'demo' + i, upgrade: 0 })),
      })
      function end() {
        const result = applyCommand(s, { kind: 'END_TURN', rev: s.rev })
        if (!result.ok) throw Error(result.error)
        return result
      }
      for (let i = 0; i < 3; i++) s = end().state
      // Isolate the unblocked grading sequence from the exam's starting shield.
      s.student.hp = 80
      s.student.block = 0
      const step = end()
      const film = storyboard(s, step.events, step.state)
      const groups = film.cuts
        .filter((c) => c.action.type === 'ENEMY_ACTED')
        .flatMap((c) => contacts073(c, 'art'))
      return [
        { shake: true, propsMotion: true, reduced: false },
        { shake: false, propsMotion: true, reduced: false },
        { shake: true, propsMotion: false, reduced: false },
        { shake: true, propsMotion: true, reduced: true },
      ].map((options) => {
        const pulses: (number | number[])[] = []
        let hp = s.student.hp
        const view = scene(
          stage,
          s,
          step.events,
          (v) => (hp = v.student.hp),
          undefined,
          step.state,
          (n) => pulses.push(n),
        )
        const settings = { ...options, haptics: true, speed: 2 as const }
        const frames = groups.map((g, i) => {
          view.render(g.at, settings, i * 90.5)
          return {
            hp,
            chips: stage.querySelectorAll('[data-chip08]').length,
            pulse: room.hasAttribute('data-pulse'),
            shaken: !!hero.style.translate,
            ui: snapshot(),
          }
        })
        view.render(groups.at(-1)!.at + 70, settings, 2 * 90.5 + 158)
        const radio = room.querySelector<SVGGElement>('[data-room-prop=radio]')!
        const moving = radio.closest('[data-prop-side]')!.getAttribute('display') === 'inline'
        const lift = moving ? -radio.transform.baseVal.getItem(0).matrix.f : 0
        const dust = stage.querySelectorAll('[data-dust08]').length
        view.dispose()
        const clean =
          !room.hasAttribute('data-pulse') && !hero.style.translate && !stage.querySelector('[data-effects]')
        return { frames, pulses, lift, dust, before, clean }
      })
    })
    for (const [i, row] of trace.entries()) {
      expect(row.frames.map((g) => g.hp)).toEqual([60, 40, 20])
      expect(row.frames.map((g) => g.chips)).toEqual(i === 3 ? [0, 0, 0] : [7, 7, 14])
      expect(row.frames.map((g) => g.pulse)).toEqual([false, false, i < 2])
      expect(row.frames.every((g) => g.shaken === (i === 0 || i === 2))).toBe(true)
      for (const frame of row.frames) expect(frame.ui).toEqual(row.before)
      expect(row.pulses).toEqual(i === 3 ? [] : [22])
      if (i < 2) expect(row.lift).toBeGreaterThan(35)
      else expect(row.lift).toBe(0)
      if (i === 3) expect(row.dust).toBe(0)
      else expect(row.dust).toBeGreaterThan(0)
      expect(row.clean).toBe(true)
    }
  }
})
