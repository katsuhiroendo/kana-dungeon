import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addPoints, chestPoints, points } from './scoring.mjs';

test('a mistake cannot consume points earned in earlier stages', () => {
  assert.deepEqual(addPoints(0, 300, points.miss), {stageScore:0,totalScore:300,change:0});
  assert.deepEqual(addPoints(5, 305, points.miss), {stageScore:0,totalScore:300,change:-5});
  assert.deepEqual(addPoints(60, 360, points.miss), {stageScore:50,totalScore:350,change:-10});
});
test('later treasure chests are worth more', () => {
  assert.equal(chestPoints(0), 200);
  assert.equal(chestPoints(5), 325);
  assert.deepEqual(addPoints(100, 100, chestPoints(0)), {stageScore:300,totalScore:300,change:200});
});

test('a monster failure deducts ten points even at zero', () => {
  assert.deepEqual(addPoints(0, 0, points.miss, true), {stageScore:-10,totalScore:-10,change:-10});
  assert.deepEqual(addPoints(-10, -10, points.monster), {stageScore:90,totalScore:90,change:100});
});
