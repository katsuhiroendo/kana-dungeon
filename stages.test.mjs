import assert from 'node:assert/strict';
import { test } from 'node:test';
import { neighbor, stages } from './stages.mjs';

function reachable(stage, blocked) {
  const found = new Set([stage.start]);
  const pending = [stage.start];
  for (const cell of pending) {
    for (const [dy, dx] of [[0,1], [1,0], [0,-1], [-1,0]]) {
      const index = neighbor(cell, dy, dx, stage.size);
      if (index < 0 || found.has(index) || index === blocked) continue;
      if (stage.cells[index] === '#' && !stage.breakables.includes(index)) continue;
      found.add(index);
      pending.push(index);
    }
  }
  return found;
}

test('breakable walls never bypass a required encounter', () => {
  assert.ok(stages.some(stage => stage.breakables.length));
  for (const stage of stages) {
    const found = reachable(stage);
    assert.ok(found.has(stage.chest));
    for (const wall of stage.breakables) assert.ok(found.has(wall));
    for (const gate of stage.gates) assert.ok(!reachable(stage, gate.cell).has(stage.chest));
  }
});
