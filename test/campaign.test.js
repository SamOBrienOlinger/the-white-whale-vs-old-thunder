import test from 'node:test';
import assert from 'node:assert/strict';
import {DIFFICULTIES,newChase,strike,ability,campaignResult,hint} from '../campaign-core.js';
for(const [level,rules] of Object.entries(DIFFICULTIES))test(level+' target, strike limits and victory',()=>{const g=newChase(level,'moby',0,()=>.999);assert.equal(g.target.length,5);assert.ok(g.target.every(i=>i>=0&&i<rules.size**2));assert.equal(strike(g,-1),false);for(let i of g.target.slice(0,rules.hits))assert.equal(strike(g,i),true);assert.equal(g.status,'won');assert.equal(strike(g,0),false);});
test('loss, duplicates, clues and distinct single-use abilities',()=>{for(const r of ['moby','ahab']){const g=newChase('classic',r,1,()=>0);assert.match(ability(g),r==='moby'?/Echo-location/:/Lookout/);assert.equal(ability(g),null);assert.equal(hint(g,6).direction,'west');for(let i of [6,7,8,9,10])assert.equal(strike(g,i),true);assert.equal(g.status,'lost');assert.equal(strike(g,7),false);}});
test('campaign summary',()=>{assert.deepEqual(campaignResult([{status:'won',hits:[1,2],attempts:[1,2,3]},{status:'lost',hits:[1],attempts:[1,2,3,4,5]}]),{wins:1,strikes:3,attempts:8});});

for (const [role, miss, hit] of [
  ['moby', /surge past the Pequod/, /Your ram strikes the Pequod/],
  ['ahab', /harpoon falls short/, /Your harpoon strikes Moby Dick/]
]) {
  test(role + ' receives their own miss, bearing and hit in the campaign log', () => {
    const game = newChase('classic', role, 0, () => 0);
    strike(game, 48);
    strike(game, 0);
    assert.match(game.clues[0].text, miss);
    assert.match(game.clues[0].text, /distant · north-west/);
    assert.match(game.clues[1].text, hit);
    assert.deepEqual(game.hits, [0]);
  });
}
