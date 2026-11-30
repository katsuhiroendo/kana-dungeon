import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ladderDestination, resolveRound } from './minigames.mjs';

test('draw and roulette succeed only on the matching prize', () => {
  for (const game of ['draw', 'roulette']) {
    assert.equal(resolveRound(game, 0, () => 0).win, true);
    assert.equal(resolveRound(game, 1, () => 0).win, false);
  }
});
test('rock-paper-scissors reports wins, losses, and ties', () => {
  for (let hand = 0; hand < 3; hand++) {
    const opponent = () => (hand + .5) / 3;
    assert.equal(resolveRound('rps', (hand + 1) % 3, opponent).win, true);
    assert.equal(resolveRound('rps', (hand + 2) % 3, opponent).win, false);
    assert.equal(resolveRound('rps', hand, opponent).tie, true);
  }
});
test('the ladder follows the same bridges that the player saw', () => {
  const bridges = [0, 1, 0, 1];
  assert.equal(ladderDestination(bridges, 0), 1);
  const result = resolveRound('ladder', 0, () => .5, bridges);
  assert.equal(result.bridges, bridges);
  assert.equal(result.destination, 1);
  assert.ok(result.win);
});
