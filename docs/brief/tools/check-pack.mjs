// Node only. Checks the design package, not a game build.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
const json=p=>JSON.parse(read('fixtures/'+p+'.json'))
const db=json('combat'), g=json('golden'), r=json('shuffle'), c=json('curriculum'), old=json('legacy-reference')
const ids=new Set(db.cards.map(c=>c.id))
assert.equal(db.cards.length,19); assert.equal(ids.size,19)
assert.equal(old.cards.length,80); assert.equal(old.relics.length,10)
const spec=read('v0.1/implementation.md')
for(const card of db.cards){
 assert(spec.includes('| '+card.id+' | '+card.name+' | '+card.cost+' |'))
 assert(spec.includes(card.text));assert(card.ops.length&&['one','all','self'].includes(card.target))
}
assert.equal(Object.keys(db.decks).length,6)
for(const deck of Object.values(db.decks))assert(deck.length===11&&deck.every(i=>ids.has(i)))
assert.deepEqual(db.encounters.BROADCAST,['scooter','speaker'])
assert.equal(Object.keys(db.encounters).length,4)
for(const enemies of Object.values(db.encounters))assert(enemies.every(k=>db.enemies.some(e=>e.id===k)))
assert.equal(g.length,40)
for(const [i,t] of g.entries()){
 assert.equal(t.id,'G'+String(i+1).padStart(2,'0'))
 assert(Object.keys(t.expect).length && t.steps.length)
 assert(!t.given.lab||['WALL','THRESHOLD','PARTS'].includes(t.given.lab))
 for(const field of ['hand','draw','discard'])assert((t.given[field]||[]).every(id=>ids.has(id)))
 for(const step of t.steps)if(step!=='END'){
   assert(/^[A-Z]{2}\d\d(@e[12])?(#[012])?$/.test(step))
   assert(ids.has(step.slice(0,4)))
 }
}
assert.deepEqual(r.map(x=>x.seed),[0,1,20261226,4294967295])
for(const s of r){
 const a=db.decks[s.deck].map((_,i)=>'c'+String(i+1).padStart(2,'0'))
 let state=s.seed, calls=0
 for(let i=a.length-1;i>0;i--){
  state=(Math.imul(1664525,state)+1013904223)>>>0
  const j=Math.floor(state/4294967296*(i+1));calls++;[a[i],a[j]]=[a[j],a[i]]
 }
 assert.deepEqual(a.slice(0,5),s.hand);assert.deepEqual(a.slice(5),s.draw)
 assert.equal(state,s.rngState);assert.equal(calls,s.calls)
}
assert.deepEqual(c.newCounts,[1,1,1,2,0])
assert.deepEqual(c.totals,[1,2,3,5,5])
const subjects=Object.keys(c.subjects);assert.equal(subjects.length,12)
assert.deepEqual(c.case.enrollments.map(a=>a.length),c.newCounts)
assert.deepEqual([...c.case.enrollments[3]].sort(),c.case.jointExam)
assert(c.case.enrollments.flat().includes(c.case.major))
const combinations=new Set()
let valid=0
for(const a of subjects)for(const b of subjects)for(const d of subjects)for(const e of subjects)for(const f of subjects){
 const picks=[a,b,d,e,f]
 if(new Set(picks).size!==5||f<e)continue
 combinations.add(e+f);valid+=picks.length
}
assert.equal(valid,237600);assert.equal(combinations.size,66)
const events=read('design/events.md').match(/^\| E\d\d /gm)||[]
assert.equal(new Set(events).size,30)
console.log('PASS: package references, 19 cards, 6 presets, 4 encounters, 40 test definitions, 4 shuffles, 30 events, 66 pairs, 237600 curriculum + major possibilities.')
console.log('No game or combat adapter was run. Run check-engine.mjs with a real adapter after implementation.')
