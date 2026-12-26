// Run from the checkout root with node --import tsx <path>/tools/check-lab.mjs.
// Read-only. Uses only the existing lab API. No install, network, writes or production saves.
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
const core = await import(pathToFileURL(resolve('src/core/index.ts')).href)
const {createBattle,labConfig,choices,applyCommand,preview,replay,intentInfo} = core
const seed = 20261226
function battle(config) {
  let s=createBattle(config)
  const log=[]
  return {
    get s(){return s},
    use(id,target,spend) {
      const uid=s.hand.find(x=>s.cards[x].id===id)
      assert.ok(uid,id+' missing')
      return this.go({kind:'PLAY',rev:s.rev,uid,...(target?{target}:{}),...(spend!==undefined?{spend}:{})})
    },
    end(){return this.go({kind:'END_TURN',rev:s.rev})},
    go(c) {
      const start=structuredClone(s)
      const p=preview(s,c)
      const r=applyCommand(s,c)
      assert.deepEqual(s,start)
      assert.ok(p.ok && r.ok,JSON.stringify(c))
      assert.deepEqual(p.student,r.state.student)
      assert.deepEqual(p.enemies,r.state.enemies)
      assert.equal(r.state.rev, s.rev + 1)
      log.push(c)
      s=r.state
      assert.deepEqual(s,replay(config,log))
      const dup=applyCommand(s,c)
      assert.equal(dup.ok,false)
      assert.deepEqual(dup.state,s)
      return p
    }
  }
}
const same=(a,b)=>assert.deepEqual(a,b)
const hp=b=>[b.s.student.hp,...b.s.enemies.map(x=>x.hp)]
const initial={deck:'SC',encounter:'BOOK',seed}
let count=0
function check(label,fn){fn();console.log('PASS',++count,label)}
check('screen / SC02 / END',()=>{
  const b=battle(initial)
  same(b.s.hand.map(x=>b.s.cards[x].id),['BA01','SC02','BA03','BA02','BA01'])
  same([b.s.draw.length,b.s.discard.length,b.s.student.heat,b.s.student.energy],[6,0,0,5])
  same(intentInfo(b.s,b.s.enemies[0]).hits,[7])
  same(choices(b.s,b.s.hand[1]),[])
  const p=b.use('SC02')
  same([p.hits[0].raw,p.hits[0].damage,b.s.student.energy,b.s.discard.length],[5,5,3,1])
  same(hp(b),[80,27])
  b.end()
  same(hp(b),[73,27])
  same(intentInfo(b.s,b.s.enemies[0]).block,10)
})
check('practice / BA02 / BA01 / END',()=>{
  const b=battle(initial)
  b.use('BA02')
  same([b.s.student.block,b.s.student.energy],[8,3])
  b.use('BA01','e1')
  same([b.s.student.energy,b.s.enemies[0].hp],[1,23])
  const p=b.end()
  same([p.incoming[0].blocked,p.incoming[0].damage],[7,0])
  same(hp(b),[80,23])
})
check('all targets / explicit zero',()=>{
  const b=battle({...initial,encounter:'BROADCAST',seed:1})
  b.use('SC02')
  same(hp(b),[80,37,19])
  const uid=b.s.hand.find(x=>b.s.cards[x].id==='SC03')
  same(choices(b.s,uid),[0])
  same(applyCommand(b.s,{kind:'PLAY',rev:b.s.rev,uid}).error,'CHOICE')
  b.use('SC03',undefined,0)
  same([b.s.student.block,b.s.student.energy],[6,2])
})
check('heat 1 / eruption 9',()=>{
  const b=battle({...initial,encounter:'BROADCAST',seed:1})
  b.use('SC01','e1')
  same([b.s.student.hp,b.s.student.heat],[75,1])
  same(choices(b.s,b.s.hand.find(x=>b.s.cards[x].id==='SC03')),[0,1])
  const p=b.use('SC02')
  same(p.hits.map(h=>h.raw),[9,9])
  same(hp(b),[75,8,15])
  same(b.s.student.heat,0)
})
for(const spend of [0,1,2]) check('PARTS / '+spend,()=>{
  const b=battle(labConfig('PARTS'))
  same(choices(b.s,b.s.hand[0]),[0,1,2])
  const h=b.use('TE02','e1',spend).hits[0]
  same([h.raw,h.damage,h.overkill,b.s.student.parts,b.s.enemies[0].hp],
       [[11,11,0,2,7],[15,15,0,1,3],[19,18,1,0,0]][spend])
})
for(const [target,life] of [[null,80],['e1',56],['e2',64]]) check('WALL / '+(target||'hold'),()=>{
  const b=battle(labConfig('WALL'))
  b.use('TE03')
  b.use('EN02')
  same(b.s.student.block,34)
  if(target)b.use('EN03',target)
  b.end()
  same(b.s.student.hp,life)
})
for(const start of [45,46]) check('THRESHOLD / '+start,()=>{
  const b=battle(labConfig('THRESHOLD',start))
  b.use('SC01','e1')
  b.use('PE02')
  const h=b.use('PE03','e1').hits[0]
  same([b.s.student.hp,h.raw,h.damage,h.overkill],[start-5,start===45?60:30,17,start===45?43:13])
})
check('flip / unequal hits',()=>{
  const b=battle({...initial,seed:0})
  b.end()
  b.end()
  const e=b.s.enemies[0]
  same([e.block,intentInfo(b.s,e).hits],[10,[4,4]])
  const p=b.use('BA03','e1')
  same([p.hits[0].blocked,p.hits[0].damage],[4,0])
  same(intentInfo(b.s,b.s.enemies[0]).hits,[0,4])
  b.end()
  same(b.s.student.hp,69)
})
console.log('Passed',count,'lab scenarios. No actual screen or new run is tested here.')
