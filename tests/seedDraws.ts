import type { Page } from '@playwright/test'

// Keep the actual run ID and all other random draws intact. No override is
// shipped with the game. Install this after navigation in the current page.
export async function seedDraws(page: Page, ...seeds: number[]) {
  const count = await page.evaluateHandle((values) => {
    const original = crypto.getRandomValues.bind(crypto)
    let calls = 0
    Object.defineProperty(crypto, 'getRandomValues', {
      configurable: true,
      value(array: ArrayBufferView) {
        if (array instanceof Uint32Array && array.length === 1) {
          if (calls >= values.length) throw new Error('예상하지 않은 시드 추첨')
          array[0] = values[calls++]
          return array
        }
        return original(array)
      },
    })
    return () => calls
  }, seeds)
  return () => count.evaluate((read) => read())
}
