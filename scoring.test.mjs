import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addPoints, chestPoints, chestRange, minigamePoints, minigameRange, monsterPoints, monsterRange, points } from './scoring.mjs';

test('a mistake cannot consume points earned in earlier stages', () => {
  assert.deepEqual(addPoints(0, 300, points.miss), {stageScore:0,totalScore:300,change:0});
  assert.deepEqual(addPoints(5, 305, points.miss), {stageScore:0,totalScore:300,change:-5});
  assert.deepEqual(addPoints(60, 360, points.miss), {stageScore:50,totalScore:350,change:-10});
});
test('treasure chests award one of five values in the displayed range', () => {
  assert.deepEqual(chestRange(0), [150, 250]);
  assert.deepEqual(chestRange(5), [275, 375]);
  assert.deepEqual([0, .2, .4, .6, .999].map(value => chestPoints(0, () => value)), [150, 175, 200, 225, 250]);
  assert.deepEqual(addPoints(100, 100, chestPoints(0, () => .4)), {stageScore:300,totalScore:300,change:200});
});

test('a monster failure deducts ten points even at zero', () => {
  assert.deepEqual(addPoints(0, 0, points.miss, true), {stageScore:-10,totalScore:-10,change:-10});
  assert.deepEqual(addPoints(-10, -10, monsterPoints(() => .4)), {stageScore:90,totalScore:90,change:100});
});

test('minigame wins award one of five values in the displayed range', () => {
  assert.deepEqual(minigameRange, [30, 70]);
  assert.deepEqual([0, .2, .4, .6, .999].map(value => minigamePoints(() => value)), [30, 40, 50, 60, 70]);
});

test('monster wins award one of five values in the displayed range', () => {
  assert.deepEqual(monsterRange, [80, 120]);
  assert.deepEqual([0, .2, .4, .6, .999].map(value => monsterPoints(() => value)), [80, 90, 100, 110, 120]);
});
