// Check the supplied design examples, not an implementation of the game.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const read = n => readFileSync(new URL('../'+n,import.meta.url),'utf8')
const data = n => JSON.parse(read('data/'+n+'.json'))
const c=data('feedback-cases'), a=data('audio-map'), p=data('pressure').B
const guide=data('card-guide'), cards=data('cards'), intents=data('intent-guide').rows, status=data('status-guide')
const doc=read('06_Readability.md'), audio=read('08_Audio.md')
const html=read('reference/glyphs.html'), svg=read('reference/glyphs.svg')
const ids=(s)=>[...s.matchAll(/<symbol\s+id="([^"]+)"/g)].map(m=>m[1])
const symbols=ids(svg)
assert.deepEqual(symbols,ids(html))
assert.equal(new Set(symbols).size,20)
assert.ok(!/(?:src|href)=["'](?:http|\/\/)/i.test(html))
assert.equal((html.match(/data-delay="150"/g)||[]).length,3)
assert.equal((html.match(/data-delay="1000"/g)||[]).length,1)
assert.deepEqual([c.timingsMs.hand,c.timingsMs.info,c.dragThresholdCssPx],[1000,150,10])
assert.equal(guide.length,35)
assert.equal(intents.length,26)
assert.equal(status.length,22)
assert.equal(new Set(intents.map(x=>x.key)).size,26)
assert.equal(new Set(status.map(x=>x.key)).size,22)
for(const [i,g] of guide.entries()){
  assert.equal(g.id,cards[i].id)
  assert.equal(g.name,cards[i].name)
  assert.equal(g.upgradeDeltaKo,cards[i].upgradeKo)
  assert.ok(doc.includes(g.summaryKo) && doc.includes(g.contextKo),g.id)
  for(const sym of g.symbols)
    assert.ok(symbols.includes(sym) || ['draw','convert','eruption','cool','reserve_guard','device','process','discard','finish'].includes(sym),sym)
}
for(const t of intents)assert.ok(doc.includes(t.key)&&doc.includes(t.currentKo)&&doc.includes(t.conditionNextKo),t.key)
for(const t of status)assert.ok(doc.includes(t.explainKo),t.key)
assert.equal(a.required.length,5)
assert.equal(Object.keys(a.tracks).length,13)
assert.equal(new Set(Object.values(a.tracks)).size,12)
assert.equal(a.tracks.BOSS_20,a.tracks.BOSS_40)
for(const n of a.required)assert.ok(audio.includes(a.tracks[n]))
for(const f of Object.values(a.tracks))assert.match(f,/^[a-z0-9_-]+\.mp3$/i)
for(const cue of a.contactKeys) assert.ok(audio.includes(cue) && read('07_Art_Motion.md').includes(cue))
for(let [guard,hits,dodge,expected] of c.contacts) {
 const got=hits.map(hit=>{
  if(!hit)return [0,0,[]]
  if(dodge){dodge--;return [0,0,['evade']]}
  const used=Math.min(guard,hit), loss=hit-used
  guard-=used
  return [used,loss,used===0?['hit.hp']:loss?['guard.partial','guard.break','hit.hp']:['guard.full']]
 })
 assert.deepEqual(got,expected)
}
for(const [name,vals,applies,expected] of c.opening){
 const {numerator:n,denominator:d}=p.opening
 assert.deepEqual(vals.map(x=>applies?Math.floor(n*x/d):x),expected,name)
}
for(const [dealt,block,evade,wantHit,wantEcho,wantNext] of c.elite){
 const e=p.elite
 const raw=dealt>=e.chargeHpLoss?e.weak:e.rush
 const hit=evade?0:Math.max(0,raw-block)
 const echo=hit?Math.min(e.echoCap,Math.floor(raw/2)):0
 assert.deepEqual([hit,echo,hit?e.follow:0],[wantHit,wantEcho,wantNext])
}
console.log('35 card summaries, 26 intent examples, 22 status tips, 20 original glyphs, 5 current music keys / 13 legacy keys.')
console.log(c.contacts.length+' contact, '+c.opening.length+' opening and '+c.elite.length+' rush examples verified. No runtime/audio playback test.')
