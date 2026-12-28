declare module '*v0.7.6/tools/fixtures.mjs' {
  type Core = typeof import('../src/core')
  export function sample(
    api: Pick<Core, 'createRunBattle' | 'runRuleset071' | 'playOptions' | 'applyCommand'>,
    id: string,
    up: 0 | 1,
    rich: boolean,
    duo: boolean,
  ): { play: import('../src/core').PlayCommand } | undefined
}
