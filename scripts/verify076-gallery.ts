import { writeFile } from 'node:fs/promises'
import { byId, special } from './verify076-cases'

// Static local gallery. All assets are actual captures, relative to this file.
export async function gallery076(root: string, comparisons: string[]) {
  function shot(file: string, alt: string) {
    const src = 'captures/' + file + '.jpg'
    return (
      '<a href="' +
      src +
      '"><img src="' +
      src +
      '" width="1024" height="409" alt="' +
      alt +
      '" loading="lazy"></a>'
    )
  }
  const tiles = special.map(
    ({ id, name, signature, rarity }) =>
      '<article>' +
      shot(id, name + ' 전개') +
      '<h3><small>' +
      id +
      '</small> ' +
      name +
      '</h3><p>' +
      rarity +
      ' · ' +
      signature +
      '</p></article>',
  )
  const pairs = comparisons.map(
    (id) =>
      '<article><h3><small>' +
      id +
      '</small> ' +
      byId.get(id)!.name +
      '</h3><div class="pair"><figure>' +
      shot('075-' + id, id + ' 변경 전') +
      '<figcaption>0.7.5</figcaption></figure><figure>' +
      shot('076-' + id, id + ' 변경 후') +
      '<figcaption>0.7.6</figcaption></figure></div></article>',
  )
  const html = `<!doctype html>
<html lang="ko">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>대송등반 | 공격 연출 비교</title>
<style>
*{box-sizing:border-box}body{margin:0;color:#212e48;background:#fffef9;font:16px/1.5 system-ui,sans-serif;word-break:keep-all}
main{width:min(1600px,94%);margin:auto;padding:2rem 0 4rem}header{padding:1.5rem 3%;background:#9ddebd;border-block:3px solid #212e48}
h1{font-size:clamp(1.75rem,5vw,3.1rem);line-height:1.18;margin:.3rem 0}h2{margin:2rem 0 .5rem}
h3{margin:.55rem 1rem .25rem;font-size:1.02rem}small{font:700 .8rem ui-monospace,monospace;color:#35635e}
p{margin:.25rem 0 1rem}nav{display:flex;flex-wrap:wrap;gap:.55rem}a{color:inherit}nav a{background:#fffef9;border:2px solid;border-radius:1em;padding:.3em .85em;text-decoration:none;font-weight:700}
nav a:hover,nav a:focus{background:#ffdbaa}section{display:grid;gap:1.1rem;grid-template-columns:repeat(auto-fit,minmax(min(100%,365px),1fr))}
article{background:#fff;border:2px solid #212e48;border-radius:.7rem;box-shadow:0 .2rem #397479;overflow:hidden}article p{margin:0 1rem .7rem;color:#3d5964}
figure{margin:0;position:relative}figcaption{position:absolute;left:.5rem;bottom:.4rem;color:white;background:#212e48;padding:0 .5rem;border-radius:.5rem;font-weight:700;font-size:.8em}
img{width:100%;height:auto;display:block}a:focus-visible img{outline:4px solid #f98c70;outline-offset:-5px}
.pair{display:grid;grid-template-columns:1fr 1fr;gap:2px;background:#212e48}#before{grid-template-columns:1fr}
video{display:block;margin:auto;width:min(100%,1024px);border:2px solid #212e48;border-radius:.7rem}
@media(max-width:700px){.pair{grid-template-columns:1fr}}
</style>
<header>
<small>DAESONG ASCENT · 0.7.6</small>
<h1>공격 연출 비교</h1>
<p>검수용 전투의 실제 화면입니다. 그림을 눌러 원본 크기로 볼 수 있습니다.</p>
<nav><a href="#film">대표 녹화</a><a href="#special">전설·융합 60장</a><a href="#compare">변경 전후 21장</a><a href="cases.csv">전체 판정표</a></nav>
</header>
<main>
<h2 id="film">두 학생의 공격</h2>
<p>남학생과 여학생으로 각각 다섯 장을 사용했습니다. 실제 속도로 재생한 무음 녹화입니다.</p>
<video controls playsinline preload="metadata" src="video076.webm"></video>
<h2 id="special">전설 18장과 융합 42장</h2>
<p>여학생이 카드를 펼친 뒤 첫 타격에 이르는 장면입니다. 카드별 소재가 보이도록 전투 무대를 담았습니다.</p>
<section>${tiles.join('\n')}</section>
<h2 id="compare">같은 시점의 변경 전후</h2>
<p>남학생과 적 둘이 마주 선 교실에서 공격을 시작한 지 240ms가 지났을 때의 화면입니다.</p>
<section id="before">${pairs.join('\n')}</section>
</main>
</html>`
  await writeFile(root + '/gallery.html', html)
}
