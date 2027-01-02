import test from 'node:test';
import assert from 'node:assert/strict';
import { planStrike } from '../chase-scenes.js';

const actions = event => planStrike(event).map(scene => scene.action);
for (const [role, miss, hit, win, loss] of [
  ['moby', 'wake', 'ram', 'sink', 'dive'],
  ['ahab', 'harpoon-miss', 'harpoon-hit', 'dive', 'sink']
]) {
  test(role + ' has distinct hits and misses in both modes', () => {
    for (const day of [undefined, 0, 1, 2]) {
      const turn = { role, status: 'playing', day };
      assert.deepEqual(actions({ ...turn, hit: false }), [miss]);
      assert.deepEqual(actions({ ...turn, hit: true }), [hit]);
    }
  });

  test(role + ' sees the final attempt before a Classic defeat', () => {
    assert.deepEqual(actions({ role, hit: false, status: 'lost' }), [miss, loss]);
    assert.deepEqual(actions({ role, hit: true, status: 'lost' }), [hit, loss]);
    assert.deepEqual(actions({ role, hit: true, status: 'won' }), [win]);
  });

  test(role + ' gets the overall campaign ending only after day three', () => {
    for (const day of [0, 1]) {
      assert.deepEqual(actions({ role, day, hit: true, status: 'won' }), [hit]);
      const closing = actions({ role, day, hit: false, status: 'lost' });
      assert.equal(closing[0], miss);
      assert.ok(!closing.includes(win) && !closing.includes(loss));
    }
    for (const campaignWon of [false, true]) {
      for (const status of ['won', 'lost']) {
        const last = actions({ role, day: 2, hit: status === 'won', status, campaignWon });
        assert.equal(last.at(-1), campaignWon ? win : loss);
      }
    }
  });
}
