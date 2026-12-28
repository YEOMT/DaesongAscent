import type { Page } from '@playwright/test'
export const sizes08 = [
  [320, 700],
  [390, 844],
  [768, 1024],
  [1024, 768],
  [1366, 860],
  [1180, 820],
  [844, 390],
]
export async function print08(page: Page) {
  return page.locator('.page08').evaluateAll((elements) => {
    const failures: string[] = []
    let minHand = Infinity,
      minBody = Infinity,
      lowestLeading = Infinity,
      highestLeading = 0
    for (const el of elements) {
      const hand = el.getAttribute('data-size') === 'hand'
      const rect = el.getBoundingClientRect()
      const key =
        el.getAttribute('data-card08') + (el.getAttribute('data-up') ? '+' : '') + (hand ? ' 손패' : ' 본문')
      const text = el.querySelector('.copy08')!
      const cs = getComputedStyle(text)
      const size = parseFloat(cs.fontSize)
      if (hand) minHand = Math.min(minHand, size)
      else {
        minBody = Math.min(minBody, size)
        const leading = parseFloat(cs.lineHeight) / size
        lowestLeading = Math.min(lowestLeading, leading)
        highestLeading = Math.max(highestLeading, leading)
      }
      const copy = text.getBoundingClientRect()
      if (
        copy.bottom > rect.bottom + 1 ||
        copy.left < rect.left - 1 ||
        copy.right > rect.right + 1 ||
        el.scrollWidth > el.clientWidth + 1 ||
        el.scrollHeight > el.clientHeight + 1
      )
        failures.push(key + ' 넘침 ' + [el.scrollWidth - el.clientWidth, el.scrollHeight - el.clientHeight])
      if (
        !text.textContent ||
        el.querySelectorAll('[data-role08]').length !== 1 ||
        /NaN|undefined/.test(text.textContent)
      )
        failures.push(key + ' 본문')
      if (hand)
        for (const tag of text.querySelectorAll('span,b,strong')) {
          if (parseFloat(getComputedStyle(tag).fontSize) < 15) {
            failures.push(key + ' 폰트 ' + getComputedStyle(tag).fontSize)
            break
          }
        }
    }
    return {
      cards: elements.length,
      minBody,
      minHand,
      lowestLeading,
      highestLeading,
      overflow: document.documentElement.scrollWidth - innerWidth,
      failures,
    }
  })
}
