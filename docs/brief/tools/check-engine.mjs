// Requires the game team's test-only JS adapter. Never import this in the game.
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
if(!process.argv[2]){console.error('Usage: node tools/check-engine.mjs /absolute/path/to/built-adapter.mjs');process.exit(2)}
const adapter=await import(pathToFileURL(resolve(process.argv[2])).href)
const run=adapter.runCase
assert.equal(typeof run,'function','Required named export: runCase')
let n=0,fails=0
for(const test of JSON.parse(readFileSync(new URL('../fixtures/golden.json',import.meta.url),'utf8'))){
 try{
  const actual=await run(structuredClone(test.given),[...test.steps])
  assert.equal(actual.error??null,test.expect.error??null,'unexpected error or missing expected error')
  for(const [k,v] of Object.entries(test.expect))assert.deepEqual(actual[k],v,test.id+' / '+k+' expected '+JSON.stringify(v)+' got '+JSON.stringify(actual[k]))
  n++
 }catch(e){fails++;console.error(test.id,test.label,e.message)}
}
console.log('Combat fixtures: '+n+' passed, '+fails+' failed.')
if(fails||n!==40)process.exitCode=1
